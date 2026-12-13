import { useRouter } from "next/router";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Button, Field, GlassSurface } from "@/presentation/design-system/components";
import { useToast } from "@/presentation/design-system/toast";
import { clientRequest, emptyClientProfile, emptyReview, type Client } from "@/data/services/clients";
import s from "./new-client-wizard.module.scss";

type NewClientForm = { name: string; website: string; instagram: string };
const emptyForm: NewClientForm = { name: "", website: "", instagram: "" };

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

export function NewClientWizard({ userId, onCreated }: { userId: string; onCreated: (client: Client) => void }) {
  const router = useRouter();
  const showToast = useToast();
  const storageKey = `marketing.new-client-wizard.v1:${userId}`;
  const [ready, setReady] = useState(false);
  const [form, setForm] = useState<NewClientForm>(emptyForm);
  const [created, setCreated] = useState<Client | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fieldError, setFieldError] = useState<"name" | "website" | null>(null);
  const idRef = useRef("");
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
      if (saved?.form && typeof saved.form.name === "string") {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setForm({
          name: saved.form.name,
          website: typeof saved.form.website === "string" ? saved.form.website : "",
          instagram: typeof saved.form.instagram === "string" ? saved.form.instagram : typeof saved.form.profile?.instagram === "string" ? saved.form.profile.instagram : "",
        });
        if (typeof saved.id === "string") idRef.current = saved.id;
      }
    } catch {
      // An unreadable draft must not prevent creating a client.
    }
    setReady(true);
  }, [storageKey]);

  useEffect(() => {
    if (!ready || created) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ id: idRef.current, form }));
    } catch {
      // Creating the client still works without browser storage.
    }
  }, [created, form, ready, storageKey]);

  useEffect(() => {
    if (!ready) return;
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector<HTMLElement>("#new-client-name")?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [ready]);

  useEffect(() => {
    const id = fieldError === "name" ? "new-client-name" : fieldError === "website" ? "new-client-site" : "";
    if (id) dialogRef.current?.querySelector<HTMLElement>(`#${id}`)?.focus();
  }, [fieldError]);

  function close() {
    if (!busy) void router.push("/clientes", undefined, { shallow: true });
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    event.stopPropagation();
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== "Tab") return;
    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), [tabindex="0"]');
    if (!focusable?.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function update(key: keyof NewClientForm, value: string) {
    setForm((previous) => ({ ...previous, [key]: value }));
    setFieldError(null);
    setError("");
  }

  async function openClient(client: Client) {
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // The saved client remains available even if storage cannot be cleared.
    }
    await router.replace({ pathname: "/clientes", query: { cliente: client.id } }, undefined, { shallow: true });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (created) {
      setBusy(true);
      try {
        await openClient(created);
      } catch {
        showToast("Cliente criado. Tente abrir novamente.", "error");
      } finally {
        setBusy(false);
      }
      return;
    }
    if (!form.name.trim()) {
      setFieldError("name");
      setError("Informe o nome da empresa.");
      return;
    }
    const website = normalizeWebsite(form.website);
    if (website === null) {
      setFieldError("website");
      setError("Informe um site válido, como empresa.com.br, ou deixe em branco.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      idRef.current ||= crypto.randomUUID();
      const saved = await clientRequest<Client>(`/${idRef.current}`, "PUT", {
        name: form.name.trim(),
        website,
        notes: "",
        status: "draft",
        version: 0,
        review: emptyReview,
        profile: { ...emptyClientProfile, instagram: form.instagram.trim() },
      });
      setCreated(saved);
      onCreated(saved);
      showToast("Cliente criado.", "success");
      await openClient(saved);
    } catch (cause) {
      showToast(cause instanceof Error ? cause.message : "Não foi possível criar o cliente. Tente novamente.", "error");
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return null;

  return createPortal(
    <div className={s.overlay}>
      <GlassSurface variant="dialog" ref={dialogRef} className={s.wizard} role="dialog" aria-modal="true" aria-labelledby="client-dialog-title" onKeyDown={handleKeyDown}>
        <header className={s.header}>
          <div><h1 id="client-dialog-title">Criar novo cliente</h1><p>Adicione um cliente à sua operação. Você pode completar os detalhes depois.</p></div>
          <button type="button" className={s.close} aria-label="Fechar cadastro" onClick={close} disabled={busy}><X size={18} /></button>
        </header>
        <form onSubmit={(event) => void submit(event)} noValidate>
          <div className={s.content}>
            <Field id="new-client-name" label="Nome da empresa" required showRequiredIndicator={false} error={fieldError === "name" ? error : undefined} maxLength={160} autoComplete="organization" placeholder="Digite o nome da empresa" value={form.name} onChange={(event) => update("name", event.target.value)} />
            <Field id="new-client-site" label="Site" error={fieldError === "website" ? error : undefined} maxLength={2048} placeholder="https://site-da-empresa.com.br" value={form.website} onChange={(event) => update("website", event.target.value)} />
            <Field label="Instagram" maxLength={160} placeholder="@perfil_da_empresa" value={form.instagram} onChange={(event) => update("instagram", event.target.value)} />
          </div>
          <div className={s.footer}>
            <Button variant="secondary" className={s.cancel} onClick={close} disabled={busy}>Cancelar</Button>
            <Button type="submit" disabled={busy} loading={busy}>{created ? "Abrir cliente" : "Criar cliente"}</Button>
          </div>
        </form>
      </GlassSurface>
    </div>,
    document.body,
  );
}
