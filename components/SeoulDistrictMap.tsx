"use client";

import { useMemo, useState } from "react";
import type { DistrictId, Restaurant } from "@/lib/types";

const VB_W = 140;
const VB_H = 100;
const toX = (mapX: number) => (mapX / 100) * VB_W;
const toY = (mapY: number) => (mapY / 100) * VB_H;

const DISTRICTS: { id: DistrictId; label: string; ko: string; x: number; y: number }[] = [
  { id: "mapo", label: "Mapo", ko: "마포", x: 12, y: 47 },
  { id: "gwanghwamun", label: "Gwanghwamun", ko: "광화문", x: 21, y: 25 },
  { id: "jongno", label: "Jongno", ko: "종로", x: 63, y: 10 },
  { id: "euljiro", label: "Euljiro", ko: "을지로", x: 83, y: 37 },
  { id: "myeongdong", label: "Myeongdong", ko: "명동", x: 62, y: 52 },
  { id: "yeouido", label: "Yeouido", ko: "여의도", x: 22, y: 75 },
  { id: "gangnam", label: "Gangnam", ko: "강남", x: 74, y: 89 },
];

const RIVER_PATH =
  "M -6 57 C 14 57, 24 66, 40 65.5 C 58 65, 70 58.5, 88 60 C 106 61.5, 118 70, 146 66";

const CITY_OUTLINE =
  "M 14 30 C 10 18, 26 8, 44 9 C 58 4, 76 5, 90 11 C 108 9, 124 18, 128 32 C 136 44, 132 58, 128 68 C 130 82, 116 94, 98 93 C 84 98, 66 97, 54 92 C 38 96, 22 90, 16 78 C 6 70, 4 56, 8 46 C 6 40, 10 34, 14 30 Z";

interface SeoulDistrictMapProps {
  restaurants: Restaurant[];
  selectedDistrict: DistrictId | "all";
  onSelectDistrict: (district: DistrictId | "all") => void;
  onSelectRestaurant: (restaurant: Restaurant) => void;
  highlightedId?: string | null;
  onHover?: (id: string | null) => void;
  className?: string;
}

export function SeoulDistrictMap({
  restaurants,
  selectedDistrict,
  onSelectDistrict,
  onSelectRestaurant,
  highlightedId = null,
  onHover,
  className = "",
}: SeoulDistrictMapProps) {
  const [hoverId, setHoverId] = useState<string | null>(null);
  const activeId = hoverId ?? highlightedId;

  const { districts, island, topThreshold, maxReceipts } = useMemo(() => {
    const byDistrict = new Map<DistrictId, Restaurant[]>();
    for (const r of restaurants) byDistrict.set(r.district, [...(byDistrict.get(r.district) ?? []), r]);

    const districts = DISTRICTS.map((d) => {
      const list = byDistrict.get(d.id) ?? [];
      if (!list.length) return { ...d, cx: d.x, cy: d.y, count: 0, receipts: 0 };
      const cx = list.reduce((s, r) => s + r.map_x, 0) / list.length;
      const cy = list.reduce((s, r) => s + r.map_y, 0) / list.length;
      return { ...d, cx, cy, count: list.length, receipts: list.reduce((s, r) => s + r.receipt_count, 0) };
    });

    const yeouido = districts.find((d) => d.id === "yeouido")!;
    const sorted = restaurants.map((r) => r.receipt_count).sort((a, b) => b - a);
    return {
      districts,
      island: { x: toX(yeouido.cx), y: toY(yeouido.cy) },
      topThreshold: sorted[Math.floor(sorted.length / 3)] ?? Infinity,
      maxReceipts: Math.max(1, ...sorted),
    };
  }, [restaurants]);

  const ordered = useMemo(
    () => [...restaurants].sort((a, b) => (a.id === activeId ? 1 : b.id === activeId ? -1 : a.map_y - b.map_y)),
    [restaurants, activeId],
  );

  const hovered = restaurants.find((r) => r.id === activeId) ?? null;

  const setHover = (id: string | null) => {
    setHoverId(id);
    onHover?.(id);
  };

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-line bg-[#fbf8f3] shadow-[0_18px_40px_-28px_rgba(20,33,61,0.45)] ${className}`}
    >
      <div className="pointer-events-none absolute left-3 top-3 z-10 rounded-lg border border-line bg-white/90 px-2.5 py-1.5 backdrop-blur sm:left-4 sm:top-4">
        <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-muted">Seoul · 서울특별시</p>
        <p className="font-serif text-sm font-semibold text-navy">Official Lunch Map</p>
      </div>

      {selectedDistrict !== "all" && (
        <button
          type="button"
          onClick={() => onSelectDistrict("all")}
          className="absolute right-3 top-3 z-10 rounded-full border border-stamp bg-white px-3 py-1 text-[11px] font-semibold text-stamp shadow-sm hover:bg-stamp hover:text-white sm:right-4 sm:top-4"
        >
          Show all districts ✕
        </button>
      )}

      <div className="relative aspect-[7/5] w-full">
        <svg
          viewBox={`0 0 ${VB_W} ${VB_H}`}
          className="absolute inset-0 h-full w-full select-none"
          role="img"
          aria-label="Stylized map of Seoul showing restaurants frequented by government officials"
          onMouseLeave={() => setHover(null)}
        >
          <defs>
            <pattern id="gov-grid" width="5" height="5" patternUnits="userSpaceOnUse">
              <path d="M 5 0 L 0 0 0 5" fill="none" stroke="#14213D" strokeOpacity="0.05" strokeWidth="0.2" />
            </pattern>
            <linearGradient id="gov-river" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor="#bcd4df" />
              <stop offset="0.5" stopColor="#cfe0e8" />
              <stop offset="1" stopColor="#bcd4df" />
            </linearGradient>
            <radialGradient id="gov-zone-active">
              <stop offset="0" stopColor="#C83E2B" stopOpacity="0.22" />
              <stop offset="1" stopColor="#C83E2B" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="gov-zone">
              <stop offset="0" stopColor="#14213D" stopOpacity="0.07" />
              <stop offset="1" stopColor="#14213D" stopOpacity="0" />
            </radialGradient>
            <filter id="gov-pin-shadow" x="-50%" y="-50%" width="200%" height="200%">
              <feDropShadow dx="0" dy="0.5" stdDeviation="0.5" floodColor="#14213D" floodOpacity="0.35" />
            </filter>
          </defs>

          <rect width={VB_W} height={VB_H} fill="url(#gov-grid)" />
          <path d={CITY_OUTLINE} fill="#ffffff" stroke="#E6DFD3" strokeWidth="0.6" />
          <path d={CITY_OUTLINE} fill="none" stroke="#C83E2B" strokeOpacity="0.18" strokeWidth="0.3" strokeDasharray="1.2 1" transform="translate(0 0.8)" />

          <g aria-hidden fill="#e9e3d6" stroke="#d8cfbe" strokeWidth="0.3">
            <path d="M 52 12 L 57 4.5 L 60 9 L 63 3 L 69 12 Z" />
            <path d="M 60 99 L 66 90 L 70 95 L 74 89 L 80 99 Z" />
            <path d="M 59 52 Q 63 47.5 67 52 Z" />
          </g>
          <g aria-hidden className="font-sans" fill="#9a9081" fontSize="1.9" fontStyle="italic">
            <text x="60.5" y="15" textAnchor="middle">Bukhansan</text>
            <text x="63" y="54.6" textAnchor="middle">Namsan</text>
            <text x="70" y="97.6" textAnchor="middle" fill="#b7ad9d">Gwanaksan</text>
          </g>

          {districts.map((d) => {
            const active = selectedDistrict === d.id;
            return (
              <circle
                key={`zone-${d.id}`}
                cx={toX(d.cx)}
                cy={toY(d.cy)}
                r={active ? 16 : 12}
                fill={active ? "url(#gov-zone-active)" : "url(#gov-zone)"}
                className="transition-all duration-500"
              />
            );
          })}

          <g aria-hidden>
            <path d={RIVER_PATH} fill="none" stroke="#a9c3cf" strokeWidth="7.4" strokeLinecap="round" />
            <path d={RIVER_PATH} fill="none" stroke="url(#gov-river)" strokeWidth="6.4" strokeLinecap="round" />
            <path
              d={RIVER_PATH}
              fill="none"
              stroke="#ffffff"
              strokeOpacity="0.6"
              strokeWidth="0.35"
              strokeDasharray="3 4"
              strokeLinecap="round"
            >
              <animate attributeName="stroke-dashoffset" from="0" to="-14" dur="4s" repeatCount="indefinite" />
            </path>
            <ellipse
              cx={island.x}
              cy={island.y}
              rx="7.5"
              ry="2.6"
              transform={`rotate(-6 ${island.x} ${island.y})`}
              fill="#f5f0e6"
              stroke="#a9c3cf"
              strokeWidth="0.4"
            />
            <text x="104" y="63.2" fontSize="2" fill="#5f7f8f" fontStyle="italic" letterSpacing="0.3" className="font-serif">
              Hangang River · 한강
            </text>
          </g>

          {districts.map((d) => {
            const active = selectedDistrict === d.id;
            const dimmed = selectedDistrict !== "all" && !active;
            const lx = toX(d.x);
            const ly = toY(d.y);
            return (
              <g
                key={`label-${d.id}`}
                role="button"
                tabIndex={0}
                aria-label={`Filter ${d.label} district`}
                aria-pressed={active}
                onClick={() => onSelectDistrict(active ? "all" : d.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectDistrict(active ? "all" : d.id);
                  }
                }}
                className="cursor-pointer outline-none"
                opacity={dimmed ? 0.45 : 1}
              >
                <text
                  x={lx}
                  y={ly}
                  textAnchor="middle"
                  fontSize="2.6"
                  fontWeight="700"
                  letterSpacing="0.35"
                  fill={active ? "#C83E2B" : "#14213D"}
                  stroke="#fbf8f3"
                  strokeWidth="0.9"
                  paintOrder="stroke"
                  className="font-sans uppercase"
                >
                  {d.label}
                </text>
                <text
                  x={lx}
                  y={ly + 2.6}
                  textAnchor="middle"
                  fontSize="1.9"
                  fill={active ? "#C83E2B" : "#6b645a"}
                  stroke="#fbf8f3"
                  strokeWidth="0.7"
                  paintOrder="stroke"
                  className="font-sans"
                >
                  {d.ko}
                  {d.count ? ` · ${d.count}` : ""}
                </text>
              </g>
            );
          })}

          {ordered.map((r) => {
            const x = toX(r.map_x);
            const y = toY(r.map_y);
            const isTop = r.receipt_count >= topThreshold;
            const isActive = r.id === activeId;
            const inDistrict = selectedDistrict === "all" || selectedDistrict === r.district;
            const scale = (0.85 + (r.receipt_count / maxReceipts) * 0.45) * (isActive ? 1.35 : inDistrict && selectedDistrict !== "all" ? 1.15 : 1);
            const color = isTop ? "#C83E2B" : "#14213D";
            return (
              <g
                key={r.id}
                role="button"
                tabIndex={0}
                aria-label={`${r.name_en}, ${r.receipt_count} receipts. Open details`}
                transform={`translate(${x} ${y})`}
                opacity={inDistrict ? 1 : 0.28}
                onMouseEnter={() => setHover(r.id)}
                onFocus={() => setHover(r.id)}
                onBlur={() => setHover(null)}
                onClick={() => onSelectRestaurant(r)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectRestaurant(r);
                  }
                }}
                className="cursor-pointer outline-none transition-opacity duration-300"
              >
                {isActive && (
                  <circle r="2" fill="none" stroke={color} strokeWidth="0.4">
                    <animate attributeName="r" from="1.8" to="5.5" dur="1.4s" repeatCount="indefinite" />
                    <animate attributeName="opacity" from="0.8" to="0" dur="1.4s" repeatCount="indefinite" />
                  </circle>
                )}
                <g transform={`scale(${scale})`} filter="url(#gov-pin-shadow)" className="transition-transform duration-200">
                  <path d="M0 0 C -0.6 -1.4, -2.1 -2.4, -2.1 -3.9 A 2.1 2.1 0 1 1 2.1 -3.9 C 2.1 -2.4, 0.6 -1.4, 0 0 Z" fill={color} stroke="#ffffff" strokeWidth="0.35" />
                  <circle cy="-3.9" r="0.85" fill="#ffffff" />
                </g>
                <circle r="3.2" cy="-2.6" fill="transparent" />
              </g>
            );
          })}

          <g aria-hidden transform="translate(128 86)">
            <circle r="5" fill="#ffffff" stroke="#E6DFD3" strokeWidth="0.4" />
            <path d="M0 -4 L1.1 0 L0 0.8 L-1.1 0 Z" fill="#C83E2B" />
            <path d="M0 4 L1.1 0 L0 -0.8 L-1.1 0 Z" fill="#14213D" opacity="0.6" />
            <text y="-5.8" textAnchor="middle" fontSize="2" fontWeight="700" fill="#14213D" className="font-mono">
              N
            </text>
          </g>
        </svg>

        {hovered && (
          <MapTooltip restaurant={hovered} xPct={hovered.map_x} yPct={hovered.map_y} />
        )}

        {restaurants.length === 0 && (
          <div className="absolute inset-0 grid place-items-center">
            <p className="rounded-xl border border-line bg-white/95 px-4 py-3 text-sm text-muted shadow-sm">
              No receipts match these filters.
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line bg-white/80 px-4 py-2 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-stamp" /> Top-tier official favorite
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-navy" /> Verified by receipts
        </span>
        <span className="ml-auto hidden sm:inline">Pin size = number of receipts · Click a district to filter</span>
      </div>
    </div>
  );
}

function MapTooltip({ restaurant: r, xPct, yPct }: { restaurant: Restaurant; xPct: number; yPct: number }) {
  const alignX = xPct < 22 ? "translate-x-0" : xPct > 78 ? "-translate-x-full" : "-translate-x-1/2";
  const below = yPct < 30;
  return (
    <div
      className={`pointer-events-none absolute z-20 w-56 ${alignX} ${below ? "translate-y-3" : "-translate-y-[calc(100%+2.4rem)]"}`}
      style={{ left: `${xPct}%`, top: `${yPct}%` }}
      role="tooltip"
    >
      <div className="animate-fade-up rounded-xl border border-line bg-white p-3 shadow-[0_12px_32px_-12px_rgba(20,33,61,0.45)]">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-serif text-sm font-semibold leading-tight text-navy">{r.name_en}</p>
            <p className="truncate text-xs text-muted">
              {r.name_ko} · {r.category}
            </p>
          </div>
          <span className="shrink-0 rounded border border-stamp px-1.5 py-0.5 font-mono text-[10px] font-bold text-stamp">
            🧾 {r.receipt_count}
          </span>
        </div>
        <p className="mt-2 truncate rounded-md bg-navy/5 px-2 py-1 text-[11px] font-medium text-navy">
          🏛️ {r.top_agency_en}
        </p>
        <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-wider text-stamp">Click pin for receipts →</p>
      </div>
    </div>
  );
}
