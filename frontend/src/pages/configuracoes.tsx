import type { SessionUser } from "@/data/models/session-user";
import { requireUser } from "@/main/auth/require-user";
import { WorkspaceShell } from "@/presentation/layout/workspace-shell";

export const getServerSideProps = requireUser;

export default function SettingsPage({ user }: { user: SessionUser }) {
  return <WorkspaceShell section="settings" user={user} />;
}
