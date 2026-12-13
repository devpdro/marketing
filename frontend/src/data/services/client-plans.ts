export type PlanStatus = "draft" | "active" | "closed";
export type PlanItemStatus = "planned" | "in_progress" | "awaiting_approval" | "done";

export type PlanItem = {
  id: string;
  title: string;
  purpose: string;
  channel: string;
  format: string;
  owner: string;
  due_date: string | null;
  status: PlanItemStatus;
  asset_url: string;
  feedback: string;
};

export type ClientPlan = {
  id: string;
  client_id: string;
  period_month: string;
  status: PlanStatus;
  objective: string;
  success_measure: string;
  priority_offer: string;
  audience: string;
  key_message: string;
  channels: string;
  context_snapshot: {
    client_version: number;
    offer: string;
    audience: string;
    objective: string;
    positioning: string;
    value_proposition: string;
    content_pillars: string;
  };
  items: PlanItem[];
  version: number;
};
