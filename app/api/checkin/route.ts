import { SEED_RESTAURANTS } from "@/lib/seed-data";
import { getSupabaseServerClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { restaurant_id?: unknown } | null;
  const restaurantId = typeof body?.restaurant_id === "string" ? body.restaurant_id.trim() : "";
  if (!restaurantId) return Response.json({ ok: false, error: "restaurant_id is required." }, { status: 400 });

  const client = getSupabaseServerClient();
  if (client) {
    const { data, error } = await client.rpc("gov_eats_increment_checkin", { p_restaurant_id: restaurantId });
    if (!error && typeof data === "number") return Response.json({ ok: true, checkins_count: data, persisted: true });
    console.error("[api/checkin] Supabase RPC failed, returning optimistic count:", error?.message ?? "restaurant not found");
  }

  const seed = SEED_RESTAURANTS.find((r) => r.id === restaurantId);
  return Response.json({ ok: true, checkins_count: (seed?.checkins_count ?? 0) + 1, persisted: false });
}
