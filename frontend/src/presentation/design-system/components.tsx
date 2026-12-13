import {
  forwardRef,
  useId,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { Loader } from "lucide-react";
import s from "./components.module.scss";

export function LoadingSpinner({ size = 16 }: { size?: number }) {
  return <Loader className={s.spinner} size={size} strokeWidth={2.4} aria-hidden="true" />;
}

export function Button({
  variant = "primary",
  loading = false,
  disabled,
  className = "",
  children,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
  loading?: boolean;
}) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`${s.button} ${s[variant]} ${className}`}
    >
      {loading && <LoadingSpinner />}
      {children}
    </button>
  );
}
export function Field({
  label,
  hint,
  error,
  id,
  className = "",
  showRequiredIndicator = true,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
  error?: string;
  showRequiredIndicator?: boolean;
}) {
  const generated = useId();
  const fieldId = id ?? generated;
  const descriptionId = fieldId + "-description";
  return (
    <div className={s.field}>
      <label htmlFor={fieldId}>
        {label}
        {props.required && showRequiredIndicator && <span> · obrigatório</span>}
      </label>
      <input
        {...props}
        id={fieldId}
        aria-invalid={Boolean(error)}
        aria-describedby={
          [props["aria-describedby"], hint || error ? descriptionId : undefined]
            .filter(Boolean)
            .join(" ") || undefined
        }
        className={`${s.input} ${className}`}
      />
      {(hint || error) && (
        <p
          id={descriptionId}
          className={error ? s.error : s.hint}
          role={error ? "alert" : undefined}
        >
          {error || hint}
        </p>
      )}
    </div>
  );
}
export function Card({
  className = "",
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={`${s.card} ${className}`} />;
}
export const GlassSurface = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement> & { variant?: "default" | "dialog" }>(
  function GlassSurface({ className = "", variant = "default", ...props }, ref) {
    return <div {...props} ref={ref} className={`${s.glassSurface} ${variant === "dialog" ? s.glassDialog : ""} ${className}`} />;
  },
);
export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "success" | "warning" | "error";
}) {
  return <span className={`${s.badge} ${s[tone]}`}>{children}</span>;
}
