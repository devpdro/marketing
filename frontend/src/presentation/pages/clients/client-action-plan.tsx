import { useRouter } from "next/router";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, CalendarDays, ClipboardList, Plus, Save, Trash2 } from "lucide-react";
import { Button, LoadingSpinner } from "@/presentation/design-system/components";
import { useToast } from "@/presentation/design-system/toast";
import { clientRequest, type Client } from "@/data/services/clients";
import { type ClientPlan, type PlanItem, type PlanItemStatus, type PlanStatus } from "@/data/services/client-plans";
import s from "./client-action-plan.module.scss";

const planStatuses: Record<PlanStatus, string> = {
  draft: "Rascunho",
  active: "Em andamento",
  closed: "Concluído",
};
const itemStatuses: Record<PlanItemStatus, string> = {
  planned: "Planejada",
  in_progress: "Em produção",
  awaiting_approval: "Aguardando aprovação",
  done: "Concluída",
};

function currentMonth() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(value: string) {
  const [year, month] = value.slice(0, 7).split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(Date.UTC(year, month - 1, 1)));
}

function groupFor(item: PlanItem, month: string) {
  if (!item.due_date) return "Sem prazo";
  if (!item.due_date.startsWith(month)) return "Fora do período";
  return `Semana ${Math.ceil(Number(item.due_date.slice(8, 10)) / 7)}`;
}

function groupItems(items: PlanItem[], month: string) {
  const sorted = [...items].sort((a, b) => (a.due_date || "9999").localeCompare(b.due_date || "9999"));
  const groups = new Map<string, PlanItem[]>();
  for (const item of sorted) {
    const group = groupFor(item, month);
    groups.set(group, [...(groups.get(group) ?? []), item]);
  }
  return [...groups];
}

export function ClientActionPlan({ client }: { client: Client }) {
  const router = useRouter();
  const showToast = useToast();
  const [plans, setPlans] = useState<ClientPlan[]>([]);
  const [draft, setDraft] = useState<ClientPlan | null>(null);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newPlanOpen, setNewPlanOpen] = useState(false);
  const [newMonth, setNewMonth] = useState(currentMonth);
  const [dirty, setDirty] = useState(false);
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);

  useEffect(() => {
    document.querySelector<HTMLElement>("[data-client-scroll-container]")?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  }, [client.id]);

  useEffect(() => {
    let active = true;
    void clientRequest<ClientPlan[]>(`/${client.id}/plans`)
      .then((items) => {
        if (!active) return;
        setPlans(items);
        setDraft(items[0] ?? null);
        setReady(true);
      })
      .catch((cause) => {
        if (!active) return;
        setLoadError(cause instanceof Error ? cause.message : "Não foi possível carregar os planos.");
        setReady(true);
      });
    return () => { active = false; };
  }, [client.id]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    const guardLinks = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (link instanceof HTMLAnchorElement && new URL(link.href).origin === window.location.origin && !window.confirm("Há alterações não salvas no plano. Sair sem salvar?")) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", guardLinks, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", guardLinks, true);
    };
  }, [dirty]);

  function editPlan(patch: Partial<ClientPlan>) {
    setDraft((previous) => previous ? { ...previous, ...patch } : previous);
    setDirty(true);
  }

  function editItem(id: string, patch: Partial<PlanItem>) {
    if (!draft) return;
    editPlan({ items: draft.items.map((item) => item.id === id ? { ...item, ...patch } : item) });
  }

  function switchPlan(id: string) {
    if (dirty && !window.confirm("Há alterações não salvas no plano. Trocar de período sem salvar?")) return;
    setDraft(plans.find((plan) => plan.id === id) ?? null);
    setDirty(false);
    setExpandedItemId(null);
  }

  function goBack() {
    if (dirty && !window.confirm("Há alterações não salvas no plano. Sair sem salvar?")) return;
    void router.push({ pathname: "/clientes", query: { cliente: client.id, secao: "detalhes" } });
  }

  async function createPlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (creating) return;
    if (dirty && !window.confirm("Há alterações não salvas no plano atual. Criar outro período sem salvar?")) return;
    setCreating(true);
    try {
      const created = await clientRequest<ClientPlan>(`/${client.id}/plans`, "POST", { period: newMonth });
      setPlans((previous) => [created, ...previous].sort((a, b) => b.period_month.localeCompare(a.period_month)));
      setDraft(created);
      setDirty(false);
      setExpandedItemId(null);
      setNewPlanOpen(false);
      showToast("Plano criado. Revise a direção antes de começar.", "success");
    } catch (cause) {
      showToast(cause instanceof Error ? cause.message : "Não foi possível criar o plano.", "error");
    } finally {
      setCreating(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || busy) return;
    if (!draft.objective.trim()) {
      showToast("Informe o objetivo principal do período.", "error");
      document.getElementById("plan-objective")?.focus();
      return;
    }
    const missingTitle = draft.items.find((item) => !item.title.trim());
    if (missingTitle) {
      setExpandedItemId(missingTitle.id);
      showToast("Dê um título para cada entrega antes de salvar.", "error");
      return;
    }
    setBusy(true);
    try {
      const saved = await clientRequest<ClientPlan>(`/${client.id}/plans/${draft.id}`, "PUT", {
        version: draft.version,
        status: draft.status,
        objective: draft.objective.trim(),
        success_measure: draft.success_measure.trim(),
        priority_offer: draft.priority_offer.trim(),
        audience: draft.audience.trim(),
        key_message: draft.key_message.trim(),
        channels: draft.channels.trim(),
        items: draft.items.map((item) => ({ ...item, title: item.title.trim() })),
      });
      setPlans((previous) => previous.map((plan) => plan.id === saved.id ? saved : plan));
      setDraft(saved);
      setDirty(false);
      showToast("Plano salvo.", "success");
    } catch (cause) {
      showToast(cause instanceof Error ? cause.message : "Não foi possível salvar o plano.", "error");
    } finally {
      setBusy(false);
    }
  }

  function addItem() {
    if (!draft) return;
    const item: PlanItem = {
      id: crypto.randomUUID(), title: "", purpose: "", channel: "", format: "", owner: "",
      due_date: null, status: "planned", asset_url: "", feedback: "",
    };
    editPlan({ items: [...draft.items, item] });
    setExpandedItemId(item.id);
  }

  function removeItem(item: PlanItem) {
    if (!draft) return;
    if (item.title && !window.confirm(`Remover a entrega “${item.title}” deste plano?`)) return;
    editPlan({ items: draft.items.filter((current) => current.id !== item.id) });
    setExpandedItemId(null);
  }

  return (
    <div className={s.page}>
      <header className={s.topbar}>
        <button type="button" className={s.back} onClick={goBack} aria-label="Voltar para o perfil do cliente"><ArrowLeft size={19} /></button>
        <h1 title={client.name}>{client.name} <span>/ Plano de ação</span></h1>
        {draft && <Button type="submit" form="client-plan-form" loading={busy} disabled={!dirty} className={s.save}>{!busy && <Save size={17} />}Salvar alterações</Button>}
      </header>

      {!ready ? <div className={s.loading} role="status"><LoadingSpinner size={22} /><span className={s.visuallyHidden}>Carregando planos</span></div> : loadError ? (
        <div className={s.empty}><p role="alert">{loadError}</p><Button variant="secondary" onClick={() => router.reload()}>Tentar novamente</Button></div>
      ) : (
        <div className={s.body}>
          <div className={s.periodBar}>
            <div><span className={s.eyebrow}>PLANEJAMENTO</span><h2>Plano de ação</h2><p>Do contexto do cliente às entregas deste período.</p></div>
            {plans.length > 0 && <div className={s.periodActions}>
              <label htmlFor="plan-period">Período</label>
              <select id="plan-period" value={draft?.id ?? ""} onChange={(event) => switchPlan(event.target.value)}>
                {plans.map((plan) => <option key={plan.id} value={plan.id}>{monthLabel(plan.period_month)}</option>)}
              </select>
              <Button variant="secondary" onClick={() => setNewPlanOpen((open) => !open)}><Plus size={16} />Novo período</Button>
            </div>}
          </div>

          {(newPlanOpen || plans.length === 0) && <form className={s.create} onSubmit={(event) => void createPlan(event)}>
            <CalendarDays size={21} aria-hidden="true" />
            <div><h3>{plans.length === 0 ? "Comece pelo primeiro período" : "Criar outro período"}</h3><p>O contexto atual do cliente será copiado como ponto de partida e poderá ser ajustado no plano.</p></div>
            <label htmlFor="new-plan-month">Mês</label>
            <input id="new-plan-month" type="month" required value={newMonth} onChange={(event) => setNewMonth(event.target.value)} />
            <Button type="submit" loading={creating}>Criar plano</Button>
          </form>}

          {draft && <form id="client-plan-form" onSubmit={(event) => void save(event)} noValidate>
            <section className={s.panel} aria-labelledby="plan-direction-title">
              <div className={s.panelHeading}><div><ClipboardList size={19} /><h2 id="plan-direction-title">Direção do período</h2></div><span className={s.periodName}>{monthLabel(draft.period_month)}</span></div>
              <div className={s.directionGrid}>
                <div className={s.field}><label htmlFor="plan-objective">Objetivo principal</label><textarea id="plan-objective" rows={3} value={draft.objective} placeholder="O que a agência quer alcançar neste período?" onChange={(event) => editPlan({ objective: event.target.value })} /></div>
                <div className={s.field}><label htmlFor="plan-measure">Como saber se funcionou</label><textarea id="plan-measure" rows={3} value={draft.success_measure} placeholder="Ex.: pedidos de orçamento recebidos" onChange={(event) => editPlan({ success_measure: event.target.value })} /></div>
                <div className={s.field}><label htmlFor="plan-offer">Oferta em foco</label><input id="plan-offer" value={draft.priority_offer} onChange={(event) => editPlan({ priority_offer: event.target.value })} /></div>
                <div className={s.field}><label htmlFor="plan-audience">Público prioritário</label><input id="plan-audience" value={draft.audience} onChange={(event) => editPlan({ audience: event.target.value })} /></div>
                <div className={s.field}><label htmlFor="plan-message">Mensagem central</label><textarea id="plan-message" rows={2} value={draft.key_message} placeholder="Qual ideia deve ficar clara para esse público?" onChange={(event) => editPlan({ key_message: event.target.value })} /></div>
                <div className={s.field}><label htmlFor="plan-channels">Canais escolhidos</label><textarea id="plan-channels" rows={2} value={draft.channels} placeholder="Ex.: Instagram e WhatsApp" onChange={(event) => editPlan({ channels: event.target.value })} /></div>
              </div>
              <div className={s.planState}><label htmlFor="plan-status">Situação do plano</label><select id="plan-status" value={draft.status} onChange={(event) => editPlan({ status: event.target.value as PlanStatus })}>{Object.entries(planStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
              <details className={s.context}><summary>Contexto usado ao criar este plano</summary><p>Esta referência não muda quando o perfil do cliente é atualizado.</p><dl>
                <div><dt>Oferta</dt><dd>{draft.context_snapshot.offer || "Não informada"}</dd></div>
                <div><dt>Público</dt><dd>{draft.context_snapshot.audience || "Não informado"}</dd></div>
                <div><dt>Posicionamento</dt><dd>{draft.context_snapshot.positioning || "Não informado"}</dd></div>
                <div><dt>Pilares</dt><dd>{draft.context_snapshot.content_pillars || "Não informados"}</dd></div>
              </dl></details>
            </section>

            <section className={s.panel} aria-labelledby="plan-items-title">
              <div className={s.panelHeading}><div><CalendarDays size={19} /><h2 id="plan-items-title">Entregas</h2></div><Button variant="secondary" onClick={addItem}><Plus size={16} />Adicionar entrega</Button></div>
              <p className={s.sectionHint}>Planeje e acompanhe o trabalho no mesmo lugar. A aprovação com o cliente continua fora da plataforma neste piloto.</p>
              {draft.items.length === 0 ? <div className={s.emptyItems}>Nenhuma entrega ainda. Adicione a primeira para transformar o plano em trabalho concreto.</div> : (
                <div className={s.groups}>{groupItems(draft.items, draft.period_month.slice(0, 7)).map(([group, items]) => <div key={group} className={s.group}>
                  <h3>{group}</h3>
                  {items.map((item) => <div key={item.id} className={s.item}>
                    <button type="button" className={s.itemHeader} aria-expanded={expandedItemId === item.id} onClick={() => setExpandedItemId((previous) => previous === item.id ? null : item.id)}>
                      <strong>{item.title || "Nova entrega"}</strong><span>{item.channel || item.format || "Definir formato e canal"}</span><span className={s.itemStatus}>{itemStatuses[item.status]}</span>
                    </button>
                    {expandedItemId === item.id && <div className={s.itemBody}>
                      <div className={s.field}><label htmlFor={`item-title-${item.id}`}>Título</label><input id={`item-title-${item.id}`} value={item.title} maxLength={160} placeholder="Ex.: Reel de apresentação" onChange={(event) => editItem(item.id, { title: event.target.value })} /></div>
                      <div className={s.field}><label htmlFor={`item-purpose-${item.id}`}>Finalidade</label><input id={`item-purpose-${item.id}`} value={item.purpose} placeholder="Por que vamos produzir isso?" onChange={(event) => editItem(item.id, { purpose: event.target.value })} /></div>
                      <div className={s.itemGrid}>
                        <div className={s.field}><label htmlFor={`item-channel-${item.id}`}>Canal</label><input id={`item-channel-${item.id}`} value={item.channel} placeholder="Instagram" onChange={(event) => editItem(item.id, { channel: event.target.value })} /></div>
                        <div className={s.field}><label htmlFor={`item-format-${item.id}`}>Formato</label><input id={`item-format-${item.id}`} value={item.format} placeholder="Reel, post, campanha..." onChange={(event) => editItem(item.id, { format: event.target.value })} /></div>
                        <div className={s.field}><label htmlFor={`item-owner-${item.id}`}>Responsável</label><input id={`item-owner-${item.id}`} value={item.owner} placeholder="Nome ou equipe" onChange={(event) => editItem(item.id, { owner: event.target.value })} /></div>
                        <div className={s.field}><label htmlFor={`item-due-${item.id}`}>Prazo</label><input id={`item-due-${item.id}`} type="date" value={item.due_date ?? ""} onChange={(event) => editItem(item.id, { due_date: event.target.value || null })} /></div>
                      </div>
                      <div className={s.field}><label htmlFor={`item-status-${item.id}`}>Situação</label><select id={`item-status-${item.id}`} value={item.status} onChange={(event) => editItem(item.id, { status: event.target.value as PlanItemStatus })}>{Object.entries(itemStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
                      <div className={s.field}><label htmlFor={`item-asset-${item.id}`}>Link do material</label><input id={`item-asset-${item.id}`} type="url" value={item.asset_url} placeholder="https://..." onChange={(event) => editItem(item.id, { asset_url: event.target.value })} /></div>
                      <div className={s.field}><label htmlFor={`item-feedback-${item.id}`}>Feedback e observações</label><textarea id={`item-feedback-${item.id}`} rows={3} value={item.feedback} placeholder="Registre aqui os ajustes ou a resposta recebida fora da plataforma." onChange={(event) => editItem(item.id, { feedback: event.target.value })} /></div>
                      <button type="button" className={s.remove} onClick={() => removeItem(item)}><Trash2 size={15} />Remover entrega</button>
                    </div>}
                  </div>)}
                </div>)}</div>
              )}
            </section>
          </form>}
        </div>
      )}
    </div>
  );
}
