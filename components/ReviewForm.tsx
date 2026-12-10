"use client";

import { useState, type FormEvent } from "react";
import { Loader2, Send, Star } from "lucide-react";
import type { Restaurant, ReviewRecord } from "@/lib/types";

export const REVIEW_COUNTRIES = [
  { code: "US", flag: "🇺🇸", name: "United States" },
  { code: "GB", flag: "🇬🇧", name: "United Kingdom" },
  { code: "JP", flag: "🇯🇵", name: "Japan" },
  { code: "FR", flag: "🇫🇷", name: "France" },
  { code: "DE", flag: "🇩🇪", name: "Germany" },
  { code: "SG", flag: "🇸🇬", name: "Singapore" },
  { code: "AU", flag: "🇦🇺", name: "Australia" },
  { code: "CA", flag: "🇨🇦", name: "Canada" },
  { code: "TW", flag: "🇹🇼", name: "Taiwan" },
  { code: "CN", flag: "🇨🇳", name: "China" },
  { code: "TH", flag: "🇹🇭", name: "Thailand" },
  { code: "VN", flag: "🇻🇳", name: "Vietnam" },
  { code: "ES", flag: "🇪🇸", name: "Spain" },
  { code: "IT", flag: "🇮🇹", name: "Italy" },
  { code: "BR", flag: "🇧🇷", name: "Brazil" },
  { code: "KR", flag: "🇰🇷", name: "South Korea" },
] as const;

const MAX_COMMENT = 280;

export function ReviewForm({
  restaurant,
  onReviewAdded,
}: {
  restaurant: Restaurant;
  onReviewAdded: (review: ReviewRecord) => void;
}) {
  const [authorName, setAuthorName] = useState("");
  const [countryCode, setCountryCode] = useState("US");
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [orderedDish, setOrderedDish] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const canSubmit = authorName.trim().length > 0 && rating > 0 && comment.trim().length > 0 && !submitting;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) {
      setError("Please add your name, a star rating and a short comment.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurant_id: restaurant.id,
          author_name: authorName.trim(),
          country_code: countryCode,
          rating,
          ordered_dish: orderedDish,
          comment: comment.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { review?: ReviewRecord; error?: string };
      if (!res.ok || !data.review) throw new Error(data.error ?? `Request failed (${res.status})`);
      onReviewAdded(data.review);
      setAuthorName("");
      setRating(0);
      setOrderedDish("");
      setComment("");
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit review.");
    } finally {
      setSubmitting(false);
    }
  };

  const shownRating = hoverRating || rating;

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-[#E6DFD3] bg-[#FAF7F2] p-4 sm:p-5">
      <div>
        <h4 className="font-bold text-[#14213D]">Leave a review</h4>
        <p className="text-xs text-neutral-500">Ate at {restaurant.name_en}? Help the next traveler.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs font-semibold uppercase tracking-wide text-neutral-600">
          Nickname
          <input
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value.slice(0, 40))}
            placeholder="e.g. Emma from Austin"
            className="mt-1 w-full rounded-lg border border-[#E6DFD3] bg-white px-3 py-2 text-sm font-normal normal-case tracking-normal text-[#14213D] outline-none focus:border-[#14213D]"
          />
        </label>
        <label className="block text-xs font-semibold uppercase tracking-wide text-neutral-600">
          Country
          <select
            value={countryCode}
            onChange={(e) => setCountryCode(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#E6DFD3] bg-white px-3 py-2 text-sm font-normal normal-case tracking-normal text-[#14213D] outline-none focus:border-[#14213D]"
          >
            {REVIEW_COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.flag} {c.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-neutral-600">Rating</p>
        <div className="mt-1 flex items-center gap-1" onMouseLeave={() => setHoverRating(0)}>
          {[1, 2, 3, 4, 5].map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setRating(v)}
              onMouseEnter={() => setHoverRating(v)}
              className="p-0.5 transition-transform hover:scale-110"
              aria-label={`${v} star${v > 1 ? "s" : ""}`}
              aria-pressed={rating === v}
            >
              <Star
                className={`h-7 w-7 ${v <= shownRating ? "fill-[#E0A526] text-[#E0A526]" : "text-neutral-300"}`}
              />
            </button>
          ))}
          {rating > 0 && <span className="ml-2 font-mono text-sm text-neutral-600">{rating}/5</span>}
        </div>
      </div>

      {restaurant.signature_menus.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-600">What did you eat?</p>
          <div className="mt-1 flex flex-wrap gap-2">
            {restaurant.signature_menus.map((m) => {
              const label = `${m.english} (${m.korean})`;
              const active = orderedDish === label;
              return (
                <button
                  key={m.korean}
                  type="button"
                  onClick={() => setOrderedDish(active ? "" : label)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    active
                      ? "border-[#14213D] bg-[#14213D] text-white"
                      : "border-[#E6DFD3] bg-white text-[#14213D] hover:border-[#14213D]"
                  }`}
                >
                  {m.english} <span lang="ko">{m.korean}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <label className="block text-xs font-semibold uppercase tracking-wide text-neutral-600">
        Comment
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value.slice(0, MAX_COMMENT))}
          rows={3}
          placeholder="How was it? Any tips for first-timers?"
          className="mt-1 w-full resize-none rounded-lg border border-[#E6DFD3] bg-white px-3 py-2 text-sm font-normal normal-case tracking-normal text-[#14213D] outline-none focus:border-[#14213D]"
        />
        <span className="mt-0.5 block text-right font-mono text-[10px] font-normal text-neutral-400">
          {comment.length}/{MAX_COMMENT}
        </span>
      </label>

      {error && <p className="text-sm text-[#C83E2B]">{error}</p>}
      {success && <p className="text-sm font-semibold text-emerald-700">Thanks! Your review is live.</p>}

      <button
        type="submit"
        disabled={!canSubmit}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#14213D] py-3 text-sm font-bold text-white transition hover:bg-[#0d172c] disabled:cursor-not-allowed disabled:opacity-40"
      >
        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        {submitting ? "Posting…" : "Post review"}
      </button>
    </form>
  );
}
