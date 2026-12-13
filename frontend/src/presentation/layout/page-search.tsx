import { useRouter } from "next/router";
import { useEffect, useRef, useState } from "react";
import {
  Building2,
  FileText,
  UserRoundPlus,
  Search,
  Settings,
  X,
  type LucideIcon,
} from "lucide-react";
import type { Client } from "@/data/services/clients";
import s from "./page-search.module.scss";

type PageEntry = {
  id: string;
  label: string;
  detail?: string;
  href: string;
  group: "Páginas" | "Clientes";
  icon: LucideIcon;
};

const pages: PageEntry[] = [
  { id: "clients", label: "Clientes", href: "/clientes", group: "Páginas", icon: Building2 },
  { id: "new-client", label: "Novo cliente", href: "/clientes?cliente=novo", group: "Páginas", icon: UserRoundPlus },
  { id: "settings", label: "Perfil", detail: "Configurações", href: "/configuracoes", group: "Páginas", icon: Settings },
];

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
}

export function PageSearch({ clients, onOpen }: { clients: Client[]; onOpen?: () => void }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  const entries: PageEntry[] = [
    ...pages,
    ...clients.map((client) => ({
      id: `client-${client.id}`,
      label: client.name,
      detail: "Editar cliente",
      href: `/clientes?cliente=${encodeURIComponent(client.id)}`,
      group: "Clientes" as const,
      icon: FileText,
    })),
  ];
  const term = normalize(query.trim());
  const filtered = term
    ? entries.filter((entry) => normalize(`${entry.label} ${entry.detail ?? ""}`).includes(term))
    : entries;
  const selectedIndex = Math.min(activeIndex, Math.max(0, filtered.length - 1));

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (!dialog.current?.open && document.querySelector("dialog[open]")) return;
        if (!dialog.current?.open) onOpen?.();
        setOpen((current) => !current);
      }
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, [onOpen]);

  useEffect(() => {
    if (open && !dialog.current?.open) {
      dialog.current?.showModal();
      requestAnimationFrame(() => input.current?.focus());
    } else if (!open && dialog.current?.open) {
      dialog.current.close();
    }
  }, [open]);

  function close() {
    setOpen(false);
    setQuery("");
    setActiveIndex(0);
    trigger.current?.focus();
  }

  function navigate(entry: PageEntry) {
    close();
    void router.push(entry.href);
  }

  function openSearch() {
    onOpen?.();
    setOpen(true);
  }

  function onSearchKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" && filtered.length) {
      event.preventDefault();
      const next = (selectedIndex + 1) % filtered.length;
      setActiveIndex(next);
      requestAnimationFrame(() => document.getElementById(`page-search-${filtered[next].id}`)?.scrollIntoView({ block: "nearest" }));
    } else if (event.key === "ArrowUp" && filtered.length) {
      event.preventDefault();
      const next = (selectedIndex - 1 + filtered.length) % filtered.length;
      setActiveIndex(next);
      requestAnimationFrame(() => document.getElementById(`page-search-${filtered[next].id}`)?.scrollIntoView({ block: "nearest" }));
    } else if (event.key === "Enter" && filtered[selectedIndex]) {
      event.preventDefault();
      navigate(filtered[selectedIndex]);
    }
  }

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={s.trigger}
        aria-label="Pesquisar páginas e clientes"
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+K Meta+K"
        onClick={openSearch}
      >
        <Search size={17} />
        <span>Pesquisar páginas e clientes</span>
        <kbd>⌘ K</kbd>
      </button>
      <dialog
        ref={dialog}
        className={s.dialog}
        aria-label="Pesquisar páginas e clientes"
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        onClick={(event) => {
          if (event.target === dialog.current) close();
        }}
        onClose={() => setOpen(false)}
      >
        <div className={s.searchField}>
          <Search size={18} />
          <input
            ref={input}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={onSearchKeyDown}
            placeholder="Busque páginas e clientes"
            aria-label="Busque páginas e clientes"
            aria-controls="page-search-results"
            aria-activedescendant={filtered[selectedIndex] ? `page-search-${filtered[selectedIndex].id}` : undefined}
          />
          <button type="button" className={s.close} aria-label="Fechar busca" onClick={close}>
            <X size={17} />
          </button>
        </div>
        <div id="page-search-results" className={s.results} role="listbox" aria-label="Páginas e clientes encontrados">
          {(["Páginas", "Clientes"] as const).map((group) => {
            const groupEntries = filtered.filter((entry) => entry.group === group);
            if (!groupEntries.length) return null;
            return (
              <div key={group} role="group" aria-label={group}>
                <p className={s.groupLabel}>{group}</p>
                {groupEntries.map((entry) => {
                  const index = filtered.indexOf(entry);
                  const Icon = entry.icon;
                  return (
                    <button
                      key={entry.id}
                      id={`page-search-${entry.id}`}
                      type="button"
                      role="option"
                      aria-selected={index === selectedIndex}
                      className={s.result}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => navigate(entry)}
                    >
                      <Icon size={17} />
                      <span>{entry.label}</span>
                      {entry.detail && <small>{entry.detail}</small>}
                    </button>
                  );
                })}
              </div>
            );
          })}
          {!filtered.length && <p className={s.empty}>Nenhuma página ou cliente encontrado.</p>}
        </div>
      </dialog>
    </>
  );
}
