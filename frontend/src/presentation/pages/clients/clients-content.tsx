import Link from "next/link";
import Image from "next/image";
import { Button, LoadingSpinner } from "@/presentation/design-system/components";
import { useToast } from "@/presentation/design-system/toast";
import { useRouter } from "next/router";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  UserRoundPlus,
  Globe2,
  Pencil,
  Search,
  Settings,
  Trash2,
  X,
} from "lucide-react";
import s from "./clients-content.module.scss";
import { ClientDetailsEditor } from "./client-details-editor";
import { ClientActionPlan } from "./client-action-plan";
import { NewClientWizard } from "./new-client-wizard";
import { clientRequest, type Client } from "@/data/services/clients";

type ClientDraft = Client;
const storageKey = "marketing.client-drafts.v1";

function clientWebsiteLabel(website: string) {
  if (!website.trim()) return "";
  try {
    return new URL(website).hostname.replace(/^www\./i, "");
  } catch {
    return website;
  }
}

function clientWebsiteHref(website: string): string | null {
  try {
    const url = new URL(website);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function ClientsSkeleton() {
  return (
    <section className={s.page} role="status" aria-busy="true">
      <span className={s.visuallyHidden}>Carregando clientes…</span>
      <div className={`${s.heading} ${s.listHeading} ${s.skeletonHeading}`} aria-hidden="true">
        <span className={`${s.skeletonBlock} ${s.skeletonTitle}`} />
        <div className={s.skeletonHeadingActions}>
          <span className={`${s.skeletonBlock} ${s.skeletonSearch}`} />
          <span className={`${s.skeletonBlock} ${s.skeletonButton}`} />
        </div>
      </div>
      <div className={s.clientList} aria-hidden="true">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className={`${s.clientCard} ${s.skeletonCard}`}>
            <div className={s.skeletonArtwork}>
              <span className={`${s.skeletonBlock} ${s.skeletonAvatar}`} />
            </div>
            <div className={s.skeletonCardBody}>
              <span className={`${s.skeletonBlock} ${s.skeletonName}`} />
              <span className={`${s.skeletonBlock} ${s.skeletonWebsite}`} />
              <span className={`${s.skeletonBlock} ${s.skeletonFooter}`} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function ClientsContent({
  onBrandSaved,
  onBrandDeleted,
  onBrandsLoaded,
  userId,
}: {
  onBrandSaved?: (brand: Client) => void;
  onBrandDeleted?: (id: string) => void;
  onBrandsLoaded?: (brands: Client[]) => void;
  userId: string;
}) {
  const router = useRouter();
  const showToast = useToast();
  const [clients, setClients] = useState<ClientDraft[]>([]);
  const [ready, setReady] = useState(false);
  const [query, setQuery] = useState("");
  const [openActions, setOpenActions] = useState<string | null>(null);
  const [deletingClient, setDeletingClient] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loadFailed, setLoadFailed] = useState(false);
  const actionsRef = useRef<HTMLDivElement | null>(null);
  const view =
    typeof router.query.marca === "string"
      ? router.query.marca
      : typeof router.query.cliente === "string"
        ? router.query.cliente
        : undefined;
  const selected = clients.find((client) => client.id === view);
  const viewingPlan = router.query.area === "plano";

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const saved = await clientRequest<Client[]>();
        // Import old drafts once by stable UUID. Keep the local backup untouched.
        const legacy = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
        if (!Array.isArray(legacy))
          throw new Error(
            "Não foi possível ler os rascunhos antigos. A cópia local foi preservada.",
          );
        for (const item of legacy) {
          if (
            !item ||
            !["id", "name", "website", "notes"].every(
              (key) => typeof item[key] === "string",
            )
          )
            throw new Error(
              "Um rascunho antigo está inválido. A cópia local foi preservada.",
            );
          if (!saved.some((client) => client.id === item.id)) {
            const imported = await clientRequest<Client | { id: string; deleted: true }>("/import", "POST", item);
            if (!("deleted" in imported)) saved.push(imported);
          }
        }
        if (active) {
          setClients(saved);
          onBrandsLoaded?.(saved);
        }
      } catch (cause) {
        if (active) {
          setLoadFailed(true);
          setError(
            cause instanceof Error
              ? cause.message
              : "Não foi possível carregar os clientes.",
          );
        }
      } finally {
        if (active) setReady(true);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [onBrandsLoaded]);

  useEffect(() => {
    if (!openActions) return;
    function closeOutside(event: PointerEvent) {
      if (!actionsRef.current?.contains(event.target as Node)) setOpenActions(null);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        actionsRef.current?.querySelector("button")?.focus();
        setOpenActions(null);
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [openActions]);

  async function deleteClient(client: Client) {
    if (deletingClient) return;
    setOpenActions(null);
    if (!window.confirm(`Excluir ${client.name}? O cliente sairá da lista. Esta ação não pode ser desfeita por aqui.`)) return;
    setDeletingClient(client.id);
    setError("");
    try {
      await clientRequest<{ id: string; deleted: true }>(`/${client.id}`, "DELETE", { version: client.version });
      setClients((previous) => previous.filter((item) => item.id !== client.id));
      onBrandDeleted?.(client.id);
      showToast("Cliente excluído.", "success");
      try {
        const legacy = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
        if (Array.isArray(legacy)) localStorage.setItem(storageKey, JSON.stringify(legacy.filter((item) => item?.id !== client.id)));
      } catch {
        // The server still keeps this client deleted if local storage is unavailable.
      }
    } catch (cause) {
      showToast(cause instanceof Error ? cause.message : "Não foi possível excluir o cliente.", "error");
    } finally {
      setDeletingClient(null);
    }
  }

  function updateSavedClient(client: Client) {
    setClients((previous) => [client, ...previous.filter((item) => item.id !== client.id)]);
    onBrandSaved?.(client);
  }

  if (!ready || !router.isReady)
    return <ClientsSkeleton />;
  if (loadFailed)
    return (
      <section className={s.page}>
        <h1>Não foi possível carregar os clientes</h1>
        <p role="alert" className={s.error}>
          {error}
        </p>
        <p>Os rascunhos antigos continuam preservados neste navegador.</p>
        <Button variant="primary" onClick={() => router.reload()}>
          Tentar novamente
        </Button>
      </section>
    );
  if (view && view !== "novo" && !selected)
    return (
      <section className={s.page}>
        <h1>Cliente não encontrado</h1>
        <p>Não encontramos este cliente no banco de dados.</p>
        <Link href="/clientes">Voltar para clientes</Link>
      </section>
    );

  const normalizedQuery = query.trim().toLocaleLowerCase();
  const visibleClients = clients.filter((client) =>
    [client.name, client.website, client.profile?.niche, client.profile?.subniche]
      .some((value) => value?.toLocaleLowerCase().includes(normalizedQuery)),
  );

  return (
    <section className={`${s.page} ${selected ? s.editorPage : ""}`}>
      {selected ? (
        viewingPlan
          ? <ClientActionPlan key={selected.id} client={selected} />
          : <ClientDetailsEditor key={selected.id} client={selected} onSaved={updateSavedClient} />
      ) : (
        <>
          <header className={`${s.heading} ${s.listHeading}`}>
            <div>
              <h1>Clientes</h1>
            </div>
            <div className={s.listActions}>
              {clients.length > 0 && (
                <div className={`${s.siteInput} ${s.searchField}`}>
                  <Search size={16} />
                  <input
                    aria-label="Buscar cliente"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Buscar empresa"
                  />
                  {query && (
                    <button type="button" aria-label="Limpar busca" onClick={() => setQuery("")}>
                      <X size={15} />
                    </button>
                  )}
                </div>
              )}
              <Link className={`${s.primary} ${s.newClient}`} href="/clientes?cliente=novo">
                <UserRoundPlus size={17} /> Novo cliente
              </Link>
            </div>
          </header>
          {!clients.length ? (
            <div className={s.emptyClients}>Nenhum cliente encontrado</div>
          ) : (
            <div className={s.clientList}>
              {visibleClients.map((client) => {
                const websiteLabel = clientWebsiteLabel(client.website);
                const websiteHref = clientWebsiteHref(client.website);
                const nicheLabel = [client.profile?.niche, client.profile?.subniche].filter(Boolean).join(" · ") || "Nicho não informado";
                const brandColor = /^#[0-9a-fA-F]{6}$/.test(client.profile?.brand_color ?? "")
                  ? client.profile?.brand_color ?? "#7546B7"
                  : "#7546B7";
                return (
                  <article key={client.id} className={s.clientCard}>
                    <div className={s.clientCardMain}>
                      <div className={s.clientArtwork} style={{ "--client-brand-color": brandColor } as CSSProperties}>
                        {client.logo_path ? (
                          <Image unoptimized src={`/api/clients/${client.id}/logo`} width={200} height={130} alt="" />
                        ) : <span aria-hidden="true">{client.name.slice(0, 2).toUpperCase()}</span>}
                      </div>
                      <div className={s.clientCardBody}>
                        <div className={s.clientIdentity}>
                          <h3>{client.name}</h3>
                          <p>{websiteLabel || "Site não informado"}</p>
                        </div>
                      </div>
                    </div>
                    <div className={s.clientCardFooter}>
                      <span title={nicheLabel}>{nicheLabel}</span>
                      <div className={s.clientActions} ref={openActions === client.id ? actionsRef : undefined}>
                        <button
                          type="button"
                          className={s.clientActionsTrigger}
                          aria-label={deletingClient === client.id ? `Excluindo ${client.name}` : `Ações de ${client.name}`}
                          aria-expanded={openActions === client.id}
                          aria-controls={openActions === client.id ? `client-actions-${client.id}` : undefined}
                          aria-busy={deletingClient === client.id || undefined}
                          disabled={deletingClient === client.id}
                          onClick={() => setOpenActions((current) => current === client.id ? null : client.id)}
                        >
                          {deletingClient === client.id ? <LoadingSpinner size={17} /> : <Settings size={17} aria-hidden="true" />}
                        </button>
                        {openActions === client.id && (
                          <div id={`client-actions-${client.id}`} className={s.clientActionsMenu} role="group" aria-label={`Ações de ${client.name}`}>
                            <strong>Ações</strong>
                            <Link href={{ pathname: "/clientes", query: { cliente: client.id } }} onClick={() => setOpenActions(null)}><Pencil size={16} /> Editar cliente</Link>
                            {websiteHref && <a href={websiteHref} target="_blank" rel="noopener noreferrer" onClick={() => setOpenActions(null)}><Globe2 size={16} /> Visitar site</a>}
                            <button type="button" className={s.deleteClientAction} disabled={deletingClient === client.id} onClick={() => void deleteClient(client)}><Trash2 size={16} /> Excluir cliente</button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
              {visibleClients.length === 0 && (
                <p className={s.emptyClients}>Nenhum cliente encontrado</p>
              )}
            </div>
          )}
        </>
      )}
      {view === "novo" && (
        <NewClientWizard userId={userId} onCreated={updateSavedClient} />
      )}
    </section>
  );
}
