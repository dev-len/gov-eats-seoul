"use client";

import { Bookmark, Database, Dices, Landmark, Radio, Receipt, Users } from "lucide-react";
import { formatKrw, formatUsd } from "@/components/RestaurantCard";

export type LiveStatus = "live" | "connecting" | "offline";

export interface HeroStats {
  totalReceipts: number;
  totalSpentKrw: number;
  totalCheckins: number;
  agencyCount: number;
  restaurantCount: number;
}

interface HeaderHeroProps {
  stats: HeroStats;
  liveStatus: LiveStatus;
  source: "supabase" | "seed" | null;
  savedCount: number;
  picking: boolean;
  pickDisabled: boolean;
  onPickRandom: () => void;
  onOpenSaved: () => void;
}

const LIVE_BADGE: Record<LiveStatus, { label: string; dot: string; text: string }> = {
  live: { label: "Supabase Realtime · Live", dot: "bg-emerald-500", text: "text-emerald-800" },
  connecting: { label: "Connecting to Supabase…", dot: "bg-amber-500", text: "text-amber-800" },
  offline: { label: "Offline demo data", dot: "bg-zinc-400", text: "text-zinc-700" },
};

export function HeaderHero({
  stats,
  liveStatus,
  source,
  savedCount,
  picking,
  pickDisabled,
  onPickRandom,
  onOpenSaved,
}: HeaderHeroProps) {
  const live = LIVE_BADGE[liveStatus];

  return (
    <header className="relative overflow-hidden border-b border-line">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border-[10px] border-stamp/10 sm:h-96 sm:w-96"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full border-2 border-dashed border-stamp/15 sm:h-60 sm:w-60"
      />

      <nav className="relative mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <a href="#" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-stamp font-serif text-lg font-bold text-white shadow-sm">
            공
          </span>
          <span className="leading-tight">
            <span className="block font-serif text-lg font-semibold text-navy">GovEats Seoul</span>
            <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
              Public Expense Food Ledger
            </span>
          </span>
        </a>
        <span
          className={`hidden items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold sm:inline-flex ${live.text}`}
        >
          <span className="relative flex h-2 w-2">
            {liveStatus === "live" && (
              <span className={`absolute inline-flex h-full w-full animate-pulse-ring rounded-full ${live.dot}`} />
            )}
            <span className={`relative inline-flex h-2 w-2 rounded-full ${live.dot}`} />
          </span>
          {live.label}
        </span>
      </nav>

      <div className="relative mx-auto grid max-w-7xl gap-10 px-4 pb-12 pt-6 sm:px-6 sm:pt-10 lg:grid-cols-[1.25fr_1fr] lg:gap-14 lg:px-8 lg:pb-16">
        <div>
          <span className="stamp-border inline-flex animate-stamp-in items-center gap-2 rounded-md bg-white/70 px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-stamp sm:text-xs">
            <Landmark className="h-3.5 w-3.5" aria-hidden />
            Seoul Public Expense Verified · 2026
          </span>

          <h1 className="mt-6 font-serif text-[2.15rem] font-semibold leading-[1.04] tracking-tight text-navy sm:text-6xl lg:text-[4.1rem]">
            Eat Where Seoul Officials Spend{" "}
            <span className="relative whitespace-nowrap text-stamp">
              Taxpayer Money.
              <svg
                aria-hidden
                viewBox="0 0 300 12"
                preserveAspectRatio="none"
                className="absolute -bottom-1.5 left-0 h-2.5 w-full text-stamp/40"
              >
                <path d="M2 9 C 60 2, 140 2, 298 7" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
              </svg>
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-ink/75 sm:text-lg">
            Korean civil servants &amp; lawmakers must legally publish every corporate card receipt. Locals kept
            this food map a secret — now translated for international visitors.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onPickRandom}
              disabled={pickDisabled || picking}
              className="group inline-flex items-center justify-center gap-2 rounded-xl bg-stamp px-6 py-3.5 text-base font-bold text-white shadow-[0_10px_24px_-10px_rgba(200,62,43,0.8)] transition hover:bg-stamp-dark active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {picking ? (
                <>
                  <Dices className="h-5 w-5 animate-spin" aria-hidden />
                  Checking the ledger…
                </>
              ) : (
                <>
                  <span className="inline-block transition group-hover:rotate-12" aria-hidden>
                    🎲
                  </span>
                  Pick My Official Lunch
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onOpenSaved}
              className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-navy bg-white px-6 py-3 text-base font-bold text-navy transition hover:bg-navy hover:text-white active:scale-[0.98]"
            >
              <Bookmark className="h-5 w-5" aria-hidden />
              Saved Map ({savedCount})
            </button>
          </div>

          <p className="mt-5 flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-muted">
            <Database className="h-3.5 w-3.5" aria-hidden />
            {source === "supabase"
              ? "Data source: Supabase Postgres"
              : source === "seed"
                ? "Data source: verified seed ledger"
                : "Loading ledger…"}
            <span className={`ml-1 inline-flex items-center gap-1.5 sm:hidden ${live.text}`}>
              · <span className={`h-1.5 w-1.5 rounded-full ${live.dot}`} /> {liveStatus === "live" ? "Live" : liveStatus}
            </span>
          </p>
        </div>

        <div className="relative">
          <div className="receipt-edge rounded-t-2xl border border-b-0 border-line bg-white p-5 shadow-[0_24px_48px_-28px_rgba(20,33,61,0.45)] sm:p-6">
            <div className="flex items-center justify-between border-b border-dashed border-line pb-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted">Official Ledger Summary</p>
                <p className="font-serif text-lg font-semibold text-navy">업무추진비 집행내역</p>
              </div>
              <span className="stamp-border grid h-14 w-14 -rotate-12 place-items-center rounded-full text-center font-mono text-[8px] font-bold uppercase leading-tight text-stamp">
                Paid
                <br />
                검증
              </span>
            </div>

            <div className="mt-4 grid gap-3">
              <KpiRow
                icon={<Receipt className="h-4 w-4" aria-hidden />}
                label="Total Receipts Analyzed"
                value={stats.totalReceipts.toLocaleString("en-US")}
                sub={`across ${stats.restaurantCount} restaurants · ${stats.agencyCount} agencies`}
              />
              <KpiRow
                icon={<Landmark className="h-4 w-4" aria-hidden />}
                label="Total Taxpayer Spend"
                value={`~${formatUsd(stats.totalSpentKrw)}`}
                sub={formatKrw(stats.totalSpentKrw)}
                accent
              />
              <KpiRow
                icon={<Users className="h-4 w-4" aria-hidden />}
                label="Live Foreigner Check-ins"
                value={stats.totalCheckins.toLocaleString("en-US")}
                sub={
                  <span className={`inline-flex items-center gap-1.5 font-semibold ${live.text}`}>
                    <Radio className="h-3 w-3" aria-hidden />
                    {live.label}
                  </span>
                }
              />
            </div>

            <p className="mt-4 border-t border-dashed border-line pt-3 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
              *** Thank you for eating local ***
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}

function KpiRow({
  icon,
  label,
  value,
  sub,
  accent = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: React.ReactNode;
  accent?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-paper/60 px-3.5 py-3">
      <span
        className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${accent ? "bg-stamp text-white" : "bg-navy text-white"}`}
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">{label}</p>
        <div className="truncate text-xs text-muted">{sub}</div>
      </div>
      <p className={`shrink-0 font-mono text-xl font-bold sm:text-2xl ${accent ? "text-stamp" : "text-navy"}`}>
        {value}
      </p>
    </div>
  );
}
