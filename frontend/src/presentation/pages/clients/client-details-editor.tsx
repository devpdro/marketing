import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useRef, useState, type DragEvent, type FormEvent } from "react";
import { ArrowLeft, Save, X } from "lucide-react";
import { Button } from "@/presentation/design-system/components";
import { useToast } from "@/presentation/design-system/toast";
import { clientEditorSections, scrollToClientSection, type ClientEditorSectionId } from "./client-editor-sections";
import {
  clientRequest,
  emptyClientProfile,
  emptyReview,
  uploadClientLogo,
  type Client,
  type ClientProfile,
} from "@/data/services/clients";
import s from "./client-details-editor.module.scss";

const voiceOptions = ["Formal", "Informal", "Técnico", "Casual", "Inspirador", "Educativo", "Humorístico", "Corporativo"];

function normalizeWebsite(value: string): string | null {
  if (!value.trim()) return "";
  try {
    const url = new URL(/^https?:\/\//i.test(value.trim()) ? value.trim() : `https://${value.trim()}`);
    if (!["http:", "https:"].includes(url.protocol) || !url.hostname.includes(".") || url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

function ProfileTextarea({ id, label, value, placeholder, rows = 5, maxLength = 10000, onChange }: { id: string; label: string; value: string; placeholder: string; rows?: number; maxLength?: number; onChange: (value: string) => void }) {
  return (
    <div className={s.textareaField}>
      <label htmlFor={id}>{label}</label>
      <textarea id={id} value={value} placeholder={placeholder} maxLength={maxLength} rows={rows} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function SectionHeading({ id }: { id: ClientEditorSectionId }) {
  const section = clientEditorSections.find((item) => item.id === id);
  if (!section) return null;
  const Icon = section.icon;
  return <h2 id={`client-section-${id}-title`}><Icon size={19} aria-hidden="true" />{section.title}</h2>;
}

export function ClientDetailsEditor({ client, onSaved }: { client: Client; onSaved: (client: Client) => void }) {
  const router = useRouter();
  const showToast = useToast();
  const topbarRef = useRef<HTMLElement>(null);
  const requestedSection = typeof router.query.secao === "string" ? router.query.secao : "detalhes";
  const section = clientEditorSections.find((item) => item.id === requestedSection)?.id ?? "detalhes";
  const [activeSection, setActiveSection] = useState<ClientEditorSectionId>(section);
  const [name, setName] = useState(client.name);
  const [website, setWebsite] = useState(client.website);
  const [profile, setProfile] = useState<ClientProfile>({ ...emptyClientProfile, ...client.profile });
  const [logo, setLogo] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [removeLogo, setRemoveLogo] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fieldError, setFieldError] = useState<"name" | "website" | "logo" | "voice" | null>(null);
  const logoSrc = preview || (!removeLogo && client.logo_path ? `/api/clients/${client.id}/logo` : "");

  useEffect(() => {
    if (!router.isReady) return;
    const frame = requestAnimationFrame(() => {
      setActiveSection(section);
      scrollToClientSection(section);
    });
    return () => cancelAnimationFrame(frame);
  }, [router.isReady, section]);

  useEffect(() => {
    const scroller = document.querySelector<HTMLElement>("[data-client-scroll-container]");
    if (!scroller) return;
    let frame = 0;
    const update = () => {
      const threshold = Math.max(20, (topbarRef.current?.getBoundingClientRect().bottom ?? 0) + 20);
      const mobile = window.matchMedia("(max-width: 700px)").matches;
      const atBottom = mobile
        ? window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3
        : scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 3;
      let visible: ClientEditorSectionId = clientEditorSections[0].id;
      for (const item of clientEditorSections) {
        const panel = document.getElementById(`client-section-${item.id}`);
        if (panel && panel.getBoundingClientRect().top <= threshold) visible = item.id;
      }
      if (atBottom) visible = clientEditorSections[clientEditorSections.length - 1].id;
      setActiveSection(visible);
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    scroller.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      scroller.removeEventListener("scroll", schedule);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  function change(update: () => void) {
    update();
    setDirty(true);
    setError("");
    setFieldError(null);
  }

  function changeProfile(key: keyof ClientProfile, value: string | string[]) {
    change(() => setProfile((previous) => ({ ...previous, [key]: value })));
  }

  function toggleVoice(value: string) {
    const current = profile.voice;
    if (!current.includes(value) && current.length >= 2) {
      setFieldError("voice");
      setError("Escolha até dois tons de voz.");
      return;
    }
    changeProfile("voice", current.includes(value) ? current.filter((item) => item !== value) : [...current, value]);
  }

  function chooseLogo(file?: File) {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 10 * 1024 * 1024) {
      setFieldError("logo");
      setError("Use uma imagem PNG, JPG ou WebP de até 10 MB.");
      return;
    }
    change(() => {
      setLogo(file);
      setPreview(URL.createObjectURL(file));
      setRemoveLogo(false);
    });
  }

  function clearLogo() {
    change(() => {
      setLogo(null);
      setPreview("");
      setRemoveLogo(Boolean(client.logo_path));
    });
  }

  function dropLogo(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    chooseLogo(event.dataTransfer.files[0]);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!name.trim()) {
      setFieldError("name");
      setError("Informe o nome da empresa.");
      scrollToClientSection("detalhes");
      return;
    }
    const validWebsite = normalizeWebsite(website);
    if (validWebsite === null) {
      setFieldError("website");
      setError("Informe um site válido, como empresa.com.br, ou deixe em branco.");
      scrollToClientSection("detalhes");
      return;
    }
    setBusy(true);
    setError("");
    setFieldError(null);
    try {
      let saved = await clientRequest<Client>(`/${client.id}`, "PUT", {
        name: name.trim(),
        website: validWebsite,
        notes: client.notes ?? "",
        version: client.version,
        status: client.status,
        review: client.review ?? emptyReview,
        profile: Object.fromEntries(Object.entries(profile).map(([key, value]) => [key, typeof value === "string" ? value.trim() : value])),
      });
      onSaved(saved);
      if (logo) {
        try {
          saved = await uploadClientLogo(saved.id, logo);
          onSaved(saved);
        } catch (cause) {
          showToast(cause instanceof Error ? `Os dados foram salvos, mas a logo não: ${cause.message}` : "Os dados foram salvos, mas a logo não foi enviada.", "error");
          return;
        }
      } else if (removeLogo && saved.logo_path) {
        try {
          saved = await clientRequest<Client>(`/${saved.id}/logo`, "DELETE", { version: saved.version });
          onSaved(saved);
        } catch (cause) {
          showToast(cause instanceof Error ? `Os dados foram salvos, mas a logo não foi removida: ${cause.message}` : "Os dados foram salvos, mas a logo não foi removida.", "error");
          return;
        }
      }
      setLogo(null);
      setPreview("");
      setRemoveLogo(false);
      setDirty(false);
      showToast("Alterações salvas.", "success");
    } catch (cause) {
      showToast(cause instanceof Error ? cause.message : "Não foi possível salvar. Suas alterações continuam na tela.", "error");
    } finally {
      setBusy(false);
    }
  }

  function goBack() {
    if (dirty && !window.confirm("Há alterações não salvas. Voltar sem salvar?")) return;
    void router.push("/clientes");
  }

  return (
    <form className={s.editor} onSubmit={(event) => void save(event)} noValidate>
      <header ref={topbarRef} className={s.topbar}>
        <button type="button" className={s.back} onClick={goBack} aria-label="Voltar para clientes"><ArrowLeft size={19} /></button>
        <h1 title={client.name}>{client.name}</h1>
        <nav className={s.tabs} aria-label="Seções do cliente">
          {clientEditorSections.map((item) => (
            <Link key={item.id} href={{ pathname: "/clientes", query: { cliente: client.id, secao: item.id } }} shallow scroll={false} aria-current={activeSection === item.id ? "location" : undefined} onClick={() => { setActiveSection(item.id); scrollToClientSection(item.id); }}>
              <item.icon size={16} aria-hidden="true" />
              {item.label}
            </Link>
          ))}
        </nav>
        <Button type="submit" loading={busy} className={s.save}>{!busy && <Save size={17} aria-hidden="true" />} Salvar alterações</Button>
      </header>
      <div className={s.body}>
        <section id="client-section-detalhes" className={s.panel} aria-labelledby="client-section-detalhes-title">
          <SectionHeading id="detalhes" />
            <div className={s.columns}>
              <div className={s.fields}>
                <div className={s.field}>
                  <label htmlFor="edit-client-name">Nome da empresa</label>
                  <input id="edit-client-name" value={name} maxLength={160} autoComplete="organization" aria-invalid={fieldError === "name"} aria-describedby={fieldError === "name" ? "edit-client-name-error" : undefined} onChange={(event) => change(() => setName(event.target.value))} />
                  {fieldError === "name" && <p id="edit-client-name-error" className={s.fieldError} role="alert">{error}</p>}
                </div>
                <div className={s.fieldRow}>
                  <div className={s.field}>
                    <label htmlFor="edit-client-website">Site</label>
                    <input id="edit-client-website" value={website} maxLength={2048} autoComplete="url" placeholder="empresa.com.br" aria-invalid={fieldError === "website"} aria-describedby={fieldError === "website" ? "edit-client-website-error" : undefined} onChange={(event) => change(() => setWebsite(event.target.value))} />
                    {fieldError === "website" && <p id="edit-client-website-error" className={s.fieldError} role="alert">{error}</p>}
                  </div>
                  <div className={s.field}>
                    <label htmlFor="edit-client-instagram">Instagram</label>
                    <input id="edit-client-instagram" value={profile.instagram} maxLength={160} placeholder="@empresa" onChange={(event) => changeProfile("instagram", event.target.value)} />
                  </div>
                </div>
                <div className={s.fieldRow}>
                  <div className={s.field}><label htmlFor="edit-client-niche">Nicho</label><input id="edit-client-niche" value={profile.niche} maxLength={160} placeholder="Ex.: Saúde" onChange={(event) => changeProfile("niche", event.target.value)} /></div>
                  <div className={s.field}><label htmlFor="edit-client-subniche">Subnicho</label><input id="edit-client-subniche" value={profile.subniche} maxLength={160} placeholder="Ex.: Clínicas" onChange={(event) => changeProfile("subniche", event.target.value)} /></div>
                </div>
              </div>
              <aside className={s.identity}>
                <span className={s.identityLabel}>Logo da empresa</span>
                <div className={s.logoUpload}>
                  <label
                    className={s.logoDropzone}
                    htmlFor="edit-client-logo-details"
                    title={logoSrc ? "Clique ou arraste para trocar a logo" : undefined}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={dropLogo}
                  >
                    {logoSrc ? <Image unoptimized src={logoSrc} width={500} height={260} alt={`Logo de ${client.name}`} /> : (
                      <span className={s.logoDropzoneText}>Arraste e solte uma imagem ou <u>clique para selecionar</u>.<small>PNG, JPG ou WebP de até 10 MB.</small></span>
                    )}
                  </label>
                  {logoSrc && <button type="button" className={s.removeLogo} aria-label="Remover logo da empresa" title="Remover logo (salve para confirmar)" onClick={clearLogo}><X size={15} /></button>}
                </div>
                <input id="edit-client-logo-details" className={s.fileInput} type="file" aria-label="Selecionar logo da empresa" accept="image/png,image/jpeg,image/webp" onChange={(event) => { chooseLogo(event.target.files?.[0]); event.target.value = ""; }} />
                {fieldError === "logo" && <p className={s.fieldError} role="alert">{error}</p>}
              </aside>
            </div>
        </section>
        <section id="client-section-oferta" className={s.panel} aria-labelledby="client-section-oferta-title">
          <SectionHeading id="oferta" />
            <div className={s.sectionGrid}>
              <div className={s.sectionColumn}>
                <div className={s.sectionIntro}>
                  <h3>O que a empresa oferece</h3>
                  <p>Comece pela oferta mais importante e detalhe o restante abaixo.</p>
                </div>
                <div className={s.shortField}>
                  <label htmlFor="edit-client-offer-primary">Oferta principal</label>
                  <input id="edit-client-offer-primary" value={profile.offer_primary} maxLength={500} placeholder="Ex.: Consultas médicas particulares" onChange={(event) => changeProfile("offer_primary", event.target.value)} />
                </div>
                <ProfileTextarea id="edit-client-products" label="Produtos e serviços" value={profile.products} placeholder="Quais outras soluções a empresa oferece?" rows={3} onChange={(value) => changeProfile("products", value)} />
              </div>
              <div className={s.sectionColumn}>
                <div className={s.sectionIntro}>
                  <h3>Para quem vende</h3>
                  <p>Identifique o público principal e o que ele busca resolver.</p>
                </div>
                <ProfileTextarea id="edit-client-audience" label="Público prioritário" value={profile.audience} placeholder="Ex.: Famílias com crianças pequenas" rows={1} onChange={(value) => changeProfile("audience", value)} />
                <ProfileTextarea id="edit-client-audience-needs" label="Necessidades do público" value={profile.audience_needs} placeholder="O que esse público precisa ou procura?" rows={3} onChange={(value) => changeProfile("audience_needs", value)} />
              </div>
            </div>
        </section>
        <section id="client-section-posicionamento" className={s.panel} aria-labelledby="client-section-posicionamento-title">
          <SectionHeading id="posicionamento" />
            <div className={s.sectionGrid}>
              <div className={s.sectionColumn}>
                <div className={s.sectionIntro}>
                  <h3>Valor entregue</h3>
                  <p>O benefício que o cliente recebe ao escolher a empresa.</p>
                </div>
                <ProfileTextarea id="edit-client-value" label="Proposta de valor" value={profile.value_proposition} placeholder="Qual resultado ou transformação a empresa entrega?" rows={3} onChange={(value) => changeProfile("value_proposition", value)} />
              </div>
              <div className={s.sectionColumn}>
                <div className={s.sectionIntro}>
                  <h3>Lugar da marca no mercado</h3>
                  <p>O que a diferencia e como quer ser lembrada.</p>
                </div>
                <div className={s.shortField}>
                  <label htmlFor="edit-client-differentiator">Principal diferencial</label>
                  <input id="edit-client-differentiator" value={profile.differentiator} maxLength={500} placeholder="Ex.: Atendimento no mesmo dia" onChange={(event) => changeProfile("differentiator", event.target.value)} />
                </div>
                <ProfileTextarea id="edit-client-positioning" label="Posicionamento da marca" value={profile.positioning} placeholder="Como a empresa quer ser percebida em comparação às alternativas?" rows={3} onChange={(value) => changeProfile("positioning", value)} />
              </div>
            </div>
        </section>
        <section id="client-section-comunicacao" className={s.panel} aria-labelledby="client-section-comunicacao-title">
          <SectionHeading id="comunicacao" />
            <div className={s.sectionGrid}>
              <div className={s.sectionColumn}>
                <div className={s.sectionIntro}>
                  <h3>Jeito de falar</h3>
                  <p>Defina a personalidade da marca e mostre como ela aparece nas palavras.</p>
                </div>
                <fieldset className={s.voiceField}>
                  <legend>Tom de voz <span>até dois</span></legend>
                  <div>{voiceOptions.map((voice) => <button key={voice} type="button" aria-pressed={profile.voice.includes(voice)} onClick={() => toggleVoice(voice)}>{voice}</button>)}</div>
                  {fieldError === "voice" && <p className={s.fieldError} role="alert">{error}</p>}
                </fieldset>
                <ProfileTextarea id="edit-client-language-example" label="Exemplo de linguagem" value={profile.language_example} placeholder="Escreva uma frase que soe como a marca falaria com um cliente." rows={3} maxLength={1000} onChange={(value) => changeProfile("language_example", value)} />
              </div>
              <div className={s.sectionColumn}>
                <div className={s.sectionIntro}>
                  <h3>Assuntos da marca</h3>
                  <p>Os temas que aparecem com frequência na comunicação.</p>
                </div>
                <ProfileTextarea id="edit-client-pillars" label="Pilares de conteúdo" value={profile.content_pillars} placeholder="Ex.: educação, bastidores, casos de clientes" rows={3} onChange={(value) => changeProfile("content_pillars", value)} />
              </div>
            </div>
        </section>
        <section id="client-section-vendas" className={s.panel} aria-labelledby="client-section-vendas-title">
          <SectionHeading id="vendas" />
            <div className={s.wideFields}>
              <ProfileTextarea id="edit-client-sales" label="Argumentos de venda" value={profile.sales_arguments} placeholder="Quais motivos ajudam a fechar negócio?" onChange={(value) => changeProfile("sales_arguments", value)} />
              <ProfileTextarea id="edit-client-objections" label="Objeções comuns" value={profile.objections} placeholder="Quais dúvidas ou resistências costumam aparecer?" onChange={(value) => changeProfile("objections", value)} />
            </div>
        </section>
      </div>
    </form>
  );
}
