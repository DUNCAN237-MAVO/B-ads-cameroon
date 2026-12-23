"use client";

import type { Ad } from "@/lib/mockAds";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import SocialActions from "@/components/SocialActions";

type AdCardProps = {
  ad: Ad;
  compact?: boolean;
  showBoost?: boolean;
};

export default function AdCard({ ad, compact = false, showBoost = false }: AdCardProps) {
  const [showShop, setShowShop] = useState(false);
  const mediaIsVideo = /\.(mp4|webm|ogg)(\?.*)?$/i.test(ad.image);
  const imageIsOptimizable = (() => {
    try {
      const url = new URL(ad.image);
      return url.protocol === "https:" && [
        "images.unsplash.com",
        "images.pexels.com",
        "res.cloudinary.com",
      ].includes(url.hostname);
    } catch {
      return false;
    }
  })();
  const whatsappNumber = ad.whatsapp.replace(/\D/g, "");
  const hasWhatsappNumber = /^(?:237)?6[0-9]{8}$/.test(whatsappNumber);
  const whatsappHref = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    `Hi ${ad.shopName}, I saw your ad on B-ADS Cameroon.`,
  )}`;

  return (
    <article id={`ad-${encodeURIComponent(ad.id)}`} className="glass-card overflow-hidden rounded-2xl">
      <div className="flex items-center justify-between gap-3 px-4 py-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#d8ad4c]/40 bg-[#d8ad4c]/10 font-bold text-[#f0d48a]">
            {ad.shopName.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate font-semibold text-[#f8f6f0]">{ad.shopName}</p>
            <p className="text-xs text-[#b5a16d]">
              {ad.isDemo ? `Sample listing · ${ad.location ?? ad.city}` : `Sponsored · ${ad.city}`}
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-full border border-[#d8ad4c]/20 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#f0d48a]">
          {ad.isDemo ? "Demo" : "Promoted"}
        </span>
      </div>

      {ad.image && (
        <div className={`relative overflow-hidden bg-black/30 ${compact ? "aspect-[16/9]" : "aspect-[4/3] sm:aspect-[16/10]"}`}>
          {mediaIsVideo ? (
            <video src={ad.image} controls playsInline preload="none" className="h-full w-full object-cover" />
          ) : imageIsOptimizable ? (
            <Image
              src={ad.image}
              alt={`${ad.shopName} promotion`}
              fill
              sizes={compact ? "(max-width: 680px) 100vw, 360px" : "(max-width: 680px) 100vw, 680px"}
              className="object-cover"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={ad.image} alt={`${ad.shopName} promotion`} loading="lazy" decoding="async" className="h-full w-full object-cover" />
          )}
        </div>
      )}

      <div className="px-4 pb-4 pt-4 sm:px-5">
        <h2 className="text-lg font-semibold leading-snug text-white">{ad.headline}</h2>
        {!compact && <p className="mt-2 text-sm leading-6 text-[#bdbab1]">{ad.description}</p>}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm text-[#a4a198]">
            {ad.location ? `${ad.location} · ${ad.city}, Cameroon` : ad.city === "All Cameroon" ? ad.city : `${ad.city}, Cameroon`}
          </span>
          <span className="font-semibold text-[#f0d48a]">
            {ad.productPrice !== undefined
              ? `From ${ad.productPrice.toLocaleString("en-US")} FCFA`
              : `Campaign budget ${ad.budget.toLocaleString("en-US")} FCFA`}
          </span>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.08] pt-3">
          {ad.isDemo || !hasWhatsappNumber ? (
            <span className="rounded-xl bg-white/[0.06] px-3 py-2.5 text-xs text-[#a4a198]">
              {ad.isDemo ? "Demo listing · contact not verified" : "Add a valid Cameroon WhatsApp number to enable chat"}
            </span>
          ) : (
            <a href={whatsappHref} target="_blank" rel="noreferrer" className="rounded-xl bg-[#d8ad4c] px-3 py-2.5 text-center text-sm font-bold text-[#17130a] transition hover:brightness-110">
              Chat on WhatsApp
            </a>
          )}
          <button type="button" onClick={() => setShowShop(true)} className="rounded-xl border border-white/10 px-3 py-2.5 text-sm text-[#e4e1d9] transition hover:border-[#d8ad4c]/50">
            View Shop
          </button>
        </div>
        {showBoost && !ad.isDemo && (
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href={`/checkout?purchase=BOOST_1000&adId=${encodeURIComponent(ad.id)}`} className="rounded-full border border-[#c5a3ff]/30 px-3 py-1.5 text-xs text-[#d9c2ff] hover:bg-[#a979ee]/10">Boost · 1,000 people · 5,000 FCFA</Link>
            <Link href={`/checkout?purchase=BOOST_3000&adId=${encodeURIComponent(ad.id)}`} className="rounded-full border border-[#c5a3ff]/30 px-3 py-1.5 text-xs text-[#d9c2ff] hover:bg-[#a979ee]/10">Boost · 3,000 people · 10,000 FCFA</Link>
          </div>
        )}
        <SocialActions id={`ad-${ad.id}`} name={ad.shopName} shareUrl={`ad-${ad.id}`} />
      </div>

      {showShop && <div className="fixed inset-0 z-[70] grid place-items-center bg-black/80 p-4" role="dialog" aria-modal="true" aria-labelledby={`shop-title-${ad.id}`}>
        <section className="glass-card w-full max-w-md rounded-3xl p-6">
          <div className="flex items-start justify-between gap-4">
            <div><p className="text-xs uppercase tracking-[0.18em] text-[#d8ad4c]">Shop profile</p><h2 id={`shop-title-${ad.id}`} className="mt-2 text-2xl font-semibold">{ad.shopName}</h2></div>
            <button type="button" aria-label="Close shop profile" className="text-2xl text-[#bdbab1]" onClick={() => setShowShop(false)}>×</button>
          </div>
          <p className="mt-3 text-sm text-[#bdbab1]">{ad.description}</p>
          <p className="mt-3 text-sm text-[#f0d48a]">{ad.location ? `${ad.location} · ` : ""}{ad.city}, Cameroon</p>
          {ad.isDemo || !hasWhatsappNumber
            ? <p className="mt-5 rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-[#a4a198]">{ad.isDemo ? "This illustrative demo listing has no verified shop contact." : "Add a valid Cameroon WhatsApp number to enable customer contact."}</p>
            : <a className="gold-button mt-5 w-full" href={whatsappHref} target="_blank" rel="noreferrer">Chat with this shop on WhatsApp</a>}
        </section>
      </div>}
    </article>
  );
}
