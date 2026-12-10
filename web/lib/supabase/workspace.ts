import { emptyState, type ProductState } from "@/lib/product";
import type { createClient } from "./server";

export type WorkspaceSnapshot = { state: ProductState; revision: number };

export async function readWorkspace(
  client: Awaited<ReturnType<typeof createClient>>,
  userId: string,
): Promise<WorkspaceSnapshot> {
  const { data, error } = await client
    .from("workspaces")
    .select("data,revision")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return { state: data?.data ?? emptyState, revision: data?.revision ?? 0 };
}
