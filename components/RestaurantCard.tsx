"use client";

import { ArrowRight, Bookmark, BookmarkCheck, Landmark } from "lucide-react";
import type { Restaurant } from "@/lib/types";

export const KRW_PER_USD = 1400;

export function formatKrw(value: number): string {
  return `₩${Math.round(value).toLocaleString("en-US")}`;
}

export function formatKrwCompact(value: number): string {
  if (value >= 100_000_000) return `₩${(value / 100_000_000).toFixed(value >= 1_000_000_000 ? 0 : 1)}억`;
  if (value >= 10_000) return `₩${Math.round(value / 10_000).toLocaleString("en-US")}만`;
  return formatKrw(value);
}

export function formatUsd(krw: number): string {
  const usd = krw / KRW_PER_USD;
  if (usd >= 10_000) return `$${Math.round(usd / 1000).toLocaleString("en-US")}K`;
  return `$${Math.round(usd).toLocaleString("en-US")}`;
}

export const SPICY_LABELS = ["Mild", "Gentle", "Spicy", "Fiery"] as const;

function touristTrapLabel(score: number): { label: string; tone: string } {
  if (score <= 3) return { label: "Low", tone: "text-emerald-700" };
  if (score <= 6) return { label: "Medium", tone: "text-amber-700" };
  return { label: "High", tone: "text-stamp" };
}

interface RestaurantCardProps {
  restaurant: Restaurant;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onOpen: (restaurant: Restaurant) => void;
  highlighted?: boolean;
  onHover?: (id: string | null) => void;
}

export function RestaurantCard({
  restaurant: r,
  isSaved,
  onToggleSave,
  onOpen,
  highlighted = false,
  onHover,
}: RestaurantCardProps) {
  const trap = touristTrapLabel(r.tourist_trap_score);

  return (
    <article
      onMouseEnter={() => onHover?.(r.id)}
      onMouseLeave={() => onHover?.(null)}
      className={`group relative flex flex-col rounded-2xl border bg-white shadow-[0_1px_0_rgba(20,33,61,0.04),0_8px_24px_-16px_rgba(20,33,61,0.25)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_1px_0_rgba(20,33,61,0.04),0_18px_36px_-18px_rgba(20,33,61,0.35)] ${
        highlighted ? "border-stamp ring-2 ring-stamp/20" : "border-line"
      }`}
    >
      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <span className="inline-flex max-w-[60%] items-center gap-1.5 truncate rounded-md bg-navy px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">
          <Landmark className="h-3 w-3 shrink-0" aria-hidden />
          <span className="truncate">{r.top_agency_en}</span>
        </span>
        <span className="stamp-border inline-flex shrink-0 -rotate-3 items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-stamp transition group-hover:rotate-0">
          🧾 {r.receipt_count} Receipts
        </span>
      </div>

      <button
        type="button"
        onClick={() => onOpen(r)}
        className="block px-5 pt-4 text-left"
        aria-label={`Open ${r.name_en} details`}
      >
        <h3 className="font-serif text-xl font-semibold leading-tight text-navy sm:text-[22px]">
          {r.name_en}
        </h3>
        <p className="mt-0.5 text-sm text-muted">
          <span className="font-medium text-ink/80">{r.name_ko}</span>
          <span className="mx-1.5 text-line">|</span>
          {r.district_label}
          <span className="mx-1.5 text-line">·</span>
          {r.category}
        </p>
        <p className="mt-2 line-clamp-1 text-sm italic text-ink/70">“{r.tagline_en}”</p>
      </button>

      <div className="mx-5 mt-4 rounded-xl border border-dashed border-line bg-paper/70 p-3">
        <div className="flex items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
              Total Taxpayer Spend
            </p>
            <p className="truncate font-mono text-lg font-bold text-navy">
              {formatKrw(r.total_spent_krw)}
              <span className="ml-1.5 text-xs font-medium text-muted">~{formatUsd(r.total_spent_krw)}</span>
            </p>
          </div>
        </div>
        <div className="perforation my-2 h-1" aria-hidden />
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-muted">Avg / Person</p>
            <p className="font-mono font-semibold text-ink">
              {formatKrw(r.avg_spend_per_person_krw)}
              <span className="ml-1 text-muted">~{formatUsd(r.avg_spend_per_person_krw)}</span>
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-wider text-muted">Tourist Trap</p>
            <p className={`font-mono font-semibold ${trap.tone}`}>
              {trap.label} ({r.tourist_trap_score}/10)
            </p>
          </div>
        </div>
      </div>

      <ul className="flex flex-wrap gap-1.5 px-5 pt-3 text-[11px] font-medium">
        <li
          className={`rounded-full border px-2 py-0.5 ${
            r.spicy_level >= 2 ? "border-stamp/30 bg-stamp/5 text-stamp" : "border-line bg-white text-ink/80"
          }`}
          title={`Spice level: ${SPICY_LABELS[r.spicy_level]}`}
        >
          {r.spicy_level === 0 ? "🥛" : "🌶️".repeat(r.spicy_level)} {SPICY_LABELS[r.spicy_level]}
        </li>
        {r.solo_friendly && (
          <li className="rounded-full border border-line bg-white px-2 py-0.5 text-ink/80">🧍 Solo OK</li>
        )}
        {r.english_menu && (
          <li className="rounded-full border border-line bg-white px-2 py-0.5 text-ink/80">🔤 English Menu</li>
        )}
        {r.card_accepted && (
          <li className="rounded-full border border-line bg-white px-2 py-0.5 text-ink/80">💳 Card OK</li>
        )}
      </ul>

      <div className="mt-auto flex items-center gap-2 px-5 pb-5 pt-4">
        <button
          type="button"
          onClick={() => onOpen(r)}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-navy px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-navy/90 active:scale-[0.98]"
        >
          View Receipts &amp; Order Card
          <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => onToggleSave(r.id)}
          aria-pressed={isSaved}
          aria-label={isSaved ? `Remove ${r.name_en} from saved map` : `Save ${r.name_en} to map`}
          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition active:scale-95 ${
            isSaved ? "border-stamp bg-stamp text-white" : "border-line bg-white text-navy hover:border-stamp hover:text-stamp"
          }`}
        >
          {isSaved ? <BookmarkCheck className="h-4 w-4" aria-hidden /> : <Bookmark className="h-4 w-4" aria-hidden />}
        </button>
      </div>
    </article>
  );
}
