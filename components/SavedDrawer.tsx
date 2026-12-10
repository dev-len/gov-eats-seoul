"use client";

import { useEffect, useState } from "react";
import { Bookmark, Check, ChevronRight, Copy, MapPin, Trash2, X } from "lucide-react";
import type { Restaurant } from "@/lib/types";

const KRW_PER_USD = 1400;
const krw = (n: number) => `₩${Math.round(n).toLocaleString("en-US")}`;
const usd = (n: number) => `$${Math.round(n / KRW_PER_USD).toLocaleString("en-US")}`;

function buildItinerary(list: Restaurant[], total: number) {
  const lines = list.map((r, i) =>
    [
      `${i + 1}. ${r.name_en} (${r.name_ko}) — ${r.district_label}`,
      `   ${r.category} · ~${krw(r.avg_spend_per_person_krw)} / person · ${r.receipt_count} official receipts`,
      `   Order: ${r.order_phrase_ko} (${r.order_phrase_romanized})`,
      `   Map: ${r.google_map_url}`,
    ].join("\n"),
  );
  return [
    "🏛️ My GovEats Seoul Itinerary — eat where Seoul officials spend taxpayer money",
    "",
    ...lines,
    "",
    `Estimated food budget: ${krw(total)} (≈ ${usd(total)}) per person`,
  ].join("\n");
}

export function SavedDrawer({
  open,
  onClose,
  savedRestaurants,
  onSelectRestaurant,
  onRemoveSaved,
}: {
  open: boolean;
  onClose: () => void;
  savedRestaurants: Restaurant[];
  onSelectRestaurant: (r: Restaurant) => void;
  onRemoveSaved: (id: string) => void;
}) {
  const [copied, setCopied] = useState<"idle" | "ok" | "fail">("idle");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const total = savedRestaurants.reduce((s, r) => s + r.avg_spend_per_person_krw, 0);
  const totalReceipts = savedRestaurants.reduce((s, r) => s + r.receipt_count, 0);

  const copyItinerary = async () => {
    try {
      await navigator.clipboard.writeText(buildItinerary(savedRestaurants, total));
      setCopied("ok");
    } catch {
      setCopied("fail");
    }
    setTimeout(() => setCopied("idle"), 2000);
  };

  return (
    <div className={`fixed inset-0 z-40 ${open ? "" : "pointer-events-none"}`} inert={!open}>
      <div
        className={`absolute inset-0 bg-[#14213D]/40 backdrop-blur-[2px] transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Saved restaurants"
        className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-[#FAF7F2] shadow-2xl transition-transform duration-300 ease-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <header className="flex items-center justify-between border-b border-[#E6DFD3] bg-white px-5 py-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-[#14213D]">
              <Bookmark className="h-5 w-5 text-[#C83E2B]" /> Saved Map
            </h2>
            <p className="text-xs text-neutral-500">
              {savedRestaurants.length} spot{savedRestaurants.length === 1 ? "" : "s"} on your official lunch route
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[#14213D] transition hover:bg-[#FAF7F2]"
            aria-label="Close saved map"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4">
          {savedRestaurants.length === 0 ? (
            <div className="mt-10 rounded-2xl border-2 border-dashed border-[#E6DFD3] p-8 text-center">
              <Bookmark className="mx-auto h-8 w-8 text-neutral-300" />
              <p className="mt-3 font-semibold text-[#14213D]">No saved spots yet</p>
              <p className="mt-1 text-sm text-neutral-500">
                Tap &ldquo;Save to Map&rdquo; on any restaurant to build your Seoul food itinerary.
              </p>
            </div>
          ) : (
            <ol className="space-y-2">
              {savedRestaurants.map((r, i) => (
                <li key={r.id} className="group flex items-stretch overflow-hidden rounded-xl border border-[#E6DFD3] bg-white">
                  <button
                    type="button"
                    onClick={() => onSelectRestaurant(r)}
                    className="flex min-w-0 flex-1 items-center gap-3 p-3 text-left transition hover:bg-[#FAF7F2]"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#C83E2B] font-mono text-xs font-bold text-white">
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-[#14213D]">{r.name_en}</span>
                      <span className="flex items-center gap-1 truncate text-xs text-neutral-500">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span lang="ko">{r.name_ko}</span> · {r.district_label}
                      </span>
                      <span className="mt-0.5 block font-mono text-[11px] text-neutral-600">
                        ~{krw(r.avg_spend_per_person_krw)}/person · 🧾 {r.receipt_count}
                      </span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-neutral-300 group-hover:text-[#14213D]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveSaved(r.id)}
                    className="border-l border-[#E6DFD3] px-3 text-neutral-400 transition hover:bg-[#FDEDEA] hover:text-[#C83E2B]"
                    aria-label={`Remove ${r.name_en} from saved`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>

        {savedRestaurants.length > 0 && (
          <footer className="space-y-3 border-t-2 border-dashed border-[#E6DFD3] bg-white p-4">
            <dl className="space-y-1 font-mono text-sm">
              <div className="flex justify-between text-neutral-600">
                <dt>Stops</dt>
                <dd>{savedRestaurants.length}</dd>
              </div>
              <div className="flex justify-between text-neutral-600">
                <dt>Official receipts backing them</dt>
                <dd>{totalReceipts.toLocaleString("en-US")}</dd>
              </div>
              <div className="flex justify-between border-t border-[#E6DFD3] pt-1 font-bold text-[#14213D]">
                <dt>Est. food budget / person</dt>
                <dd className="text-right">
                  {krw(total)}
                  <span className="block text-[11px] font-normal text-neutral-500">≈ {usd(total)}</span>
                </dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={copyItinerary}
              className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white transition ${
                copied === "ok" ? "bg-emerald-600" : copied === "fail" ? "bg-neutral-500" : "bg-[#14213D] hover:bg-[#0d172c]"
              }`}
            >
              {copied === "ok" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied === "ok" ? "Copied to clipboard!" : copied === "fail" ? "Clipboard blocked" : "Copy Itinerary"}
            </button>
          </footer>
        )}
      </aside>
    </div>
  );
}
