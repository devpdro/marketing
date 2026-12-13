import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { LoadingSpinner } from "@/presentation/design-system/components";
import { useToast } from "@/presentation/design-system/toast";
import { authRequest } from "@/data/services/auth";
import { clientRequest, type Client } from "@/data/services/clients";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  UserRound,
  Layers3,
  WandSparkles,
  Orbit,
  ArrowUpRight,
} from "lucide-react";
import styles from "./login-page.module.scss";

type Fields = { name: string; email: string; password: string };
const features = [
  {
    icon: Layers3,
    title: "Tudo no mesmo lugar",
    description: "Menos abas abertas. Mais clareza para decidir.",
  },
  {
    icon: WandSparkles,
    title: "Inteligência a seu favor",
    description: "Mais espaço para as ideias que fazem a diferença.",
  },
  {
    icon: Orbit,
    title: "Uma operação mais leve",
    description: "Do primeiro insight ao próximo grande passo.",
  },
];

export function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [visible, setVisible] = useState(false);
  const showToast = useToast();
  const {
    register,
    handleSubmit,
    getValues,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Fields>();
  const signingUp = mode === "register";

  function switchMode(next: typeof mode) {
    const email = getValues("email")?.trim() ?? "";

    setMode(next);
    setVisible(false);
    reset({ name: "", email, password: "" });
  }

  async function submit(fields: Fields) {
    try {
      await authRequest(signingUp ? "register" : "login", {
        ...(signingUp ? { name: fields.name.trim() } : {}),
        email: fields.email.trim(),
        password: fields.password,
      });
      if (signingUp) {
        setMode("login");
        setVisible(false);
        reset({ name: "", email: fields.email.trim(), password: "" });
        showToast("Conta criada! Agora entre com seu e-mail e senha.", "success");
        return;
      }
      let destination = "/clientes";
      try {
        const clients = await clientRequest<Client[]>();
        const lastClient = localStorage.getItem("marketing.active-brand.v1");
        const selected =
          clients.length === 1
            ? clients[0]
            : clients.find((client) => client.id === lastClient);
        if (selected) {
          destination = `/clientes?cliente=${encodeURIComponent(selected.id)}`;
        }
      } catch {
        // Login remains valid even if the client list is temporarily unavailable.
      }
      await router.replace(destination);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Não foi possível entrar. Tente novamente.", "error");
    }
  }

  return (
    <>
      <Head>
        <title>{`${signingUp ? "Criar conta" : "Entrar"} · Marketing`}</title>
        <meta
          name="description"
          content="Seu espaço para pensar, criar e fazer o marketing acontecer."
        />
      </Head>
      <main className={styles.page}>
        <section className={styles.brandPanel} aria-label="Marketing">
          <div className={styles.glow} aria-hidden="true" />
          <div className={styles.orbits} aria-hidden="true" />
          <div className={styles.brandHeader}>
            <Link href="/" className={styles.logo} aria-label="Marketing, início">
              <span className={styles.mark}>
                <ArrowUpRight size={26} strokeWidth={2.5} />
              </span>
              marketing<span className={styles.logoDot}>.</span>
            </Link>
          </div>
          <div className={styles.pitch}>
            <h1>
              Grandes ideias.
              <br />
              Uma operação
              <br />
              <span>mais simples.</span>
            </h1>
            <p className={styles.description}>
              Seu espaço para pensar, criar e fazer acontecer.
              <br className={styles.desktopBreak} /> O marketing flui melhor
              quando tudo se conecta.
            </p>
          </div>
          <div className={styles.features}>
            {features.map(({ icon: Icon, title, description }) => (
              <div className={styles.feature} key={title}>
                <span className={styles.featureIcon}>
                  <Icon size={19} strokeWidth={1.7} />
                </span>
                <div>
                  <h2>{title}</h2>
                  <p>{description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
        <section className={styles.formPanel} aria-label="Acesso à sua conta">
          <div className={styles.formWrap}>
            <div className={styles.switcher} aria-label="Escolha como acessar">
              <button
                type="button"
                aria-pressed={!signingUp}
                onClick={() => switchMode("login")}
              >
                Entrar
              </button>
              <button
                type="button"
                aria-pressed={signingUp}
                onClick={() => switchMode("register")}
              >
                Criar conta
              </button>
            </div>
            <div className={styles.heading}>
              <p className={styles.smallLabel}>SEU PRÓXIMO PASSO COMEÇA AQUI</p>
              <h2>{signingUp ? "Vamos começar?" : "Bom ter você de volta."}</h2>
              <p>
                {signingUp
                  ? "Crie seu espaço para fazer grandes ideias acontecerem."
                  : "Entre na sua conta e dê espaço às suas ideias."}
              </p>
            </div>
            <form className={styles.form} noValidate onSubmit={handleSubmit(submit)}>
              {signingUp && (
                <div className={styles.field}>
                  <label htmlFor="name">Seu nome</label>
                  <div className={styles.inputWrap}>
                    <UserRound size={17} aria-hidden="true" />
                    <input
                      id="name"
                      placeholder="Como podemos chamar você?"
                      autoComplete="name"
                      aria-invalid={!!errors.name}
                      aria-describedby={errors.name ? "name-error" : undefined}
                      {...register("name", {
                        required: signingUp && "Informe seu nome.",
                        validate: (value) =>
                          !signingUp || !!value?.trim() || "Informe seu nome.",
                      })}
                    />
                  </div>
                  {errors.name && (
                    <p id="name-error" className={styles.error}>
                      {errors.name.message}
                    </p>
                  )}
                </div>
              )}
              <div className={styles.field}>
                <label htmlFor="email">E-mail</label>
                <div className={styles.inputWrap}>
                  <Mail size={17} aria-hidden="true" />
                  <input
                    id="email"
                    type="email"
                    placeholder="voce@empresa.com"
                    autoComplete="email"
                    spellCheck={false}
                    aria-invalid={!!errors.email}
                    aria-describedby={errors.email ? "email-error" : undefined}
                    {...register("email", {
                      required: "Informe seu e-mail.",
                      setValueAs: (value: string) => value.trim(),
                      validate: (value) =>
                        value.includes("\\@")
                          ? "Remova a barra antes do @ no e-mail."
                          : /^[^\s@\\]+@[^\s@\\]+\.[^\s@\\]+$/.test(value) ||
                            "Informe um e-mail válido.",
                    })}
                  />
                </div>
                {errors.email && (
                  <p id="email-error" className={styles.error}>
                    {errors.email.message}
                  </p>
                )}
              </div>
              <div className={styles.field}>
                <label htmlFor="password">Senha</label>
                <div className={styles.inputWrap}>
                  <LockKeyhole size={17} aria-hidden="true" />
                  <input
                    id="password"
                    type={visible ? "text" : "password"}
                    placeholder={
                      signingUp ? "Crie sua senha" : "Digite sua senha"
                    }
                    autoComplete={
                      signingUp ? "new-password" : "current-password"
                    }
                    aria-invalid={!!errors.password}
                    aria-describedby={
                      errors.password ? "password-error" : undefined
                    }
                    {...register("password", {
                      required: "Informe sua senha.",
                      validate: (value) =>
                        !signingUp || value.length >= 12 || "Use pelo menos 12 caracteres.",
                    })}
                  />
                  <button
                    className={styles.eye}
                    type="button"
                    aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
                    aria-pressed={visible}
                    onClick={() => setVisible(!visible)}
                  >
                    {visible ? <Eye size={18} /> : <EyeOff size={18} />}
                  </button>
                </div>
                {errors.password && (
                  <p id="password-error" className={styles.error}>
                    {errors.password.message}
                  </p>
                )}
              </div>
              <button className={styles.submit} type="submit" disabled={isSubmitting} aria-busy={isSubmitting || undefined}>
                {isSubmitting && <LoadingSpinner size={18} />}
                {isSubmitting
                  ? signingUp ? "Criando sua conta..." : "Entrando na sua conta..."
                  : signingUp ? "Criar minha conta" : "Entrar na minha conta"}
                {!isSubmitting && <ArrowRight size={18} aria-hidden="true" />}
              </button>
            </form>
            <p className={styles.bottomPrompt}>
              {signingUp ? "Já faz parte?" : "Ainda não tem uma conta?"}{" "}
              <button
                type="button"
                onClick={() => switchMode(signingUp ? "login" : "register")}
              >
                {signingUp ? "Entrar" : "Comece por aqui"}
              </button>
            </p>
          </div>
        </section>
      </main>
    </>
  );
}
