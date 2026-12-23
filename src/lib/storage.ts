import { ADS_STORAGE_KEY, type Ad } from "@/lib/mockAds";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isAd(value: unknown): value is Ad {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.shopName === "string" &&
    typeof value.headline === "string" &&
    typeof value.description === "string" &&
    typeof value.image === "string" &&
    typeof value.city === "string" &&
    typeof value.views === "number" &&
    typeof value.clicks === "number" &&
    typeof value.whatsappClicks === "number" &&
    typeof value.budget === "number" &&
    typeof value.spent === "number" &&
    typeof value.whatsapp === "string" &&
    typeof value.target === "string" &&
    (value.status === "Active" || value.status === "Pending" || value.status === "Rejected")
  );
}

export function readStoredAds(): Ad[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = window.localStorage.getItem(ADS_STORAGE_KEY);
    if (!stored) return [];
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) {
      console.error("Saved ads data has an unexpected format; ignoring it.");
      return [];
    }
    const ads = parsed.filter(isAd);
    if (ads.length !== parsed.length) {
      console.error("Some saved ads have an unexpected format and were ignored.");
    }
    return ads;
  } catch (error) {
    console.error("Could not read saved ads from local storage.", error);
    return [];
  }
}

export function saveStoredAds(ads: Ad[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ADS_STORAGE_KEY, JSON.stringify(ads));
  } catch (error) {
    console.error("Could not save ads to local storage.", error);
    throw new Error("Your browser could not save this ad. Please check available storage and try again.");
  }
}
