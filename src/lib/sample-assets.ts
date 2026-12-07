import dpAnanya from "@/assets/dp-ananya.jpg";
import dpRohan from "@/assets/dp-rohan.jpg";
import dpKavya from "@/assets/dp-kavya.jpg";
import dpVikram from "@/assets/dp-vikram.jpg";
import coverJaipur from "@/assets/cover-jaipur.jpg";
import coverVaranasi from "@/assets/cover-varanasi.jpg";
import postChai from "@/assets/post-chai.jpg";
import postDiwali from "@/assets/post-diwali.jpg";

export const SAMPLE_ASSETS: Record<string, string> = {
  "asset:dp-ananya": dpAnanya,
  "asset:dp-rohan": dpRohan,
  "asset:dp-kavya": dpKavya,
  "asset:dp-vikram": dpVikram,
  "asset:cover-jaipur": coverJaipur,
  "asset:cover-varanasi": coverVaranasi,
  "asset:post-chai": postChai,
  "asset:post-diwali": postDiwali,
};

export const FEED_TABS = ["For You", "Hindi", "English", "Bhojpuri", "Punjabi", "Tamil", "Urdu","Shayari"] as const;
export type FeedTab = (typeof FEED_TABS)[number];

export const POST_CATEGORIES = ["Hindi", "English", "Bhojpuri","Punjabi", "Tamil", "Urdu","Shayari"] as const;
export type PostCategory = (typeof POST_CATEGORIES)[number];

export interface StatusTheme {
  id: string;
  label: string;
  className: string;
  canvasStops: [string, string];
  canvasText: string;
}

export const STATUS_THEMES: StatusTheme[] = [
  {
    id: "sunset-orange",
    label: "Saffron",
    className: "status-bg-sunset-orange",
    canvasStops: ["#EA580C", "#F59E0B"],
    canvasText: "#FFFFFF",
  },
  {
    id: "marigold",
    label: "Marigold",
    className: "status-bg-marigold",
    canvasStops: ["#F59E0B", "#FDE047"],
    canvasText: "#29180B",
  },
  {
    id: "royal-indigo",
    label: "Royal",
    className: "status-bg-royal-indigo",
    canvasStops: ["#3730A3", "#9333EA"],
    canvasText: "#FFFFFF",
  },
  {
    id: "emerald-teal",
    label: "Teal",
    className: "status-bg-emerald-teal",
    canvasStops: ["#0F766E", "#16A34A"],
    canvasText: "#FFFFFF",
  },
  {
    id: "rose-berry",
    label: "Rose",
    className: "status-bg-rose-berry",
    canvasStops: ["#BE123C", "#EC4899"],
    canvasText: "#FFFFFF",
  },
  {
    id: "midnight-gold",
    label: "Midnight",
    className: "status-bg-midnight-gold",
    canvasStops: ["#1E1B2E", "#5C3D2E"],
    canvasText: "#FEF3C7",
  },
];

export function getStatusTheme(bgStyle?: string | null): StatusTheme {
  return STATUS_THEMES.find((t) => t.id === bgStyle) ?? STATUS_THEMES[0]!;
}

export function formatCompactCount(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(value);
}
