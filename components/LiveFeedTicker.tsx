"use client";

import { Landmark, Radio } from "lucide-react";
import type { ExpenseRecord } from "@/lib/types";

type FeedExpense = ExpenseRecord & { restaurant_name_en: string };

const formatKrw = (n: number) => `₩${n.toLocaleString("en-US")}`;

export function LiveFeedTicker({
  expenses,
  onSelectRestaurantId,
}: {
  expenses: FeedExpense[];
  onSelectRestaurantId: (id: string) => void;
}) {
  const items = [...expenses].sort((a, b) => b.spent_at.localeCompare(a.spent_at)).slice(0, 20);
  if (items.length === 0) return null;

  const duration = Math.max(30, items.length * 6);
  const loop = [...items, ...items];

  return (
    <div className="relative w-full overflow-hidden border-y border-[#E6DFD3] bg-[#14213D] text-white">
      <style>{`
        @keyframes goveats-ticker { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        .goveats-ticker-track { animation: goveats-ticker ${duration}s linear infinite; }
        .goveats-ticker:hover .goveats-ticker-track,
        .goveats-ticker:focus-within .goveats-ticker-track { animation-play-state: paused; }
        @media (prefers-reduced-motion: reduce) { .goveats-ticker-track { animation: none; } }
      `}</style>
      <div className="flex items-stretch">
        <div className="z-10 flex shrink-0 items-center gap-2 bg-[#C83E2B] px-3 py-2 text-[11px] font-bold uppercase tracking-widest sm:px-4">
          <Radio className="h-3.5 w-3.5 animate-pulse" aria-hidden />
          <span className="hidden sm:inline">Live Receipts</span>
          <span className="sm:hidden">Live</span>
        </div>
        <div className="goveats-ticker relative flex-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-6 bg-gradient-to-r from-[#14213D] to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-6 bg-gradient-to-l from-[#14213D] to-transparent" />
          <ul className="goveats-ticker-track flex w-max items-center">
            {loop.map((e, i) => (
              <li key={`${e.id}-${i}`} aria-hidden={i >= items.length || undefined}>
                <button
                  type="button"
                  tabIndex={i >= items.length ? -1 : 0}
                  onClick={() => onSelectRestaurantId(e.restaurant_id)}
                  className="group flex items-center gap-2 whitespace-nowrap px-4 py-2 text-xs transition-colors hover:bg-white/10 focus:bg-white/10 focus:outline-none sm:text-sm"
                  title={`${e.agency_en} · ${e.department_en} · ${e.spent_at}`}
                >
                  <Landmark className="h-3.5 w-3.5 shrink-0 text-[#F2B8AE]" aria-hidden />
                  <span className="font-semibold">{e.agency_en}</span>
                  <span className="text-white/50">·</span>
                  <span className="font-mono text-[#F7D9A8]">{formatKrw(e.amount_krw)}</span>
                  <span className="text-white/70">({e.headcount} people)</span>
                  <span className="text-white/70">at</span>
                  <span className="font-semibold underline decoration-white/30 underline-offset-2 group-hover:decoration-white">
                    {e.restaurant_name_en}
                  </span>
                  <span className="italic text-white/60">— &ldquo;{e.purpose_en}&rdquo;</span>
                  <span className="ml-2 text-white/20">|</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
