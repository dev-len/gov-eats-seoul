export type DistrictId =
  | "gwanghwamun"
  | "yeouido"
  | "euljiro"
  | "jongno"
  | "gangnam"
  | "mapo"
  | "myeongdong";

export interface MenuItemGuide {
  korean: string;
  romanized: string;
  english: string;
  priceKrw: number;
  isSignature?: boolean;
  spicyLevel: 0 | 1 | 2 | 3; // 0: mild, 1: gentle, 2: spicy, 3: fiery
}

export interface ExpenseRecord {
  id: string;
  restaurant_id: string;
  agency_en: string;
  agency_ko: string;
  department_en: string;
  spent_at: string; // YYYY-MM-DD
  amount_krw: number;
  headcount: number;
  purpose_en: string;
  purpose_ko: string;
}

export interface ReviewRecord {
  id: string;
  restaurant_id: string;
  author_name: string;
  country_code: string; // e.g., "US", "JP", "GB", "FR", "SG", "AU"
  rating: number; // 1-5
  ordered_dish: string;
  comment: string;
  created_at: string;
}

export interface Restaurant {
  id: string;
  slug: string;
  name_en: string;
  name_ko: string;
  district: DistrictId;
  district_label: string;
  address_en: string;
  address_ko: string;
  category: string; // e.g. "Soup & Stew", "Cold Noodles", "Korean BBQ", "Dumplings & Noodles"
  tagline_en: string;
  story_en: string;
  top_agency_en: string;
  top_agency_ko: string;
  receipt_count: number;
  total_spent_krw: number;
  avg_spend_per_person_krw: number;
  checkins_count: number;
  spicy_level: 0 | 1 | 2 | 3;
  solo_friendly: boolean;
  english_menu: boolean;
  card_accepted: boolean;
  reservation_needed: boolean;
  tourist_trap_score: number; // 1 (0% tourist trap, 100% local) to 10
  price_tier: 1 | 2 | 3; // 1: $, 2: $$, 3: $$$
  lat: number;
  lng: number;
  map_x: number; // 0-100 SVG coordinate X for Seoul district map
  map_y: number; // 0-100 SVG coordinate Y for Seoul district map
  naver_map_url: string;
  google_map_url: string;
  signature_menus: MenuItemGuide[];
  order_phrase_ko: string;
  order_phrase_romanized: string;
  order_phrase_en: string;
  pro_tip_en: string;
  recent_expenses?: ExpenseRecord[];
  reviews?: ReviewRecord[];
}

export interface FilterState {
  search: string;
  district: DistrictId | "all";
  agency: string; // "all" or agency_en
  spicyMax: number; // 0, 1, 2, 3
  soloOnly: boolean;
  englishMenuOnly: boolean;
  sortBy: "receipts" | "spent" | "checkins" | "budget";
}
