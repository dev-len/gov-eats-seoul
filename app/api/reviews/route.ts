import { getSupabaseServerClient } from "@/lib/supabase";
import type { ReviewRecord } from "@/lib/types";

export const dynamic = "force-dynamic";

type ReviewInput = Omit<ReviewRecord, "id" | "created_at">;

function validate(body: unknown): { value: ReviewInput } | { error: string } {
  if (!body || typeof body !== "object") return { error: "Request body must be a JSON object." };
  const b = body as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

  const restaurant_id = str(b.restaurant_id);
  const author_name = str(b.author_name).slice(0, 40) || "Anonymous traveler";
  const country_code = str(b.country_code).toUpperCase();
  const rating = Number(b.rating);
  const ordered_dish = str(b.ordered_dish).slice(0, 80);
  const comment = str(b.comment);

  if (!restaurant_id) return { error: "restaurant_id is required." };
  if (!/^[A-Z]{2,3}$/.test(country_code)) return { error: "country_code must be a 2-3 letter country code." };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { error: "rating must be an integer between 1 and 5." };
  if (!comment) return { error: "comment is required." };
  if (comment.length > 500) return { error: "comment must be 500 characters or fewer." };

  return { value: { restaurant_id, author_name, country_code, rating, ordered_dish, comment } };
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const result = validate(body);
  if ("error" in result) return Response.json({ error: result.error }, { status: 400 });

  const client = getSupabaseServerClient();
  if (client) {
    const { data, error } = await client.from("gov_eats_reviews").insert(result.value).select().single();
    if (!error && data) return Response.json({ review: data as ReviewRecord, persisted: true }, { status: 201 });
    console.error("[api/reviews] Supabase insert failed, returning local review:", error?.message);
  }

  const review: ReviewRecord = { id: crypto.randomUUID(), ...result.value, created_at: new Date().toISOString() };
  return Response.json({ review, persisted: false });
}
