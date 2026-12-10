"use client";

import { useEffect, useState } from "react";
import { Flame, Minus, Plus, RotateCcw, X } from "lucide-react";
import type { Restaurant } from "@/lib/types";

const NATIVE_COUNT = ["", "han", "du", "se", "ne", "daseot", "yeoseot", "ilgop", "yeodeol", "ahop", "yeol"];
const MAX_QTY = 10;

export function OrderCardModal({ restaurant, onClose }: { restaurant: Restaurant; onClose: () => void }) {
  const [qty, setQty] = useState<Record<number, number>>({});
  const [lessSpicy, setLessSpicy] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  const menus = restaurant.signature_menus;
  const selected = menus.map((m, i) => ({ m, n: qty[i] ?? 0 })).filter((x) => x.n > 0);
  const totalKrw = selected.reduce((sum, { m, n }) => sum + m.priceKrw * n, 0);
  const hasSpicy = restaurant.spicy_level > 0 || menus.some((m) => m.spicyLevel > 0);

  const phrase =
    selected.length === 0
      ? { ko: restaurant.order_phrase_ko, ro: restaurant.order_phrase_romanized, en: restaurant.order_phrase_en }
      : {
          ko: `안녕하세요! ${selected.map(({ m, n }) => `${m.korean} ${n}개`).join(", ")} 주세요. 감사합니다!`,
          ro: `Annyeonghaseyo! ${selected.map(({ m, n }) => `${m.romanized} ${NATIVE_COUNT[n]}-gae`).join(", ")} juseyo. Gamsahamnida!`,
          en: `Hello! ${selected.map(({ m, n }) => `${n} × ${m.english}`).join(", ")}, please. Thank you!`,
        };

  const change = (i: number, d: number) =>
    setQty((q) => ({ ...q, [i]: Math.min(MAX_QTY, Math.max(0, (q[i] ?? 0) + d)) }));

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col overflow-y-auto bg-[#14213D]"
      role="dialog"
      aria-modal="true"
      aria-label={`Korean order card for ${restaurant.name_en}`}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-[#C83E2B] px-4 py-3 text-white shadow-lg">
        <p className="text-sm font-black uppercase leading-tight tracking-wide sm:text-base">
          Show this screen to your server
          <span className="block text-base font-bold normal-case tracking-normal sm:inline sm:pl-2 sm:text-lg">
            (직원분께 보여주세요)
          </span>
        </p>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 rounded-full bg-white/15 p-2 transition hover:bg-white/30"
          aria-label="Close order card"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 p-4 sm:p-6">
        <div className="text-center text-white">
          <p className="text-2xl font-bold">{restaurant.name_ko}</p>
          <p className="text-sm text-white/60">{restaurant.name_en}</p>
        </div>

        <section className="rounded-2xl border-4 border-[#C83E2B] bg-white p-5 shadow-2xl sm:p-7">
          <p lang="ko" className="text-3xl font-bold leading-snug text-black sm:text-4xl">
            {phrase.ko}
          </p>
          {lessSpicy && (
            <p lang="ko" className="mt-4 text-3xl font-bold leading-snug text-[#C83E2B] sm:text-4xl">
              덜 맵게 해주세요
            </p>
          )}
          <div className="mt-5 space-y-1 border-t border-dashed border-[#E6DFD3] pt-3 text-sm text-neutral-500">
            <p className="italic">
              {phrase.ro}
              {lessSpicy && " Deol maepge haejuseyo."}
            </p>
            <p>
              {phrase.en}
              {lessSpicy && " Less spicy please."}
            </p>
          </div>
          {totalKrw > 0 && (
            <p className="mt-3 text-right font-mono text-lg font-bold text-[#14213D]">
              합계 ≈ ₩{totalKrw.toLocaleString("en-US")}
            </p>
          )}
        </section>

        <section className="rounded-2xl bg-[#FAF7F2] p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-widest text-[#14213D]">Build your order</h3>
            {selected.length > 0 && (
              <button
                type="button"
                onClick={() => setQty({})}
                className="flex items-center gap-1 text-xs font-semibold text-neutral-500 hover:text-[#C83E2B]"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            )}
          </div>
          <ul className="space-y-2">
            {menus.map((m, i) => {
              const n = qty[i] ?? 0;
              return (
                <li
                  key={`${m.korean}-${i}`}
                  className={`flex items-center gap-3 rounded-xl border bg-white p-3 transition ${
                    n > 0 ? "border-[#C83E2B] ring-1 ring-[#C83E2B]" : "border-[#E6DFD3]"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-x-2 font-bold text-[#14213D]">
                      <span lang="ko" className="text-lg">{m.korean}</span>
                      {m.spicyLevel > 0 && (
                        <span className="flex text-[#C83E2B]" aria-label={`Spicy level ${m.spicyLevel}`}>
                          {Array.from({ length: m.spicyLevel }).map((_, k) => (
                            <Flame key={k} className="h-3.5 w-3.5" />
                          ))}
                        </span>
                      )}
                    </p>
                    <p className="truncate text-xs text-neutral-500">
                      <span className="italic">{m.romanized}</span> · {m.english}
                    </p>
                    <p className="font-mono text-xs text-neutral-700">₩{m.priceKrw.toLocaleString("en-US")}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => change(i, -1)}
                      disabled={n === 0}
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E6DFD3] text-[#14213D] transition hover:bg-[#FAF7F2] disabled:opacity-30"
                      aria-label={`Remove one ${m.english}`}
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-8 text-center font-mono text-xl font-bold text-[#14213D]" aria-live="polite">
                      {n}
                    </span>
                    <button
                      type="button"
                      onClick={() => change(i, 1)}
                      disabled={n >= MAX_QTY}
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-[#C83E2B] text-white transition hover:bg-[#a83222] disabled:opacity-30"
                      aria-label={`Add one ${m.english}`}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          <label
            className={`mt-3 flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 transition ${
              lessSpicy ? "border-[#C83E2B] bg-[#FDEDEA]" : "border-[#E6DFD3] bg-white"
            }`}
          >
            <span>
              <span lang="ko" className="block font-bold text-[#14213D]">덜 맵게 해주세요</span>
              <span className="text-xs text-neutral-500">
                Less spicy please{!hasSpicy && " (this place is mostly mild already)"}
              </span>
            </span>
            <input
              type="checkbox"
              checked={lessSpicy}
              onChange={(e) => setLessSpicy(e.target.checked)}
              className="h-5 w-5 accent-[#C83E2B]"
            />
          </label>
        </section>

        <button
          type="button"
          onClick={onClose}
          className="mb-4 rounded-xl border border-white/30 py-3 text-sm font-semibold text-white/80 transition hover:bg-white/10"
        >
          Done — back to restaurant
        </button>
      </div>
    </div>
  );
}
