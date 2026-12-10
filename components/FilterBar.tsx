"use client";

import { ChevronDown, Columns2, LayoutGrid, Map as MapIcon, Search, X } from "lucide-react";
import type { DistrictId, FilterState } from "@/lib/types";

export type ViewMode = "map" | "split" | "grid";

export const DISTRICT_OPTIONS: { id: DistrictId | "all"; label: string; ko: string }[] = [
  { id: "all", label: "All", ko: "전체" },
  { id: "gwanghwamun", label: "Gwanghwamun", ko: "광화문" },
  { id: "yeouido", label: "Yeouido", ko: "여의도" },
  { id: "euljiro", label: "Euljiro", ko: "을지로" },
  { id: "jongno", label: "Jongno", ko: "종로" },
  { id: "gangnam", label: "Gangnam", ko: "강남" },
  { id: "mapo", label: "Mapo", ko: "마포" },
  { id: "myeongdong", label: "Myeongdong", ko: "명동" },
];

export const DEFAULT_FILTERS: FilterState = {
  search: "",
  district: "all",
  agency: "all",
  spicyMax: 3,
  soloOnly: false,
  englishMenuOnly: false,
  sortBy: "receipts",
};

const SPICY_OPTIONS: { value: number; label: string }[] = [
  { value: 3, label: "All" },
  { value: 0, label: "Mild Only" },
  { value: 1, label: "Up to Medium" },
];

const SORT_OPTIONS: { value: FilterState["sortBy"]; label: string }[] = [
  { value: "receipts", label: "Most Receipts" },
  { value: "spent", label: "Highest Spend" },
  { value: "checkins", label: "Most Check-ins" },
  { value: "budget", label: "Budget Friendly" },
];

const VIEW_OPTIONS: { value: ViewMode; label: string; Icon: typeof MapIcon }[] = [
  { value: "map", label: "Map", Icon: MapIcon },
  { value: "split", label: "Split", Icon: Columns2 },
  { value: "grid", label: "Grid", Icon: LayoutGrid },
];

interface FilterBarProps {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  agencies: string[];
  view: ViewMode;
  onViewChange: (view: ViewMode) => void;
  resultCount: number;
  totalCount: number;
}

export function FilterBar({ filters, onChange, agencies, view, onViewChange, resultCount, totalCount }: FilterBarProps) {
  const set = <K extends keyof FilterState>(key: K, value: FilterState[K]) => onChange({ ...filters, [key]: value });
  const isDirty = JSON.stringify(filters) !== JSON.stringify({ ...DEFAULT_FILTERS, sortBy: filters.sortBy });

  return (
    <div className="relative z-30 border-b md:sticky md:top-0 border-line bg-paper/90 backdrop-blur-md">
      <div className="mx-auto max-w-7xl space-y-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2 md:flex-row md:items-center">
          <label className="relative flex-1">
            <span className="sr-only">Search restaurants</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
            <input
              type="search"
              value={filters.search}
              onChange={(e) => set("search", e.target.value)}
              placeholder="Search dish, restaurant, agency… (e.g. naengmyeon, National Assembly)"
              className="h-11 w-full rounded-xl border border-line bg-white pl-10 pr-10 text-sm text-ink shadow-sm outline-none transition placeholder:text-muted/70 focus:border-navy focus:ring-2 focus:ring-navy/10"
            />
            {filters.search && (
              <button
                type="button"
                onClick={() => set("search", "")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-paper hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            )}
          </label>

          <div className="flex gap-2">
            <SelectBox
              label="Agency"
              value={filters.agency}
              onChange={(v) => set("agency", v)}
              options={[{ value: "all", label: "All Agencies" }, ...agencies.map((a) => ({ value: a, label: a }))]}
              className="min-w-0 flex-1 md:w-52 md:flex-none"
            />
            <SelectBox
              label="Sort"
              value={filters.sortBy}
              onChange={(v) => set("sortBy", v as FilterState["sortBy"])}
              options={SORT_OPTIONS}
              className="min-w-0 flex-1 md:w-44 md:flex-none"
            />
          </div>

          <div className="hidden rounded-xl border border-line bg-white p-1 shadow-sm md:flex" role="tablist" aria-label="View mode">
            {VIEW_OPTIONS.map(({ value, label, Icon }) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={view === value}
                onClick={() => onViewChange(value)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  view === value ? "bg-navy text-white" : "text-navy hover:bg-paper"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden />
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          {DISTRICT_OPTIONS.map((d) => {
            const active = filters.district === d.id;
            return (
              <button
                key={d.id}
                type="button"
                aria-pressed={active}
                onClick={() => set("district", d.id)}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "border-stamp bg-stamp text-white shadow-sm"
                    : "border-line bg-white text-navy hover:border-navy/40"
                }`}
              >
                {d.label}
                {d.id !== "all" && <span className={`ml-1 font-normal ${active ? "text-white/80" : "text-muted"}`}>{d.ko}</span>}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-full border border-line bg-white p-0.5 text-xs" role="radiogroup" aria-label="Spice level">
            <span className="pl-2.5 pr-1 text-muted" aria-hidden>
              🌶️
            </span>
            {SPICY_OPTIONS.map((o) => (
              <button
                key={o.value}
                type="button"
                role="radio"
                aria-checked={filters.spicyMax === o.value}
                onClick={() => set("spicyMax", o.value)}
                className={`rounded-full px-2.5 py-1 font-semibold transition ${
                  filters.spicyMax === o.value ? "bg-navy text-white" : "text-navy hover:bg-paper"
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>

          <Toggle label="🧍 Solo-Friendly" checked={filters.soloOnly} onChange={(v) => set("soloOnly", v)} />
          <Toggle label="🔤 English Menu" checked={filters.englishMenuOnly} onChange={(v) => set("englishMenuOnly", v)} />

          <div className="ml-auto flex items-center gap-2">
            {isDirty && (
              <button
                type="button"
                onClick={() => onChange({ ...DEFAULT_FILTERS, sortBy: filters.sortBy })}
                className="text-xs font-semibold text-stamp underline-offset-2 hover:underline"
              >
                Reset
              </button>
            )}
            <span className="font-mono text-xs text-muted">
              <span className="font-bold text-navy">{resultCount}</span>/{totalCount} spots
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 rounded-xl border border-line bg-white p-1 shadow-sm md:hidden" role="tablist" aria-label="View mode">
          {VIEW_OPTIONS.map(({ value, label, Icon }) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={view === value}
              onClick={() => onViewChange(value)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
                view === value ? "bg-navy text-white" : "text-navy"
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden />
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function SelectBox({
  label,
  value,
  onChange,
  options,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  className?: string;
}) {
  return (
    <label className={`relative ${className}`}>
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full appearance-none truncate rounded-xl border border-line bg-white pl-3 pr-8 text-sm font-medium text-navy shadow-sm outline-none transition focus:border-navy focus:ring-2 focus:ring-navy/10"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
    </label>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
        checked ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:border-navy/40"
      }`}
    >
      <span
        className={`relative h-3.5 w-6 rounded-full transition ${checked ? "bg-white/30" : "bg-line"}`}
        aria-hidden
      >
        <span
          className={`absolute top-0.5 h-2.5 w-2.5 rounded-full transition-all ${checked ? "left-3 bg-white" : "left-0.5 bg-white shadow"}`}
        />
      </span>
      {label}
    </button>
  );
}
