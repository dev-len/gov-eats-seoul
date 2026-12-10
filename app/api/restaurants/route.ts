import { SEED_RESTAURANTS } from "@/lib/seed-data";
import { getSupabaseServerClient } from "@/lib/supabase";
import type { ExpenseRecord, Restaurant, ReviewRecord } from "@/lib/types";

export const dynamic = "force-dynamic";

const RECENT_EXPENSE_LIMIT = 5;

type RestaurantRow = Omit<Restaurant, "recent_expenses" | "reviews"> & { created_at?: string };

function buildStats(restaurants: Restaurant[]) {
  const agencies = new Set<string>();
  for (const r of restaurants) {
    if (r.top_agency_en) agencies.add(r.top_agency_en);
    for (const e of r.recent_expenses ?? []) agencies.add(e.agency_en);
  }
  return {
    totalReceipts: restaurants.reduce((sum, r) => sum + r.receipt_count, 0),
    totalSpentKrw: restaurants.reduce((sum, r) => sum + r.total_spent_krw, 0),
    totalCheckins: restaurants.reduce((sum, r) => sum + r.checkins_count, 0),
    agencyCount: agencies.size,
  };
}

function groupBy<T extends { restaurant_id: string }>(rows: T[]) {
  const map = new Map<string, T[]>();
  for (const row of rows) {
    const list = map.get(row.restaurant_id);
    if (list) list.push(row);
    else map.set(row.restaurant_id, [row]);
  }
  return map;
}

function toRestaurant({ created_at: _createdAt, ...row }: RestaurantRow, expenses: ExpenseRecord[], reviews: ReviewRecord[]): Restaurant {
  return {
    ...row,
    receipt_count: Number(row.receipt_count),
    total_spent_krw: Number(row.total_spent_krw),
    avg_spend_per_person_krw: Number(row.avg_spend_per_person_krw),
    checkins_count: Number(row.checkins_count),
    signature_menus: Array.isArray(row.signature_menus) ? row.signature_menus : [],
    recent_expenses: expenses
      .map((e) => ({ ...e, amount_krw: Number(e.amount_krw), headcount: Number(e.headcount) }))
      .sort((a, b) => b.spent_at.localeCompare(a.spent_at))
      .slice(0, RECENT_EXPENSE_LIMIT),
    reviews: [...reviews].sort((a, b) => b.created_at.localeCompare(a.created_at)),
  };
}

async function loadFromSupabase(): Promise<Restaurant[] | null> {
  const client = getSupabaseServerClient();
  if (!client) return null;

  const [restaurantsRes, expensesRes, reviewsRes] = await Promise.all([
    client.from("gov_eats_restaurants").select("*").order("receipt_count", { ascending: false }),
    client.from("gov_eats_expenses").select("*").order("spent_at", { ascending: false }),
    client.from("gov_eats_reviews").select("*").order("created_at", { ascending: false }).limit(1000),
  ]);

  const error = restaurantsRes.error ?? expensesRes.error ?? reviewsRes.error;
  if (error) {
    console.error("[api/restaurants] Supabase query failed, using seed data:", error.message);
    return null;
  }
  const rows = (restaurantsRes.data ?? []) as RestaurantRow[];
  if (rows.length === 0) return null;

  const expensesByRestaurant = groupBy((expensesRes.data ?? []) as ExpenseRecord[]);
  const reviewsByRestaurant = groupBy((reviewsRes.data ?? []) as ReviewRecord[]);
  return rows.map((row) => toRestaurant(row, expensesByRestaurant.get(row.id) ?? [], reviewsByRestaurant.get(row.id) ?? []));
}

export async function GET() {
  let restaurants: Restaurant[] | null = null;
  try {
    restaurants = await loadFromSupabase();
  } catch (err) {
    console.error("[api/restaurants] Unexpected Supabase error, using seed data:", err);
  }
  const source = restaurants ? "supabase" : "seed";
  const result = restaurants ?? SEED_RESTAURANTS;
  return Response.json({ restaurants: result, source, stats: buildStats(result) });
}
