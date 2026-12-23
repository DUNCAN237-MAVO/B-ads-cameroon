"use client";

import AdCard from "@/components/AdCard";
import { apiGetAds } from "@/lib/api";
import { mockAds, type Ad } from "@/lib/mockAds";
import { useEffect, useState } from "react";

const cities = ["All", "Buea", "Douala", "Yaounde", "Bamenda", "Limbe"];
const communityPosts = [
  {
    id: "community-buea",
    city: "Buea",
    name: "Cameroon Small Business Network",
    message: "Local makers and business owners: share what you are building this week. Let's support one another.",
    time: "Today",
  },
  {
    id: "community-douala",
    city: "Douala",
    name: "Made in Cameroon",
    message: "Discover and support the people creating great products right here in our communities.",
    time: "Yesterday",
  },
];

export default function FeedPage() {
  const [city, setCity] = useState("All");
  const [ads, setAds] = useState<Ad[]>(mockAds);
  const [apiError, setApiError] = useState("");

  useEffect(() => {
    let active = true;
    apiGetAds().then((items) => {
      if (!active) return;
      const seenIds = new Set<string>();
      const mergedAds = [...items, ...mockAds].filter((ad) => {
        if (seenIds.has(ad.id)) return false;
        seenIds.add(ad.id);
        return true;
      });
      setAds(mergedAds);
    }).catch((error: unknown) => {
      if (!active) return;
      setApiError(error instanceof Error ? error.message : "Could not load ads from the API.");
    });
    return () => {
      active = false;
    };
  }, []);

  const filteredAds = city === "All" ? ads : ads.filter((ad) => ad.city === city);
  const filteredPosts = city === "All" ? communityPosts : communityPosts.filter((post) => post.city === city);
  const feedItems = [
    { type: "post" as const, id: "community-start", city: "All" },
    ...filteredAds.map((ad) => ({ type: "ad" as const, id: ad.id, ad })),
    ...filteredPosts.map((post) => ({ type: "post" as const, id: post.id, post })),
  ];

  return (
    <div className="page-shell pb-16 pt-10 sm:pt-14">
      <div className="mx-auto max-w-[680px]">
        <div className="mb-7">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#d8ad4c]">The local marketplace</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Discover Cameroon</h1>
          <p className="mt-2 text-sm text-[#a4a198]">Local stories, businesses and offers worth a closer look.</p>
          <p className="mt-2 text-xs text-[#87847b]">Demo directory: sample shop names, indicative prices and Unsplash stock photos; listings are illustrative, not verified offers.</p>
        </div>

        <div className="glass-card mb-5 flex flex-wrap gap-2 rounded-2xl p-3" aria-label="Filter by city">
          {cities.map((item) => (
            <button
              type="button"
              key={item}
              onClick={() => setCity(item)}
              aria-pressed={city === item}
              className={`rounded-full px-4 py-2 text-sm transition ${
                city === item ? "bg-[#d8ad4c] font-semibold text-[#17130a]" : "text-[#c2c0b9] hover:bg-white/[0.06]"
              }`}
            >
              {item === "All" ? "All Cameroon" : item}
            </button>
          ))}
        </div>

        {apiError && (
          <p role="alert" className="mb-5 rounded-xl border border-[#d8ad4c]/30 bg-[#d8ad4c]/[0.06] p-3 text-sm text-[#f0d48a]">
            Ads API error: {apiError}
          </p>
        )}

        <div className="space-y-5">
          {feedItems.map((item) => {
            if (item.type === "ad") return <AdCard key={item.id} ad={item.ad} showBoost />;
            if (item.id === "community-start") {
              return (
                <article key={item.id} className="glass-card rounded-2xl p-5 sm:p-6">
                  <div className="flex items-center gap-3">
                    <div className="grid h-10 w-10 place-items-center rounded-full bg-white/[0.08] font-semibold text-[#f0d48a]">B</div>
                    <div>
                      <p className="font-semibold">B-ADS Cameroon Community</p>
                      <p className="text-xs text-[#a4a198]">Community post · Today</p>
                    </div>
                  </div>
                  <p className="mt-4 text-sm leading-6 text-[#d6d3cb]">
                    Welcome to the local business community. Find neighbourhood favourites and meet the people behind them.
                  </p>
                  <div className="mt-4 flex items-center gap-2 border-t border-white/[0.08] pt-3 text-xs text-[#a4a198]">
                    <span className="text-[#d8ad4c]">●</span> Community · Cameroon
                  </div>
                </article>
              );
            }
            const post = "post" in item ? item.post : undefined;
            if (!post) return null;
            return (
              <article key={post.id} className="glass-card rounded-2xl p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-white/[0.05] font-semibold text-[#f0d48a]">
                      {post.name.slice(0, 1)}
                    </div>
                    <div>
                      <p className="font-semibold">{post.name}</p>
                      <p className="text-xs text-[#a4a198]">{post.time} · {post.city}, Cameroon</p>
                    </div>
                  </div>
                  <span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] uppercase tracking-wider text-[#a4a198]">Community</span>
                </div>
                <p className="mt-4 text-sm leading-6 text-[#d6d3cb]">{post.message}</p>
                <button type="button" className="mt-4 border-t border-white/[0.08] pt-3 text-sm text-[#bdbab1] hover:text-[#f0d48a]">
                  ♡ Like
                </button>
              </article>
            );
          })}
        </div>
        {filteredAds.length === 0 && filteredPosts.length === 0 && city !== "All" && (
          <p className="glass-card rounded-2xl p-8 text-center text-sm text-[#a4a198]">No posts in this city yet.</p>
        )}
      </div>
    </div>
  );
}
