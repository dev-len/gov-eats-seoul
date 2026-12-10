"use client";

import { useEffect, useState } from "react";
import {
  Bookmark,
  BookmarkCheck,
  Check,
  CreditCard,
  ExternalLink,
  Flame,
  Languages,
  Loader2,
  MapPin,
  MessageSquare,
  Receipt,
  Star,
  User,
  UtensilsCrossed,
  CalendarClock,
  Lightbulb,
  X,
} from "lucide-react";
import type { Restaurant, ReviewRecord } from "@/lib/types";
import { OrderCardModal } from "@/components/OrderCardModal";
import { ReviewForm } from "@/components/ReviewForm";

const KRW_PER_USD = 1400;
const krw = (n: number) => `₩${Math.round(n).toLocaleString("en-US")}`;
const usd = (n: number) => `$${Math.round(n / KRW_PER_USD).toLocaleString("en-US")}`;

const flagOf = (code: string) =>
  /^[A-Za-z]{2}$/.test(code)
    ? String.fromCodePoint(...code.toUpperCase().split("").map((c) => 0x1f1e6 + c.charCodeAt(0) - 65))
    : "🌐";

const SPICY_LABEL = ["Mild", "Gentle", "Spicy", "Fiery"] as const;

type Tab = "receipts" | "guide" | "reviews";

function Chilies({ level }: { level: number }) {
  if (level === 0) return <span className="text-xs text-neutral-400">Not spicy</span>;
  return (
    <span className="inline-flex text-[#C83E2B]" aria-label={`Spicy level ${level} of 3`}>
      {Array.from({ length: level }).map((_, i) => (
        <Flame key={i} className="h-3.5 w-3.5" />
      ))}
    </span>
  );
}

export function RestaurantDetailModal({
  restaurant,
  isSaved,
  onToggleSave,
  onClose,
  onCheckin,
  onReviewAdded,
}: {
  restaurant: Restaurant;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onClose: () => void;
  onCheckin: (id: string) => Promise<void>;
  onReviewAdded: (restaurantId: string, review: ReviewRecord) => void;
}) {
  const [tab, setTab] = useState<Tab>("receipts");
  const [orderOpen, setOrderOpen] = useState(false);
  const [checkin, setCheckin] = useState<"idle" | "loading" | "done">("idle");

  useEffect(() => {
    setTab("receipts");
    setCheckin("idle");
    setOrderOpen(false);
  }, [restaurant.id]);

  useEffect(() => {
    if (orderOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, orderOpen]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const handleCheckin = async () => {
    if (checkin !== "idle") return;
    setCheckin("loading");
    try {
      await onCheckin(restaurant.id);
      setCheckin("done");
    } catch {
      setCheckin("idle");
    }
  };

  const expenses = [...(restaurant.recent_expenses ?? [])].sort((a, b) => b.spent_at.localeCompare(a.spent_at));
  const reviews = [...(restaurant.reviews ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const avgRating = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  const trapLow = restaurant.tourist_trap_score <= 3;

  const tabs: { id: Tab; label: string; icon: typeof Receipt; count?: number }[] = [
    { id: "receipts", label: "Official Receipts", icon: Receipt, count: expenses.length },
    { id: "guide", label: "Menu & Survival Guide", icon: UtensilsCrossed },
    { id: "reviews", label: "Diner Reviews", icon: MessageSquare, count: reviews.length },
  ];

  const checklist = [
    { ok: restaurant.solo_friendly, label: "Solo-friendly", icon: User },
    { ok: restaurant.english_menu, label: "English menu", icon: Languages },
    { ok: restaurant.card_accepted, label: "Cards accepted", icon: CreditCard },
    { ok: !restaurant.reservation_needed, label: restaurant.reservation_needed ? "Reservation needed" : "Walk-in OK", icon: CalendarClock },
  ];

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-end justify-center bg-[#14213D]/60 backdrop-blur-sm sm:items-center sm:p-4"
        onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-modal-title"
      >
        <div className="relative flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl bg-[#FAF7F2] shadow-2xl sm:rounded-3xl">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 top-3 z-20 rounded-full bg-white/90 p-2 text-[#14213D] shadow transition hover:bg-white"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="overflow-y-auto">
            {/* Official stamp header */}
            <header className="relative overflow-hidden border-b-2 border-dashed border-[#E6DFD3] bg-white px-5 pb-5 pt-6 sm:px-7">
              <div
                className="pointer-events-none absolute -right-4 top-8 hidden rotate-[-14deg] select-none rounded-lg border-4 border-[#C83E2B]/70 px-3 py-1 text-center font-mono text-[11px] font-black uppercase leading-tight tracking-widest text-[#C83E2B]/70 sm:right-14 sm:block"
                aria-hidden
              >
                Verified
                <br />
                공무 집행
              </div>
              <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#14213D] px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-white">
                <MapPin className="h-3 w-3" /> {restaurant.district_label} · {restaurant.category}
              </p>
              <h2 id="detail-modal-title" className="pr-10 text-2xl font-bold leading-tight text-[#14213D] sm:text-3xl">
                {restaurant.name_en}
              </h2>
              <p lang="ko" className="text-lg text-neutral-500">
                {restaurant.name_ko}
              </p>
              <p className="mt-2 text-sm text-neutral-700">{restaurant.tagline_en}</p>

              <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="col-span-2 rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-3 sm:col-span-1">
                  <dt className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">Top Agency</dt>
                  <dd className="mt-0.5 text-sm font-semibold leading-tight text-[#14213D]">{restaurant.top_agency_en}</dd>
                  <dd lang="ko" className="text-[11px] text-neutral-500">{restaurant.top_agency_ko}</dd>
                </div>
                <div className="rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-3">
                  <dt className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">Total Receipts</dt>
                  <dd className="mt-0.5 font-mono text-xl font-bold text-[#C83E2B]">{restaurant.receipt_count}</dd>
                </div>
                <div className="rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-3">
                  <dt className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">Total Spend</dt>
                  <dd className="mt-0.5 font-mono text-base font-bold text-[#14213D]">{krw(restaurant.total_spent_krw)}</dd>
                  <dd className="font-mono text-[11px] text-neutral-500">≈ {usd(restaurant.total_spent_krw)}</dd>
                </div>
                <div className="col-span-2 rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-3 sm:col-span-1">
                  <dt className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">Avg / Person</dt>
                  <dd className="mt-0.5 font-mono text-base font-bold text-[#14213D]">
                    {krw(restaurant.avg_spend_per_person_krw)}
                  </dd>
                  <dd className="font-mono text-[11px] text-neutral-500">≈ {usd(restaurant.avg_spend_per_person_krw)}</dd>
                </div>
              </dl>
            </header>

            {/* Action bar */}
            <div className="space-y-2 border-b border-[#E6DFD3] bg-white px-5 py-4 sm:px-7">
              <button
                type="button"
                onClick={() => setOrderOpen(true)}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#C83E2B] py-4 text-base font-bold text-white shadow-lg shadow-[#C83E2B]/25 transition hover:bg-[#a83222] active:scale-[0.99] sm:text-lg"
              >
                🗣️ Show to Server (Korean Order Card)
              </button>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <button
                  type="button"
                  onClick={handleCheckin}
                  disabled={checkin !== "idle"}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                    checkin === "done"
                      ? "scale-[1.03] border-emerald-600 bg-emerald-600 text-white"
                      : "border-[#14213D] bg-[#14213D] text-white hover:bg-[#0d172c]"
                  }`}
                >
                  {checkin === "loading" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : checkin === "done" ? (
                    <Check className="h-4 w-4 animate-bounce" />
                  ) : (
                    <span aria-hidden>✅</span>
                  )}
                  {checkin === "done" ? "Checked in!" : "I Ate Here! (+1)"}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleSave(restaurant.id)}
                  aria-pressed={isSaved}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                    isSaved
                      ? "border-[#C83E2B] bg-[#FDEDEA] text-[#C83E2B]"
                      : "border-[#E6DFD3] bg-white text-[#14213D] hover:border-[#14213D]"
                  }`}
                >
                  {isSaved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                  {isSaved ? "Saved" : "🔖 Save to Map"}
                </button>
                <a
                  href={restaurant.naver_map_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-white px-3 py-2.5 text-sm font-semibold text-[#03A94D] transition hover:border-[#03A94D]"
                >
                  Naver Map <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <a
                  href={restaurant.google_map_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-white px-3 py-2.5 text-sm font-semibold text-[#1A73E8] transition hover:border-[#1A73E8]"
                >
                  Google Maps <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              <p className="text-center font-mono text-[11px] text-neutral-500">
                {restaurant.checkins_count.toLocaleString("en-US")} international diners checked in
              </p>
            </div>

            {/* Tabs */}
            <div className="sticky top-0 z-10 flex gap-1 overflow-x-auto border-b border-[#E6DFD3] bg-[#FAF7F2] px-3 pt-2 sm:px-5" role="tablist">
              {tabs.map(({ id, label, icon: Icon, count }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  onClick={() => setTab(id)}
                  className={`flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm font-semibold transition ${
                    tab === id ? "border-[#C83E2B] text-[#14213D]" : "border-transparent text-neutral-500 hover:text-[#14213D]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                  {count !== undefined && (
                    <span className="rounded-full bg-[#E6DFD3] px-1.5 font-mono text-[10px] text-[#14213D]">{count}</span>
                  )}
                </button>
              ))}
            </div>

            <div className="px-5 py-5 sm:px-7">
              {tab === "receipts" && (
                <section>
                  <div className="rounded-xl border border-[#E6DFD3] bg-white shadow-sm">
                    <div className="flex items-center justify-between border-b-2 border-dashed border-[#E6DFD3] px-4 py-3">
                      <div>
                        <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#14213D]">
                          업무추진비 집행내역
                        </p>
                        <p className="text-[11px] text-neutral-500">Public Expense Disclosure · Corporate Card Ledger</p>
                      </div>
                      <Receipt className="h-5 w-5 text-[#C83E2B]" />
                    </div>
                    {expenses.length === 0 ? (
                      <p className="px-4 py-6 text-center text-sm text-neutral-500">No itemized receipts loaded yet.</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[560px] text-left text-sm">
                          <thead>
                            <tr className="border-b border-[#E6DFD3] font-mono text-[10px] uppercase tracking-widest text-neutral-500">
                              <th className="px-4 py-2 font-semibold">Date</th>
                              <th className="px-4 py-2 font-semibold">Government Agency &amp; Dept</th>
                              <th className="px-4 py-2 font-semibold">Purpose (Translated)</th>
                              <th className="px-4 py-2 text-right font-semibold">Diners</th>
                              <th className="px-4 py-2 text-right font-semibold">Amount</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-dashed divide-[#E6DFD3]">
                            {expenses.map((e) => (
                              <tr key={e.id} className="align-top">
                                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-neutral-600">{e.spent_at}</td>
                                <td className="px-4 py-3">
                                  <p className="font-semibold text-[#14213D]">{e.agency_en}</p>
                                  <p className="text-xs text-neutral-500">{e.department_en}</p>
                                  <p lang="ko" className="text-[11px] text-neutral-400">{e.agency_ko}</p>
                                </td>
                                <td className="px-4 py-3">
                                  <p className="text-neutral-800">{e.purpose_en}</p>
                                  <p lang="ko" className="text-[11px] text-neutral-400">{e.purpose_ko}</p>
                                </td>
                                <td className="px-4 py-3 text-right font-mono">{e.headcount}</td>
                                <td className="whitespace-nowrap px-4 py-3 text-right font-mono">
                                  <p className="font-bold text-[#14213D]">{krw(e.amount_krw)}</p>
                                  <p className="text-[11px] text-neutral-500">≈ {usd(e.amount_krw)}</p>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                          <tfoot>
                            <tr className="border-t-2 border-dashed border-[#E6DFD3] font-mono text-xs">
                              <td colSpan={3} className="px-4 py-3 uppercase tracking-widest text-neutral-500">
                                Shown subtotal · {restaurant.receipt_count} receipts on record
                              </td>
                              <td className="px-4 py-3 text-right">{expenses.reduce((s, e) => s + e.headcount, 0)}</td>
                              <td className="px-4 py-3 text-right font-bold text-[#C83E2B]">
                                {krw(expenses.reduce((s, e) => s + e.amount_krw, 0))}
                              </td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    )}
                  </div>
                  {restaurant.story_en && (
                    <p className="mt-4 rounded-xl border-l-4 border-[#14213D] bg-white p-4 text-sm leading-relaxed text-neutral-700">
                      {restaurant.story_en}
                    </p>
                  )}
                  <p className="mt-3 flex items-start gap-1.5 text-xs text-neutral-500">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>
                      {restaurant.address_en} · <span lang="ko">{restaurant.address_ko}</span>
                    </span>
                  </p>
                </section>
              )}

              {tab === "guide" && (
                <section className="space-y-5">
                  <ul className="divide-y divide-[#E6DFD3] rounded-xl border border-[#E6DFD3] bg-white">
                    {restaurant.signature_menus.map((m) => (
                      <li key={m.korean} className="flex items-start justify-between gap-3 p-4">
                        <div className="min-w-0">
                          <p className="flex flex-wrap items-center gap-2 font-semibold text-[#14213D]">
                            {m.english}
                            {m.isSignature && (
                              <span className="rounded bg-[#C83E2B] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-widest text-white">
                                Signature
                              </span>
                            )}
                          </p>
                          <p className="text-sm">
                            <span lang="ko" className="font-medium text-neutral-800">{m.korean}</span>
                            <span className="text-neutral-400"> · </span>
                            <span className="italic text-neutral-500">&ldquo;{m.romanized}&rdquo;</span>
                          </p>
                          <p className="mt-1 flex items-center gap-1.5 text-xs text-neutral-500">
                            <Chilies level={m.spicyLevel} /> {m.spicyLevel > 0 && SPICY_LABEL[m.spicyLevel]}
                          </p>
                        </div>
                        <div className="shrink-0 text-right font-mono">
                          <p className="font-bold text-[#14213D]">{krw(m.priceKrw)}</p>
                          <p className="text-[11px] text-neutral-500">≈ {usd(m.priceKrw)}</p>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <div className="flex gap-3 rounded-xl bg-[#14213D] p-4 text-white">
                    <Lightbulb className="h-5 w-5 shrink-0 text-[#F7D9A8]" />
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[#F7D9A8]">Local Pro Tip</p>
                      <p className="mt-1 text-sm leading-relaxed">{restaurant.pro_tip_en}</p>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-[#E6DFD3] bg-white p-4">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">Tourist Trap Score</p>
                      <p className="mt-1 font-mono text-2xl font-bold text-[#14213D]">
                        {restaurant.tourist_trap_score}
                        <span className="text-sm text-neutral-400">/10</span>
                      </p>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#E6DFD3]">
                        <div
                          className={`h-full rounded-full ${trapLow ? "bg-emerald-600" : restaurant.tourist_trap_score <= 6 ? "bg-amber-500" : "bg-[#C83E2B]"}`}
                          style={{ width: `${restaurant.tourist_trap_score * 10}%` }}
                        />
                      </div>
                      <p className="mt-1.5 text-xs text-neutral-500">
                        {trapLow ? "Almost all locals & office workers." : restaurant.tourist_trap_score <= 6 ? "Mixed crowd, still authentic." : "Popular with tour groups."}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#E6DFD3] bg-white p-4">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">Survival Checklist</p>
                      <ul className="mt-2 space-y-1.5">
                        {checklist.map(({ ok, label, icon: Icon }) => (
                          <li key={label} className="flex items-center gap-2 text-sm">
                            <span
                              className={`flex h-5 w-5 items-center justify-center rounded-full ${ok ? "bg-emerald-100 text-emerald-700" : "bg-[#FDEDEA] text-[#C83E2B]"}`}
                            >
                              {ok ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                            </span>
                            <Icon className="h-4 w-4 text-neutral-400" />
                            <span className={ok ? "text-neutral-800" : "text-neutral-500"}>{label}</span>
                          </li>
                        ))}
                        <li className="flex items-center gap-2 text-sm">
                          <span className="flex h-5 w-5 items-center justify-center">
                            <Flame className="h-4 w-4 text-[#C83E2B]" />
                          </span>
                          <span className="text-neutral-800">Heat: {SPICY_LABEL[restaurant.spicy_level]}</span>
                        </li>
                      </ul>
                    </div>
                  </div>
                </section>
              )}

              {tab === "reviews" && (
                <section className="space-y-4">
                  {reviews.length > 0 && (
                    <p className="flex items-center gap-2 text-sm text-neutral-600">
                      <Star className="h-4 w-4 fill-[#E0A526] text-[#E0A526]" />
                      <span className="font-mono font-bold text-[#14213D]">{avgRating.toFixed(1)}</span>
                      from {reviews.length} international diner{reviews.length > 1 ? "s" : ""}
                    </p>
                  )}
                  {reviews.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-[#E6DFD3] bg-white p-6 text-center text-sm text-neutral-500">
                      No reviews yet — be the first international diner to report back!
                    </p>
                  ) : (
                    <ul className="space-y-3">
                      {reviews.map((r) => (
                        <li key={r.id} className="rounded-xl border border-[#E6DFD3] bg-white p-4">
                          <div className="flex items-start justify-between gap-3">
                            <p className="flex items-center gap-2 font-semibold text-[#14213D]">
                              <span className="text-xl" aria-label={r.country_code}>{flagOf(r.country_code)}</span>
                              {r.author_name}
                            </p>
                            <span className="flex shrink-0" aria-label={`${r.rating} of 5 stars`}>
                              {[1, 2, 3, 4, 5].map((v) => (
                                <Star
                                  key={v}
                                  className={`h-3.5 w-3.5 ${v <= r.rating ? "fill-[#E0A526] text-[#E0A526]" : "text-neutral-300"}`}
                                />
                              ))}
                            </span>
                          </div>
                          {r.ordered_dish && (
                            <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#FAF7F2] px-2 py-0.5 text-[11px] text-neutral-600">
                              <UtensilsCrossed className="h-3 w-3" /> {r.ordered_dish}
                            </p>
                          )}
                          <p className="mt-2 text-sm leading-relaxed text-neutral-700">{r.comment}</p>
                          <p className="mt-1 font-mono text-[10px] text-neutral-400">{r.created_at.slice(0, 10)}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                  <ReviewForm restaurant={restaurant} onReviewAdded={(review) => onReviewAdded(restaurant.id, review)} />
                </section>
              )}
            </div>
          </div>
        </div>
      </div>

      {orderOpen && <OrderCardModal restaurant={restaurant} onClose={() => setOrderOpen(false)} />}
    </>
  );
}
