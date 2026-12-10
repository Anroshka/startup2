import { redirect } from "next/navigation";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { readWorkspace, type WorkspaceSnapshot } from "@/lib/supabase/workspace";
import Workspace from "./workspace";
export const dynamic = "force-dynamic";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ demo?: string; view?: string }>;
}) {
  const [client, params] = await Promise.all([createClient(), searchParams]);
  const user = await getCurrentUser(client);
  if (!user && params.demo !== "1") redirect("/login?next=%2Fapp");
  let initialSnapshot: WorkspaceSnapshot | undefined;
  if (user && params.demo !== "1") {
    try {
      initialSnapshot = await readWorkspace(client, user.id);
    } catch {
      // The client retries the workspace request when the first read fails.
    }
  }
  return (
    <Workspace
      signedIn={!!user}
      initialSnapshot={initialSnapshot}
      initialDemo={params.demo === "1"}
      initialView={params.view}
    />
  );
}
