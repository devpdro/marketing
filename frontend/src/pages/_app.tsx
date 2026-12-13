import "@/styles/globals.css";
import type { AppProps } from "next/app";
import localFont from "next/font/local";
import { ToastProvider } from "@/presentation/design-system/toast";

const satoshi = localFont({
  src: "../presentation/assets/fonts/Satoshi-Variable.woff2",
  weight: "300 900",
  style: "normal",
  display: "swap",
});

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <style jsx global>{`
        :root {
          --font-satoshi: ${satoshi.style.fontFamily};
        }
      `}</style>
      <div className={satoshi.className}>
        <ToastProvider>
          <Component {...pageProps} />
        </ToastProvider>
      </div>
    </>
  );
}
