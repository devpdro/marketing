import { csrfToken } from "./auth";

export const reviewFields = {
  business: "O que a empresa faz",
  offer: "Oferta prioritária",
  audience: "Público prioritário",
  objective: "Objetivo deste primeiro ciclo",
  next_action: "Próxima ação",
  tone: "Tom de voz",
  restrictions: "Restrições e cuidados",
  pending: "O que ainda precisa ser confirmado",
};
export type Review = Record<keyof typeof reviewFields, string>;
export const emptyReview: Review = {
  business: "",
  offer: "",
  audience: "",
  objective: "",
  next_action: "",
  tone: "",
  restrictions: "",
  pending: "",
};
export type ClientProfile = {
  niche: string;
  subniche: string;
  instagram: string;
  positioning: string;
  differentiator: string;
  audience: string;
  audience_needs: string;
  voice: string[];
  language_example: string;
  products: string;
  offer_primary: string;
  value_proposition: string;
  sales_arguments: string;
  objections: string;
  content_pillars: string;
  brand_color: string;
};
export const emptyClientProfile: ClientProfile = {
  niche: "",
  subniche: "",
  instagram: "",
  positioning: "",
  differentiator: "",
  audience: "",
  audience_needs: "",
  voice: [],
  language_example: "",
  products: "",
  offer_primary: "",
  value_proposition: "",
  sales_arguments: "",
  objections: "",
  content_pillars: "",
  brand_color: "",
};
export type Client = {
  id: string;
  name: string;
  website: string;
  notes: string;
  status: "draft" | "review" | "confirmed";
  version: number;
  review: Review | null;
  profile: ClientProfile | null;
  logo_path: string | null;
};
export async function clientRequest<T>(
  path = "",
  method = "GET",
  body?: unknown,
): Promise<T> {
  if (method !== "GET") {
    await fetch("/api/auth/csrf", { credentials: "same-origin", cache: "no-store" });
  }
  const response = await fetch("/api/clients" + path, {
    method,
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(method === "GET" ? {} : { "X-XSRF-TOKEN": csrfToken() }),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (response.status === 401) {
    window.location.replace("/login");
    throw new Error("Sua sessão terminou. Entre novamente.");
  }
  const data = await response.json();
  if (!response.ok) {
    const details = data.errors
      ? Object.values(data.errors).flat().join(" ")
      : "";
    throw new Error(
      details || data.message || "Não foi possível salvar. Tente novamente.",
    );
  }
  return data;
}

export async function uploadClientLogo(id: string, logo: File): Promise<Client> {
  await fetch("/api/auth/csrf", { credentials: "same-origin", cache: "no-store" });
  const body = new FormData();
  body.append("logo", logo);
  const response = await fetch(`/api/clients/${id}/logo`, {
    method: "POST",
    credentials: "same-origin",
    headers: { Accept: "application/json", "X-XSRF-TOKEN": csrfToken() },
    body,
  });
  if (response.status === 401) {
    window.location.replace("/login");
    throw new Error("Sua sessão terminou. Entre novamente.");
  }
  const data = await response.json();
  if (!response.ok) {
    const details = data.errors ? Object.values(data.errors).flat().join(" ") : "";
    throw new Error(details || data.message || "Não foi possível enviar a logo.");
  }
  return data as Client;
}
