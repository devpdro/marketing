import { WorkspaceShell } from "@/presentation/layout/workspace-shell";
import type { SessionUser } from "@/data/models/session-user";

export default function ClientsPage({ user }: { user: SessionUser }) {
  return <WorkspaceShell section="clients" user={user} />;
}
