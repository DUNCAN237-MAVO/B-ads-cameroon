"use client";

import AdCard from "@/components/AdCard";
import InstallAppButton from "@/components/InstallAppButton";
import type { Ad } from "@/lib/mockAds";
import { readStoredAds } from "@/lib/storage";
import { apiGetAdminMetrics, apiGetEntitlements, apiGetMyAds, type AdminMetrics, type Entitlements } from "@/lib/api";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass-card rounded-2xl p-5 sm:p-6">
      <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#a4a198]">{label}</p>
      <p className="mt-3 text-2xl font-semibold text-[#f0d48a] sm:text-3xl">{value}</p>
    </div>
  );
}

export default function DashboardPage() {
  const [ads, setAds] = useState<Ad[]>([]);
  const [adminMetrics, setAdminMetrics] = useState<AdminMetrics | null>(null);
  const [plan, setPlan] = useState<Entitlements["plan"]>("FREE");
  const [loadError, setLoadError] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  useEffect(() => {
    const stored = readStoredAds().filter((ad) => !ad.isDemo);
    setAds(stored);
    const token = window.localStorage.getItem("bads_access_token");
    const userText = window.localStorage.getItem("bads_user");
    if (!token) return;
    apiGetMyAds(token).then((remoteAds) => {
      setAds(remoteAds);
    }).catch((error: unknown) => setLoadError(error instanceof Error ? error.message : "Could not load your ads."));
    apiGetEntitlements(token).then((value) => setPlan(value.plan)).catch((error: unknown) => setLoadError(error instanceof Error ? error.message : "Could not load your plan."));
    if (userText) {
      try {
        const user: unknown = JSON.parse(userText);
        if (typeof user === "object" && user !== null && "role" in user && user.role === "ADMIN") {
          apiGetAdminMetrics(token).then(setAdminMetrics).catch((error: unknown) => setLoadError(error instanceof Error ? error.message : "Could not load admin metrics."));
        }
      } catch (error) {
        console.error("Could not read the saved account role.", error);
      }
    }
  }, []);

  const totals = useMemo(
    () => ads.reduce(
      (result, ad) => ({
        spent: result.spent + ad.spent,
        views: result.views + ad.views,
        clicks: result.clicks + ad.clicks,
      }),
      { spent: 0, views: 0, clicks: 0 },
    ),
    [ads],
  );

  return (
    <div className="page-shell pb-16 pt-10 sm:pt-14">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#d8ad4c]">Your workspace · {plan} plan</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Advertiser dashboard</h1>
          <p className="mt-2 text-sm text-[#a4a198]">A clear view of your ads, studio projects and account.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <InstallAppButton className="gold-button min-h-10 px-4 text-sm" />
          <Link href="/editor" className="purple-button min-h-10 px-4 text-sm">Create New Ad</Link>
          <Link href="/pricing" className="outline-button min-h-10 px-4 text-sm">Upgrade Plan</Link>
        </div>
      </div>

      {adminMetrics && (
        <section className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Admin revenue overview">
          <Metric label="Platform revenue" value={`${adminMetrics.totalRevenue.toLocaleString("en-US")} FCFA`} />
          <Metric label="Total users" value={adminMetrics.totalUsers.toLocaleString("en-US")} />
          <Metric label="Paid exports" value={adminMetrics.totalPaidExports.toLocaleString("en-US")} />
          <Metric label="Subscriptions" value={adminMetrics.totalSubscriptions.toLocaleString("en-US")} />
        </section>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <Metric label="Total spent" value={`${totals.spent.toLocaleString("en-US")} FCFA`} />
        <Metric label="Total views" value={totals.views.toLocaleString("en-US")} />
        <Metric label="Total clicks" value={totals.clicks.toLocaleString("en-US")} />
      </div>

      <div className="mb-4 mt-10 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Your ads</h2>
          <p className="mt-1 text-sm text-[#a4a198]">Performance and budget status by campaign.</p>
        </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/dashboard/transactions" className="text-sm text-[#d9c2ff] hover:text-white">Transaction history</Link>
            <span className="text-sm text-[#a4a198]">{ads.length} campaigns</span>
          </div>
      </div>
      {loadError && <p role="alert" className="mb-4 rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-200">{loadError}</p>}
      {actionNotice && <p role="status" className="mb-4 rounded-xl border border-[#d8ad4c]/25 bg-[#d8ad4c]/[0.06] p-3 text-sm text-[#f0d48a]">{actionNotice}</p>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {ads.map((ad) => {
          const remaining = Math.max(0, ad.budget - ad.spent);
          const progress = Math.min(100, (ad.spent / Math.max(ad.budget, 1)) * 100);
          const statusClass =
            ad.status === "Active" ? "text-white bg-white/[0.08]" : "text-[#f0d48a] bg-[#d8ad4c]/10";
          return (
            <div key={ad.id} className="glass-card overflow-hidden rounded-2xl">
              <AdCard ad={ad} compact showBoost />
              <div className="px-4 pb-4 sm:px-5">
                <div className="flex items-center justify-between gap-2">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusClass}`}>{ad.status}</span>
                  <span className="text-xs text-[#a4a198]">Budget {ad.budget.toLocaleString("en-US")} FCFA</span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-y-3 text-sm">
                  <span className="text-[#a4a198]">Views</span><span className="text-right font-medium">{ad.views.toLocaleString("en-US")}</span>
                  <span className="text-[#a4a198]">Clicks</span><span className="text-right font-medium">{ad.clicks.toLocaleString("en-US")}</span>
                  <span className="text-[#a4a198]">WhatsApp clicks</span><span className="text-right font-medium">{ad.whatsappClicks.toLocaleString("en-US")}</span>
                  <span className="text-[#a4a198]">Spent</span><span className="text-right font-medium">{ad.spent.toLocaleString("en-US")} FCFA</span>
                  <span className="text-[#a4a198]">Remaining</span><span className="text-right font-medium text-[#f0d48a]">{remaining.toLocaleString("en-US")} FCFA</span>
                </div>
                <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10" aria-label={`${Math.round(progress)}% of budget spent`}>
                  <div className="h-full rounded-full bg-[#d8ad4c]" style={{ width: `${progress}%` }} />
                </div>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-white/[0.08] pt-3">
                  <button type="button" className="outline-button min-h-9 px-3 text-xs" onClick={() => setActionNotice(`Edit for “${ad.shopName}” is coming soon.`)}>Edit Ad · Coming Soon</button>
                  <button type="button" className="outline-button min-h-9 px-3 text-xs" onClick={() => setActionNotice(`${ad.shopName}: ${ad.views.toLocaleString("en-US")} views, ${ad.clicks.toLocaleString("en-US")} clicks, ${ad.whatsappClicks.toLocaleString("en-US")} WhatsApp clicks.`)}>View Stats</button>
                  <button type="button" className="outline-button min-h-9 px-3 text-xs text-[#bdbab1]" onClick={() => setActionNotice(`Delete for “${ad.shopName}” is coming soon. This ad has not been changed.`)}>Delete Ad · Coming Soon</button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {ads.length === 0 && (
        <p className="glass-card mt-5 rounded-2xl p-8 text-center text-sm text-[#a4a198]">
          You have not created any campaigns yet.
        </p>
      )}
    </div>
  );
}
