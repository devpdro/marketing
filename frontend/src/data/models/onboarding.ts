export type OnboardingStatus = "draft" | "in_progress" | "ready_for_review";
export interface Onboarding { id: string; clientName: string; status: OnboardingStatus; }
