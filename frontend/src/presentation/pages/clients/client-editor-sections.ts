import { BadgeDollarSign, Building2, Megaphone, Target, UsersRound } from "lucide-react";

export const clientEditorSections = [
  { id: "detalhes", label: "Dados básicos", title: "Detalhes do cliente", icon: Building2 },
  { id: "oferta", label: "Oferta e público", title: "Oferta e público", icon: UsersRound },
  { id: "posicionamento", label: "Posicionamento", title: "Posicionamento", icon: Target },
  { id: "comunicacao", label: "Comunicação", title: "Comunicação", icon: Megaphone },
  { id: "vendas", label: "Vendas", title: "Vendas", icon: BadgeDollarSign },
] as const;

export type ClientEditorSectionId = typeof clientEditorSections[number]["id"];

export function scrollToClientSection(id: ClientEditorSectionId): void {
  const section = document.getElementById(`client-section-${id}`);
  if (!section) return;
  const offset = Number.parseFloat(window.getComputedStyle(section).scrollMarginTop) || 0;
  const scroller = section.closest<HTMLElement>("[data-client-scroll-container]");
  if (!scroller || window.matchMedia("(max-width: 700px)").matches) {
    window.scrollTo({ top: window.scrollY + section.getBoundingClientRect().top - offset, behavior: "smooth" });
    return;
  }
  scroller.scrollTo({
    top: scroller.scrollTop + section.getBoundingClientRect().top - scroller.getBoundingClientRect().top - offset,
    behavior: "smooth",
  });
}
