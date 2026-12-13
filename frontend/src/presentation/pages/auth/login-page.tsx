import Head from "next/head";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, Layers3, Sparkles, Workflow, UserRound, ArrowUpRight } from "lucide-react";
import styles from "./login-page.module.scss";

type Fields = { name: string; email: string; password: string };
const features = [
  { icon: Layers3, title: "Contexto conectado", text: "Cada cliente, sua história. Tudo no mesmo lugar." },
  { icon: Sparkles, title: "Estratégia com inteligência", text: "Mais clareza para transformar ideias em direção." },
  { icon: Workflow, title: "Uma operação mais leve", text: "Menos tarefas repetidas. Mais espaço para criar." },
];

export function LoginPage() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [visible, setVisible] = useState(false);
  const [notice, setNotice] = useState("");
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Fields>();
  const isLogin = mode === "login";
  function switchMode(next: typeof mode) { setMode(next); setNotice(""); setVisible(false); reset(); }

  return <>
    <Head><title>{isLogin ? "Entrar" : "Criar conta"} · Marketing</title><meta name="description" content="Seu espaço para conectar contexto, estratégia e uma operação de marketing mais leve." /></Head>
    <main className={styles.shell}>
      <section className={styles.story} aria-label="Conheça o Marketing">
        <div className={styles.orbit} aria-hidden="true" />
        <div className={styles.brand}><span className={styles.mark}><Layers3 size={23} strokeWidth={2.2} /></span>marketing<span className={styles.brandDot}>.</span></div>
        <div className={styles.intro}>
          <p className={styles.eyebrow}><span /> MENOS COMPLEXIDADE. MAIS POSSIBILIDADES.</p>
          <h1>Sua agência.<br />Uma nova forma<br />de <span>fazer acontecer.</span></h1>
          <p className={styles.description}>Da primeira ideia à próxima conquista.<br />Conecte estratégia, criatividade e operação<br className={styles.desktopBreak} /> em um só lugar.</p>
        </div>
        <div className={styles.features}>{features.map(({ icon: Icon, title, text }) => <div className={styles.feature} key={title}><span className={styles.featureIcon}><Icon size={20} strokeWidth={1.7} /></span><div><h2>{title}</h2><p>{text}</p></div><ArrowUpRight className={styles.featureArrow} size={16} aria-hidden="true" /></div>)}</div>
        <p className={styles.storyFoot}>PENSADO PARA QUEM FAZ ACONTECER.</p>
      </section>
      <section className={styles.access} aria-label="Acesso à plataforma">
        <div className={styles.formWrap}>
          <div className={styles.tabs} aria-label="Tipo de acesso"><button type="button" aria-pressed={isLogin} onClick={() => switchMode("login")}>Entrar</button><button type="button" aria-pressed={!isLogin} onClick={() => switchMode("register")}>Criar conta</button></div>
          <div className={styles.formHeading}><p className={styles.kicker}>SEU PRÓXIMO CAPÍTULO COMEÇA AQUI</p><h2>{isLogin ? "Bom ter você de volta." : "Vamos começar juntos."}</h2><p>{isLogin ? "Entre para continuar de onde parou." : "Crie seu acesso ao Marketing."}</p></div>
          <button type="button" className={styles.google} onClick={() => setNotice("O acesso com Google estará disponível quando a integração de contas for concluída.")}><span className={styles.googleIcon} aria-hidden="true">G</span>Continuar com Google</button>
          <div className={styles.divider}><span />ou use seu e-mail<span /></div>
          <form noValidate onSubmit={handleSubmit(() => setNotice("Esta é a prévia da tela. O acesso e a criação de contas ainda não estão conectados; nenhum dado foi enviado."))}>
            {!isLogin && <div className={styles.field}><label htmlFor="name">Seu nome</label><div className={styles.inputWrap}><UserRound size={18} aria-hidden="true" /><input id="name" autoComplete="name" placeholder="Como podemos chamar você?" aria-invalid={!!errors.name} aria-describedby={errors.name ? "name-error" : undefined} {...register("name", { required: "Informe seu nome.", validate: value => !!value.trim() || "Informe seu nome." })} /></div>{errors.name && <p id="name-error" className={styles.error}>{errors.name.message}</p>}</div>}
            <div className={styles.field}><label htmlFor="email">E-mail</label><div className={styles.inputWrap}><Mail size={18} aria-hidden="true" /><input id="email" type="email" autoComplete="email" placeholder="voce@empresa.com" aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} {...register("email", { required: "Informe seu e-mail.", pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Informe um e-mail válido." } })} /></div>{errors.email && <p id="email-error" className={styles.error}>{errors.email.message}</p>}</div>
            <div className={styles.field}><div className={styles.labelRow}><label htmlFor="password">Senha</label>{isLogin && <button type="button" onClick={() => setNotice("A recuperação de senha estará disponível quando o serviço de contas for conectado.")}>Esqueceu a senha?</button>}</div><div className={styles.inputWrap}><LockKeyhole size={18} aria-hidden="true" /><input id="password" type={visible ? "text" : "password"} autoComplete={isLogin ? "current-password" : "new-password"} placeholder={isLogin ? "Insira sua senha" : "Crie sua senha"} aria-invalid={!!errors.password} aria-describedby={errors.password ? "password-error" : undefined} {...register("password", { required: "Informe sua senha." })} /><button type="button" className={styles.eye} aria-label={visible ? "Ocultar senha" : "Mostrar senha"} aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? <Eye size={18} /> : <EyeOff size={18} />}</button></div>{errors.password && <p id="password-error" className={styles.error}>{errors.password.message}</p>}</div>
            <button type="submit" className={styles.submit}>{isLogin ? "Entrar na plataforma" : "Criar minha conta"}<ArrowRight size={18} aria-hidden="true" /></button>
          </form>
          {notice && <p className={styles.notice} role="status">{notice}</p>}
          <p className={styles.switch}>{isLogin ? "Ainda não tem uma conta?" : "Já tem uma conta?"} <button type="button" onClick={() => switchMode(isLogin ? "register" : "login")}>{isLogin ? "Comece aqui" : "Entrar"}</button></p>
        </div>
        <footer className={styles.footer}><span>© {new Date().getFullYear()} Marketing</span><span><LockKeyhole size={12} />Seu espaço. Suas possibilidades.</span></footer>
      </section>
    </main>
  </>;
}
