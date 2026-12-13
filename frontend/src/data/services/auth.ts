export function csrfToken(): string {
  const cookie = document.cookie
    .split("; ")
    .find((part) => part.startsWith("XSRF-TOKEN="));
  return cookie ? decodeURIComponent(cookie.split("=").slice(1).join("=")) : "";
}

export async function authRequest(
  action: "login" | "register" | "logout",
  body?: unknown,
): Promise<void> {
  await fetch("/api/auth/csrf", { credentials: "same-origin", cache: "no-store" });
  const response = await fetch(`/api/auth/${action}`, {
    method: "POST",
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "X-XSRF-TOKEN": csrfToken(),
    },
    body: JSON.stringify(body ?? {}),
  });
  if (response.ok) return;

  const data = await response.json().catch(() => ({}));
  const details = data.errors
    ? Object.values(data.errors).flat().join(" ")
    : "";
  throw new Error(details || data.message || "Não foi possível concluir. Tente novamente.");
}

export async function saveThemePreference(theme: "dark" | "light"): Promise<void> {
  await fetch("/api/auth/csrf", { credentials: "same-origin", cache: "no-store" });
  const response = await fetch("/api/auth/theme", {
    method: "PATCH",
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "X-XSRF-TOKEN": csrfToken(),
    },
    body: JSON.stringify({ theme }),
  });
  if (response.ok) return;

  const data = await response.json().catch(() => ({}));
  throw new Error(data.message || "Não foi possível salvar o tema. Tente novamente.");
}
