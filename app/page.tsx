"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FilterBar, DEFAULT_FILTERS, type ViewMode } from "@/components/FilterBar";
import { HeaderHero, type HeroStats, type LiveStatus } from "@/components/HeaderHero";
import { LiveFeedTicker } from "@/components/LiveFeedTicker";
import { RestaurantCard } from "@/components/RestaurantCard";
import { RestaurantDetailModal } from "@/components/RestaurantDetailModal";
import { SavedDrawer } from "@/components/SavedDrawer";
import { SeoulDistrictMap } from "@/components/SeoulDistrictMap";
import { supabase } from "@/lib/supabase";
import type { ExpenseRecord, FilterState, Restaurant, ReviewRecord } from "@/lib/types";

const SAVED_KEY = "gov-eats-seoul:saved";

type RestaurantsResponse = {
  restaurants: Restaurant[];
  source: "supabase" | "seed";
  stats?: { totalReceipts: number; totalSpentKrw: number; totalCheckins: number; agencyCount: number };
};

function addReview(r: Restaurant, review: ReviewRecord): Restaurant {
  const reviews = r.reviews ?? [];
  if (reviews.some((x) => x.id === review.id)) return r;
  return { ...r, reviews: [review, ...reviews] };
}

function matchesFilters(r: Restaurant, f: FilterState): boolean {
  if (f.district !== "all" && r.district !== f.district) return false;
  if (f.agency !== "all" && r.top_agency_en !== f.agency && !r.recent_expenses?.some((e) => e.agency_en === f.agency)) {
    return false;
  }
  if (r.spicy_level > f.spicyMax) return false;
  if (f.soloOnly && !r.solo_friendly) return false;
  if (f.englishMenuOnly && !r.english_menu) return false;
  const q = f.search.trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    r.name_en,
    r.name_ko,
    r.district_label,
    r.category,
    r.tagline_en,
    r.top_agency_en,
    r.top_agency_ko,
    ...r.signature_menus.flatMap((m) => [m.english, m.korean, m.romanized]),
    ...(r.recent_expenses ?? []).flatMap((e) => [e.agency_en, e.department_en, e.purpose_en]),
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(q);
}

const SORTERS: Record<FilterState["sortBy"], (a: Restaurant, b: Restaurant) => number> = {
  receipts: (a, b) => b.receipt_count - a.receipt_count,
  spent: (a, b) => b.total_spent_krw - a.total_spent_krw,
  checkins: (a, b) => b.checkins_count - a.checkins_count,
  budget: (a, b) => a.avg_spend_per_person_krw - b.avg_spend_per_person_krw,
};

export default function HomePage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [source, setSource] = useState<RestaurantsResponse["source"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [view, setView] = useState<ViewMode>("split");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [savedOpen, setSavedOpen] = useState(false);
  const [picking, setPicking] = useState(false);
  const [liveStatus, setLiveStatus] = useState<LiveStatus>(supabase ? "connecting" : "offline");
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [savedHydrated, setSavedHydrated] = useState(false);
  const restaurantsRef = useRef<Restaurant[]>([]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3800);
  }, []);

  const loadRestaurants = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/restaurants", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as RestaurantsResponse;
      setRestaurants(data.restaurants ?? []);
      setSource(data.source ?? "seed");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load restaurants");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRestaurants();
  }, [loadRestaurants]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_KEY);
      if (raw) setSavedIds(JSON.parse(raw) as string[]);
    } catch {}
    setSavedHydrated(true);
  }, []);

  useEffect(() => {
    if (savedHydrated) localStorage.setItem(SAVED_KEY, JSON.stringify(savedIds));
  }, [savedIds, savedHydrated]);

  useEffect(() => {
    restaurantsRef.current = restaurants;
  }, [restaurants]);

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    const channel = client
      .channel("gov-eats-live")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "gov_eats_reviews" }, (payload) => {
        const review = payload.new as ReviewRecord;
        if (!review?.restaurant_id) return;
        const name = restaurantsRef.current.find((r) => r.id === review.restaurant_id)?.name_en ?? "";
        setRestaurants((prev) => prev.map((r) => (r.id === review.restaurant_id ? addReview(r, review) : r)));
        showToast(`New review${review.country_code ? ` from ${review.country_code}` : ""}${name ? ` at ${name}` : ""} ⭐ ${review.rating}`);
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "gov_eats_restaurants" }, (payload) => {
        const row = payload.new as Partial<Restaurant> & { id?: string };
        if (!row?.id) return;
        setRestaurants((prev) =>
          prev.map((r) =>
            r.id === row.id
              ? {
                  ...r,
                  ...row,
                  receipt_count: Number(row.receipt_count ?? r.receipt_count),
                  total_spent_krw: Number(row.total_spent_krw ?? r.total_spent_krw),
                  avg_spend_per_person_krw: Number(row.avg_spend_per_person_krw ?? r.avg_spend_per_person_krw),
                  checkins_count: Number(row.checkins_count ?? r.checkins_count),
                  signature_menus: row.signature_menus ?? r.signature_menus,
                  recent_expenses: r.recent_expenses,
                  reviews: r.reviews,
                }
              : r,
          ),
        );
      })
      .subscribe((status) => {
        setLiveStatus(status === "SUBSCRIBED" ? "live" : status === "CLOSED" || status === "CHANNEL_ERROR" ? "offline" : "connecting");
      });
    return () => {
      void client.removeChannel(channel);
    };
  }, [showToast]);

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  const filtered = useMemo(
    () => restaurants.filter((r) => matchesFilters(r, filters)).sort(SORTERS[filters.sortBy]),
    [restaurants, filters],
  );

  const agencies = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of restaurants) counts.set(r.top_agency_en, (counts.get(r.top_agency_en) ?? 0) + r.receipt_count);
    for (const r of restaurants) for (const e of r.recent_expenses ?? []) if (!counts.has(e.agency_en)) counts.set(e.agency_en, 0);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => name);
  }, [restaurants]);

  const stats: HeroStats = useMemo(
    () => ({
      totalReceipts: restaurants.reduce((s, r) => s + r.receipt_count, 0),
      totalSpentKrw: restaurants.reduce((s, r) => s + r.total_spent_krw, 0),
      totalCheckins: restaurants.reduce((s, r) => s + r.checkins_count, 0),
      agencyCount: agencies.length,
      restaurantCount: restaurants.length,
    }),
    [restaurants, agencies],
  );

  const tickerExpenses = useMemo(
    () =>
      restaurants
        .flatMap((r) => (r.recent_expenses ?? []).map((e): ExpenseRecord & { restaurant_name_en: string } => ({ ...e, restaurant_name_en: r.name_en })))
        .sort((a, b) => b.spent_at.localeCompare(a.spent_at))
        .slice(0, 30),
    [restaurants],
  );

  const selected = useMemo(() => restaurants.find((r) => r.id === selectedId) ?? null, [restaurants, selectedId]);
  const savedRestaurants = useMemo(
    () => savedIds.map((id) => restaurants.find((r) => r.id === id)).filter((r): r is Restaurant => Boolean(r)),
    [savedIds, restaurants],
  );
  const savedSet = useMemo(() => new Set(savedIds), [savedIds]);

  const toggleSave = useCallback((id: string) => {
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const openRestaurant = useCallback((r: Restaurant) => setSelectedId(r.id), []);

  const pickRandom = useCallback(() => {
    const pool = filtered.length ? filtered : restaurants;
    if (!pool.length) return;
    setPicking(true);
    setTimeout(() => {
      const pick = pool[Math.floor(Math.random() * pool.length)];
      setPicking(false);
      setSelectedId(pick.id);
    }, 700);
  }, [filtered, restaurants]);

  const handleCheckin = useCallback(async (id: string) => {
    setRestaurants((prev) => prev.map((r) => (r.id === id ? { ...r, checkins_count: r.checkins_count + 1 } : r)));
    try {
      const res = await fetch("/api/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ restaurant_id: id }),
      });
      const data = (await res.json()) as { ok?: boolean; checkins_count?: number; persisted?: boolean };
      if (data.persisted && typeof data.checkins_count === "number") {
        const count = data.checkins_count;
        setRestaurants((prev) => prev.map((r) => (r.id === id ? { ...r, checkins_count: count } : r)));
      }
    } catch {}
  }, []);

  const handleReviewAdded = useCallback((restaurantId: string, review: ReviewRecord) => {
    setRestaurants((prev) => prev.map((r) => (r.id === restaurantId ? addReview(r, review) : r)));
  }, []);

  const setDistrict = useCallback((district: FilterState["district"]) => setFilters((f) => ({ ...f, district })), []);

  const map = (
    <SeoulDistrictMap
      restaurants={filtered}
      selectedDistrict={filters.district}
      onSelectDistrict={setDistrict}
      onSelectRestaurant={openRestaurant}
      highlightedId={hoveredId}
      onHover={setHoveredId}
    />
  );

  const cards = (cols: string) => (
    <div className={`grid gap-5 ${cols}`}>
      {filtered.map((r, i) => (
        <div key={r.id} className="animate-fade-up" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
          <RestaurantCard
            restaurant={r}
            isSaved={savedSet.has(r.id)}
            onToggleSave={toggleSave}
            onOpen={openRestaurant}
            highlighted={hoveredId === r.id}
            onHover={setHoveredId}
          />
        </div>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen">
      <HeaderHero
        stats={stats}
        liveStatus={liveStatus}
        source={source}
        savedCount={savedIds.length}
        picking={picking}
        pickDisabled={loading || restaurants.length === 0}
        onPickRandom={pickRandom}
        onOpenSaved={() => setSavedOpen(true)}
      />

      {tickerExpenses.length > 0 && (
        <LiveFeedTicker expenses={tickerExpenses} onSelectRestaurantId={(id) => setSelectedId(id)} />
      )}

      <FilterBar
        filters={filters}
        onChange={setFilters}
        agencies={agencies}
        view={view}
        onViewChange={setView}
        resultCount={filtered.length}
        totalCount={restaurants.length}
      />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {loading ? (
          <LoadingState />
        ) : error ? (
          <div className="mx-auto max-w-md rounded-2xl border border-stamp/30 bg-white p-6 text-center">
            <p className="font-serif text-lg font-semibold text-navy">The ledger couldn&apos;t be opened.</p>
            <p className="mt-1 font-mono text-xs text-muted">{error}</p>
            <button
              type="button"
              onClick={() => void loadRestaurants()}
              className="mt-4 rounded-xl bg-stamp px-4 py-2 text-sm font-semibold text-white hover:bg-stamp-dark"
            >
              Try again
            </button>
          </div>
        ) : (
          <>
            <SectionTitle count={filtered.length} />
            {view === "map" && <div className="mx-auto max-w-5xl">{map}</div>}
            {view === "grid" && cards("sm:grid-cols-2 lg:grid-cols-3")}
            {view === "split" && (
              <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start">
                <div className="lg:sticky lg:top-[10.5rem]">{map}</div>
                {cards("sm:grid-cols-2 lg:grid-cols-1")}
              </div>
            )}
            {filtered.length === 0 && view !== "map" && (
              <div className="rounded-2xl border border-dashed border-line bg-white/60 p-10 text-center">
                <p className="font-serif text-lg font-semibold text-navy">No official receipts match these filters.</p>
                <button
                  type="button"
                  onClick={() => setFilters({ ...DEFAULT_FILTERS, sortBy: filters.sortBy })}
                  className="mt-3 text-sm font-semibold text-stamp hover:underline"
                >
                  Reset filters
                </button>
              </div>
            )}
          </>
        )}
      </main>

      <footer className="border-t border-line py-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            Data: public disclosures of government corporate-card expenses (업무추진비). USD shown at ~₩1,400/$.
          </p>
          <p className="font-mono uppercase tracking-wider">Built with Next.js + Supabase · Seoul 2026</p>
        </div>
      </footer>

      {selected && (
        <RestaurantDetailModal
          restaurant={selected}
          isSaved={savedSet.has(selected.id)}
          onToggleSave={toggleSave}
          onClose={() => setSelectedId(null)}
          onCheckin={handleCheckin}
          onReviewAdded={handleReviewAdded}
        />
      )}

      <SavedDrawer
        open={savedOpen}
        onClose={() => setSavedOpen(false)}
        savedRestaurants={savedRestaurants}
        onSelectRestaurant={(r) => {
          setSavedOpen(false);
          setSelectedId(r.id);
        }}
        onRemoveSaved={(id) => setSavedIds((prev) => prev.filter((x) => x !== id))}
      />

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 animate-fade-up rounded-full border border-line bg-navy px-4 py-2 text-sm font-medium text-white shadow-lg">
          <span className="mr-2 inline-block h-2 w-2 rounded-full bg-emerald-400" />
          {toast}
        </div>
      )}
    </div>
  );
}

function SectionTitle({ count }: { count: number }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-stamp">Verified by public receipts</p>
        <h2 className="font-serif text-2xl font-semibold text-navy sm:text-3xl">Where the officials actually eat</h2>
      </div>
      <p className="hidden font-mono text-xs text-muted sm:block">{count} restaurants</p>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="aspect-[7/5] animate-pulse rounded-2xl border border-line bg-white" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-80 animate-pulse rounded-2xl border border-line bg-white" />
        ))}
      </div>
    </div>
  );
}
