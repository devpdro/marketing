import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useCallback, useEffect, useRef, useState } from "react";
import { authRequest, saveThemePreference } from "@/data/services/auth";
import { clientRequest, type Client } from "@/data/services/clients";
import type { SessionUser } from "@/data/models/session-user";
import {
  ArrowUpRight,
  Building2,
  ClipboardList,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sun,
  UserRound,
  X,
} from "lucide-react";
import { ClientsContent } from "@/presentation/pages/clients/clients-content";
import { scrollToClientSection } from "@/presentation/pages/clients/client-editor-sections";
import { GlassSurface, LoadingSpinner } from "@/presentation/design-system/components";
import { useToast } from "@/presentation/design-system/toast";
import { applyTheme, useTheme } from "@/presentation/design-system/use-theme";
import { PageSearch } from "./page-search";
import s from "./workspace-shell.module.scss";

export function WorkspaceShell({
  section,
  user,
}: {
  section: "clients" | "settings";
  user?: SessionUser;
}) {
  const router = useRouter();
  const showToast = useToast();
  const { theme } = useTheme();
  const clientInUrl =
    typeof router.query.marca === "string"
      ? router.query.marca
      : typeof router.query.cliente === "string"
        ? router.query.cliente
        : undefined;
  const creatingClient = section === "clients" && clientInUrl === "novo";
  const viewingClient = section === "clients" && !!clientInUrl && !creatingClient;
  const viewingPlan = viewingClient && router.query.area === "plano";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [savingTheme, setSavingTheme] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const profile = useRef<HTMLDivElement>(null);
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLElement>(null);
  const activeClient = viewingClient
    ? clients.find((client) => client.id === clientInUrl)
    : undefined;
  const pageTitle =
    section === "settings"
      ? "Perfil"
      : creatingClient
        ? "Clientes"
        : clientInUrl
          ? `${viewingPlan ? "Plano de " : "Editar "}${activeClient?.name ?? "cliente"}`
          : "Clientes";

  useEffect(() => {
    if (user?.theme === "dark" || user?.theme === "light") {
      applyTheme(user.theme);
    }
  }, [user?.theme]);

  async function changeTheme() {
    if (savingTheme) return;
    const previous = theme;
    const next = theme === "dark" ? "light" : "dark";
    applyTheme(next);
    setSavingTheme(true);
    try {
      await saveThemePreference(next);
    } catch {
      applyTheme(previous);
    } finally {
      setSavingTheme(false);
    }
  }

  useEffect(() => {
    let alive = true;
    void clientRequest<Client[]>()
      .then((items) => {
        if (alive) setClients(items);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  function clientSaved(client: Client) {
    setClients((previous) => [
      client,
      ...previous.filter((item) => item.id !== client.id),
    ]);
  }

  function clientDeleted(id: string) {
    setClients((previous) => previous.filter((client) => client.id !== id));
  }

  const clientsLoaded = useCallback((items: Client[]) => {
    setClients(items);
  }, []);

  const closeOverlaysForSearch = useCallback(() => {
    setMobileOpen(false);
    setProfileOpen(false);
  }, []);

  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await authRequest("logout");
      await router.replace("/login");
    } catch {
      showToast("Não foi possível sair. Tente novamente.", "error");
    } finally {
      setLoggingOut(false);
    }
  }

  useEffect(() => {
    function dismiss(event: MouseEvent) {
      if (!profile.current?.contains(event.target as Node))
        setProfileOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setProfileOpen(false);
        setMobileOpen(false);
      }
    }
    document.addEventListener("mousedown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const trigger = menuTrigger.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const elements = Array.from(
      drawer.current?.querySelectorAll<HTMLElement>("button, a[href]") ?? [],
    ).filter((element) => element.getClientRects().length > 0);
    elements[0]?.focus();
    function trap(event: KeyboardEvent) {
      if (event.key !== "Tab" || !elements.length) return;
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", trap);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", trap);
      trigger?.focus();
    };
  }, [mobileOpen]);

  return (
    <>
      <Head>
        <title>{`${pageTitle} · Marketing`}</title>
        <meta name="robots" content="noindex" />
      </Head>
      <div className={s.frame}>
        {mobileOpen && (
          <button
            className={s.scrim}
            aria-label="Fechar navegação"
            onClick={() => setMobileOpen(false)}
          />
        )}
        <aside
          ref={drawer}
          className={`${s.sidebar} ${mobileOpen ? s.mobileOpen : ""}`}
          aria-label="Navegação principal"
          role={mobileOpen ? "dialog" : undefined}
          aria-modal={mobileOpen || undefined}
        >
          <div className={`${s.brandRow} ${viewingClient ? s.brandRowEditing : ""}`}>
            <Link href="/clientes" className={s.brand} aria-label="Marketing, clientes">
              <span className={s.brandIcon}><ArrowUpRight size={23} /></span>
              <span className={s.brandText}>marketing<span>.</span></span>
            </Link>
            <button
              className={s.closeMobile}
              onClick={() => setMobileOpen(false)}
              aria-label="Fechar menu"
            >
              <X size={20} />
            </button>
          </div>
          <nav className={s.nav}>
            {viewingClient ? (
              <div className={s.navSection}>
                <Link
                  href={{ pathname: "/clientes", query: { cliente: clientInUrl, secao: "detalhes" } }}
                  shallow
                  scroll={false}
                  aria-current={!viewingPlan ? "page" : undefined}
                  onClick={() => {
                    setMobileOpen(false);
                    requestAnimationFrame(() => scrollToClientSection("detalhes"));
                  }}
                >
                  <Building2 size={17} />
                  <span>Perfil do cliente</span>
                </Link>
                <Link
                  href={{ pathname: "/clientes", query: { cliente: clientInUrl, area: "plano" } }}
                  shallow
                  scroll={false}
                  aria-current={viewingPlan ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                >
                  <ClipboardList size={17} />
                  <span>Plano de ação</span>
                </Link>
              </div>
            ) : (
              <div className={s.navSection}>
                <Link
                  href="/clientes"
                  aria-current={section === "clients" ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                >
                  <Building2 size={17} />
                  <span>Clientes</span>
                </Link>
              </div>
            )}
          </nav>
          <button type="button" className={s.sidebarLogout} onClick={() => void logout()}>
            <LogOut size={17} />
            <span>Sair</span>
          </button>
        </aside>
        <div className={s.mainColumn} data-client-scroll-container>
          <header className={s.topbar}>
            <div className={s.breadcrumb}>
              <button
                ref={menuTrigger}
                className={s.menuButton}
                aria-label="Abrir menu"
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen(true)}
              >
                <Menu size={20} />
              </button>
              <PageSearch clients={clients} onOpen={closeOverlaysForSearch} />
            </div>
            <div className={s.headerActions}>
              <button
                type="button"
                className={s.themeButton}
                aria-label={theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro"}
                title={theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro"}
                onClick={() => void changeTheme()}
                disabled={savingTheme}
                aria-busy={savingTheme || undefined}
              >
                {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
              </button>
              <div ref={profile} className={s.profile}>
                <button
                  className={s.profileButton}
                  aria-label="Abrir menu da conta"
                  aria-haspopup="true"
                  aria-expanded={profileOpen}
                  onClick={() => setProfileOpen(!profileOpen)}
                >
                  <span>{user?.name?.slice(0, 1).toUpperCase() ?? "M"}</span>
                </button>
                {profileOpen && (
                  <GlassSurface className={s.profileMenu} aria-label="Opções da conta">
                    <strong className={s.profileEmail}>{user?.email ?? "Sua conta"}</strong>
                    <Link href="/configuracoes" className={s.profileOption} onClick={() => setProfileOpen(false)}>
                      <Settings size={16} />
                      <span>Configurações</span>
                    </Link>
                    <button type="button" className={s.profileLogout} onClick={() => void logout()} disabled={loggingOut} aria-busy={loggingOut || undefined}>
                      {loggingOut ? <LoadingSpinner /> : <LogOut size={16} />}
                      <span>{loggingOut ? "Saindo…" : "Sair"}</span>
                    </button>
                  </GlassSurface>
                )}
              </div>
            </div>
          </header>
          <main className={`${s.content} ${viewingClient ? s.contentEditing : ""}`}>
            {section === "clients" ? (
              <ClientsContent userId={user?.id ?? "anonymous"} onBrandSaved={clientSaved} onBrandDeleted={clientDeleted} onBrandsLoaded={clientsLoaded} />
            ) : (
              <div className={s.settingsPage}>
                <h1 className={s.settingsTitle}>Perfil</h1>
                <section className={s.settingsCard} aria-label="Dados da conta">
                  <div className={s.settingsCardHeader}>
                    <UserRound size={18} />
                    <h2>Seus dados</h2>
                    <p>Nome e e-mail cadastrados na sua conta.</p>
                  </div>
                  <dl>
                    <div><dt>Nome</dt><dd>{user?.name ?? "—"}</dd></div>
                    <div><dt>E-mail</dt><dd>{user?.email ?? "—"}</dd></div>
                  </dl>
                  <button type="button" className={s.settingsLogout} onClick={() => void logout()} disabled={loggingOut} aria-busy={loggingOut || undefined}>
                    {loggingOut ? <LoadingSpinner /> : <LogOut size={16} />} {loggingOut ? "Saindo…" : "Sair"}
                  </button>
                </section>
              </div>
            )}
          </main>
        </div>
      </div>
    </>
  );
}
