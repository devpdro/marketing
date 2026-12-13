import Head from "next/head";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowUpRight, Check, Moon, Plus, Sun } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  Field,
  GlassSurface,
} from "@/presentation/design-system/components";
import s from "@/presentation/design-system/showcase.module.scss";
import { useTheme } from "@/presentation/design-system/use-theme";
import { useToast } from "@/presentation/design-system/toast";

const colors = [
  ["Fundo", "--ds-bg"],
  ["Moldura", "--ds-frame"],
  ["Barra lateral", "--ds-sidebar"],
  ["Superfície", "--ds-surface"],
  ["Painel", "--ds-panel"],
  ["Elevado", "--ds-surface-raised"],
  ["Texto", "--ds-text"],
  ["Texto secundário", "--ds-muted"],
  ["Borda", "--ds-border"],
  ["Destaque", "--ds-accent"],
  ["Destaque de texto", "--ds-accent-ink"],
  ["Ação", "--ds-action"],
  ["Sucesso", "--ds-success"],
  ["Erro", "--ds-error"],
];
export default function DesignSystem() {
  const { theme, toggleTheme } = useTheme();
  const showToast = useToast();
  const [name, setName] = useState("");
  const [submitted, setSubmitted] = useState(false);
  return (
    <>
      <Head>
        <title>Design system · Marketing</title>
        <meta name="robots" content="noindex" />
      </Head>
      <main className={s.page}>
        <header className={s.top}>
          <Link href="/clientes">
            <ArrowLeft size={16} /> Voltar ao produto
          </Link>
          <div className={s.topActions}>
            <button type="button" className={s.themeToggle} onClick={toggleTheme}>
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
              {theme === "dark" ? "Tema claro" : "Tema escuro"}
            </button>
            <Badge>Fundação · v0.1</Badge>
          </div>
        </header>
        <div className={s.hero}>
          <span className={s.mark}>
            <ArrowUpRight size={30} />
          </span>
          <p className={s.eyebrow}>MARKETING / DESIGN SYSTEM</p>
          <h1>
            Uma linguagem.
            <br />
            <span>Todo o produto.</span>
          </h1>
          <p>
            Os mesmos elementos, do primeiro contato ao próximo passo. Esta
            página usa os componentes reais do sistema.
          </p>
        </div>
        <nav className={s.navigation} aria-label="Seções do design system">
          {["Princípios", "Tipografia", "Cores", "Componentes", "Transparência", "Rolagem", "Medidas"].map(
            (label, index) => (
              <a href={"#section-" + index} key={label}>
                {label}
              </a>
            ),
          )}
        </nav>
        <section id="section-0">
          <h2>01 / Princípios</h2>
          <div className={s.three}>
            <Card>
              <h3>Clareza primeiro</h3>
              <p>
                Uma ação principal por etapa. Texto direto, sem pedir a mesma
                informação duas vezes.
              </p>
            </Card>
            <Card>
              <h3>Consistência dá confiança</h3>
              <p>
                Mesma cor, medida e comportamento para a mesma função. Roxo
                orienta ações; não colore tudo.
              </p>
            </Card>
            <Card>
              <h3>Estados honestos</h3>
              <p>
                Distinguir rascunho, revisão e confirmação. Nunca apresentar uma
                simulação como resultado real.
              </p>
            </Card>
          </div>
        </section>
        <section id="section-1">
          <h2>02 / Tipografia</h2>
          <Card>
            <div className={s.typeHero}>
              Satoshi<span>Aa</span>
            </div>
            <p>
              Uma família, leitura em 550, controles em 600 e títulos em 650. O texto
              pequeno também precisa ser fácil de ler.
            </p>
            {[
              [
                "Título de página",
                "--ds-text-2xl",
                "32 px / 650",
                "Seu próximo passo começa aqui.",
                650,
              ],
              [
                "Título de seção",
                "--ds-text-xl",
                "24 px / 650",
                "Assinaturas",
                650,
              ],
              [
                "Subtítulo",
                "--ds-text-lg",
                "20 px / 650",
                "Conheça cada empresa",
                650,
              ],
              [
                "Texto",
                "--ds-text-base",
                "16 px / 550",
                "Contexto claro para decisões melhores.",
                550,
              ],
              [
                "Controle",
                "--ds-text-sm",
                "14 px / 600",
                "Salvar e revisar entendimento",
                600,
              ],
              [
                "Apoio",
                "--ds-text-xs",
                "12 px / 550",
                "Você pode continuar depois.",
                550,
              ],
            ].map(([label, token, size, sample, weight]) => (
              <div className={s.typeRow} key={String(label)}>
                <div>
                  <strong>{label}</strong>
                  <small>{size}</small>
                </div>
                <p
                  style={{
                    fontSize: `var(${token})`,
                    fontWeight: Number(weight),
                  }}
                >
                  {sample}
                </p>
              </div>
            ))}
            <p className={s.caption}>
              Acentos: agência, revisão, criação, ações. Números: 0123456789 ·
              R$ 1.234,56.
            </p>
          </Card>
        </section>
        <section id="section-2">
          <h2>03 / Cores com função</h2>
          <div className={s.colors}>
            {colors.map(([label, token]) => (
              <Card key={token}>
                <div
                  className={s.swatch}
                  style={{ background: `var(${token})` }}
                />
                <h3>{label}</h3>
                <code>{token}</code>
              </Card>
            ))}
          </div>
        </section>
        <section id="section-3">
          <h2>04 / Componentes reais</h2>
          <div className={s.two}>
            <Card>
              <h3>Botões</h3>
              <p>
                Primário para avançar; secundário para alternativas; discreto
                para apoio.
              </p>
              <div className={s.row}>
                <Button onClick={() => showToast("Exemplo de ação concluída.", "success")}>
                  <Plus size={16} /> Ação principal
                </Button>
                <Button variant="secondary" onClick={() => showToast("Exemplo de aviso de erro.", "error")}>
                  Secundário
                </Button>
                <Button variant="ghost" onClick={() => showToast("Ação discreta concluída.", "success")}>
                  Discreto
                </Button>
              </div>
              <div className={s.row}>
                <Button disabled>Indisponível</Button>
                <Button loading>Salvar</Button>
              </div>
              <p>Use Tab para conferir o foco. Clique para ver os toasts; nenhum dado é enviado.</p>
              <h3>Status</h3>
              <div className={s.row}>
                <Badge>Rascunho</Badge>
                <Badge tone="warning">Em revisão</Badge>
                <Badge tone="success">Confirmado</Badge>
                <Badge tone="error">Falha ao salvar</Badge>
              </div>
            </Card>
            <Card>
              <h3>Campos e validação</h3>
              <p>
                Rótulo visível, orientação e erro junto do campo. Exemplo sem
                conexão com o banco.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSubmitted(true);
                }}
                noValidate
                className={s.form}
              >
                <Field
                  label="Nome da empresa"
                  placeholder="Ex.: América Financeira"
                  value={name}
                  required
                  onChange={(e) => {
                    setName(e.target.value);
                    setSubmitted(false);
                  }}
                  error={
                    submitted && !name.trim()
                      ? "Informe o nome da empresa para continuar."
                      : undefined
                  }
                  hint="Use o nome pelo qual a empresa é conhecida."
                />
                <Field
                  label="Site"
                  placeholder="https://empresa.com.br"
                  type="url"
                  hint="Opcional."
                />
                <Field
                  label="Campo indisponível"
                  disabled
                  value="Aguardando integração"
                  readOnly
                />
                <Button type="submit" variant="secondary">
                  <Check size={16} /> Validar exemplo
                </Button>
                <p role="status">
                  {submitted && name.trim()
                    ? "Exemplo validado. Nada foi salvo."
                    : ""}
                </p>
              </form>
            </Card>
          </div>
        </section>
        <section id="section-4">
          <h2>05 / Transparência</h2>
          <p>
            Menus e diálogos compartilham a mesma transparência. Nos formulários,
            os campos ganham um fundo mais definido para preservar a leitura.
          </p>
          <div className={s.glassStage}>
            <div className={s.glassBackdrop} aria-hidden="true">
              <span>ÁREA DE TRABALHO</span>
              <strong>Contexto em movimento.</strong>
              <span>O conteúdo por trás continua aparecendo.</span>
            </div>
            <GlassSurface className={s.glassExample}>
              <strong>pessoa@exemplo.com</strong>
              <span>Configurações</span>
              <span>Sair</span>
            </GlassSurface>
            <GlassSurface variant="dialog" className={s.glassDialogExample}>
              <strong>Novo cliente</strong>
              <span>Diálogo translúcido com campos destacados.</span>
              <div>Nome da empresa</div>
            </GlassSurface>
          </div>
          <p className={s.caption}>
            O menu da conta usa a variante padrão. A criação rápida de cliente
            usa o diálogo; o perfil completo fica na página do cliente.
          </p>
        </section>
        <section id="section-5">
          <h2>06 / Rolagem</h2>
          <Card>
            <h3>Discreta e consistente</h3>
            <p>Trilho sutil, indicador cinza e largura de 8 px. O mesmo padrão vale para páginas, menus e diálogos, nos temas claro e escuro.</p>
            <div className={s.scrollSample} tabIndex={0} aria-label="Exemplo de área com rolagem">
              {["Clientes", "Contexto", "Estratégia", "Conteúdo", "Calendário", "Resultados", "Configurações"].map((item) => (
                <div key={item}>{item}</div>
              ))}
            </div>
            <p className={s.caption}>Role com o mouse, trackpad ou teclado para conferir. Tokens: <code>--ds-scrollbar-size</code>, <code>--ds-scrollbar-track</code> e <code>--ds-scrollbar-thumb</code>.</p>
          </Card>
        </section>
        <section id="section-6">
          <h2>07 / Medidas e uso</h2>
          <div className={s.two}>
            <Card>
              <h3>Espaçamento</h3>
              <p>
                Escala baseada em 4 px. Use os tokens em vez de inventar valores
                em cada tela.
              </p>
              {[1, 2, 3, 4, 6, 8, 12].map((n) => (
                <div className={s.spaceRow} key={n}>
                  <code>space-{n}</code>
                  <span style={{ width: `var(--ds-space-${n})` }} />
                  <small>{n * 4} px</small>
                </div>
              ))}
            </Card>
            <Card>
              <h3>Superfícies e controles</h3>
              <p>
                Altura mínima de controle: 44 px.
                <br />
                Cantos: 6, 8 e 12 px.
                <br />
                Corpo de texto: entrelinha 1,6.
                <br />
                Foco sempre visível; status sempre acompanhado de texto.
              </p>
              <h3>Como reutilizar</h3>
              <p>
                Importe Button, LoadingSpinner, Field, Card, GlassSurface e Badge da biblioteca.
                Use o toast compartilhado para avisos de ações; ajustes de layout ficam na página.
              </p>
              <p className={s.caption}>
                Fundação inicial, não um catálogo completo. Novos padrões entram
                conforme o produto precisar.
              </p>
            </Card>
          </div>
        </section>
        <footer className={s.footer}>
          Marketing · Design system vivo · Satoshi
        </footer>
      </main>
    </>
  );
}
