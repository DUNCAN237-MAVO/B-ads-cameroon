"use client";

import AdCard from "@/components/AdCard";
import type { Ad, AdStatus } from "@/lib/mockAds";
import { useEffect, useState } from "react";
import { apiGetAdminAds, apiReviewAd } from "@/lib/api";

export default function AdminPage() {
  const [ads, setAds] = useState<Ad[]>([]);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [busyAd, setBusyAd] = useState<string | null>(null);

  useEffect(() => {
    const token = window.localStorage.getItem("bads_access_token");
    if (!token) {
      setMessage("Log in with an Admin account to review ads.");
      return;
    }
    apiGetAdminAds(token).then(setAds).catch((error: unknown) => {
      setMessage(error instanceof Error ? error.message : "Could not load ads for review.");
    });
  }, []);

  const updateStatus = async (id: string, status: AdStatus, rejectionReason?: string) => {
    setMessage("");
    const token = window.localStorage.getItem("bads_access_token");
    if (!token) {
      setMessage("Your login session is missing. Log in with an Admin account.");
      return;
    }
    setBusyAd(id);
    try {
      const reviewed = await apiReviewAd(id, status === "Active" ? "approve" : "reject", token, rejectionReason);
      setAds((current) => current.map((ad) => ad.id === id ? reviewed : ad));
      setRejecting(null);
      setReason("");
      setMessage(status === "Rejected" ? `Ad rejected: ${rejectionReason}` : "Ad approved and marked active.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update this ad.");
    } finally {
      setBusyAd(null);
    }
  };

  return (
    <div className="page-shell pb-16 pt-10 sm:pt-14">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#d8ad4c]">Platform operations</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Ad review</h1>
        <p className="mt-2 text-sm text-[#a4a198]">Review campaign submissions before they go live.</p>
      </div>

      {message && <p role="status" className="mb-5 rounded-xl border border-[#d8ad4c]/25 bg-[#d8ad4c]/[0.06] p-3 text-sm text-[#f0d48a]">{message}</p>}
      <div className="space-y-5">
        {ads.map((ad) => (
          <section key={ad.id} className="glass-card grid gap-5 rounded-2xl p-4 sm:p-5 md:grid-cols-[minmax(240px,0.8fr)_1.2fr]">
            <AdCard ad={ad} compact />
            <div className="flex flex-col justify-between gap-5 py-1">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">{ad.shopName}</h2>
                    <p className="mt-1 text-sm text-[#a4a198]">{ad.city} · {ad.budget.toLocaleString("en-US")} FCFA budget</p>
                  </div>
                  <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-[#e2dfd7]">{ad.status}</span>
                </div>
                <p className="mt-4 text-sm leading-6 text-[#bdbab1]">{ad.description}</p>
              </div>
              {rejecting === ad.id ? (
                <div className="space-y-3 rounded-xl border border-[#d8ad4c]/20 bg-[#d8ad4c]/[0.04] p-4">
                  <label className="block text-sm font-medium" htmlFor={`reason-${ad.id}`}>Reason for rejection</label>
                  <textarea id={`reason-${ad.id}`} className="field min-h-20 resize-y" required maxLength={300} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Explain what needs to change" />
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="rounded-full border border-[#d8ad4c]/40 px-4 py-2 text-sm text-[#f0d48a] hover:bg-[#d8ad4c]/10" disabled={!reason.trim() || busyAd === ad.id} onClick={() => updateStatus(ad.id, "Rejected", reason.trim())}>{busyAd === ad.id ? "Saving…" : "Confirm rejection"}</button>
                    <button type="button" className="outline-button min-h-9 px-4 py-2 text-sm" onClick={() => { setRejecting(null); setReason(""); }}>Cancel</button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="gold-button min-h-10 px-4 text-sm" disabled={busyAd === ad.id} onClick={() => updateStatus(ad.id, "Active")}>{busyAd === ad.id ? "Saving…" : "Approve ad"}</button>
                  <button type="button" className="outline-button min-h-10 px-4 text-sm" onClick={() => { setRejecting(ad.id); setReason(""); }}>Reject</button>
                </div>
              )}
            </div>
          </section>
        ))}
      </div>
      {ads.length === 0 && (
        <p className="glass-card rounded-2xl p-8 text-center text-sm text-[#a4a198]">
          There are no locally submitted ads to review.
        </p>
      )}
    </div>
  );
}
