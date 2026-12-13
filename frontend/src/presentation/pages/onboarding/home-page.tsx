import Head from "next/head";
import { ArrowRight, CheckCircle2, ClipboardList, Sparkles } from "lucide-react";

import styles from "./home-page.module.scss";

const steps = [
  "Registrar a primeira conversa",
  "Organizar contexto, público e oferta",
  "Validar lacunas antes de começar o plano",
];

export function HomePage() {
  return (
    <>
      <Head>
        <title>Marketing | Onboarding</title>
        <meta name="description" content="Base de onboarding para novos clientes de marketing." />
      </Head>
      <main className={styles.page}>
        <section className={styles.hero}>
          <div className={styles.brand}><Sparkles aria-hidden="true" size={18} /><span>Marketing</span></div>
          <p className={styles.eyebrow}>COMECE PELO CONTEXTO</p>
          <h1>Transforme a primeira call em um plano claro.</h1>
          <p className={styles.description}>Reúna as informações do cliente, identifique o que ainda falta e construa uma base segura para as decisões de marketing.</p>
          <button className={styles.primaryAction} type="button">Iniciar onboarding <ArrowRight aria-hidden="true" size={18} /></button>
        </section>
        <section aria-label="Como funciona" className={styles.workflow}>
          <div className={styles.workflowHeading}><ClipboardList aria-hidden="true" size={22} /><div><p>PRIMEIRO FLUXO</p><h2>Onboarding de cliente</h2></div></div>
          <ol>{steps.map((step, index) => <li key={step}><span>{String(index + 1).padStart(2, "0")}</span><p>{step}</p><CheckCircle2 aria-hidden="true" size={18} /></li>)}</ol>
        </section>
      </main>
    </>
  );
}
