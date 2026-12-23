"use client";

import AdCard from "@/components/AdCard";
import {
  apiCreateAd,
  apiCreateCampaign,
  apiCreateMomoPayment,
  apiGetMomoPaymentStatus,
  type CampaignResult,
  type SandboxPaymentResult,
} from "@/lib/api";
import { saveStoredAds, readStoredAds } from "@/lib/storage";
import type { Ad } from "@/lib/mockAds";
import { useEffect, useState, type FormEvent } from "react";

const WORKFLOW_STORAGE_KEY = "bads_create_ad_workflow";
const EDITOR_DRAFT_KEY = "bads_editor_ad_draft";

type CreateWorkflow = {
  adId: string;
  campaign: CampaignResult | null;
  idempotencyKey: string | null;
  payment: SandboxPaymentResult | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCampaign(value: unknown): value is CampaignResult {
  return isRecord(value)
    && typeof value.id === "number"
    && typeof value.name === "string"
    && typeof value.adId === "number"
    && typeof value.adHeadline === "string"
    && typeof value.budget === "number"
    && typeof value.status === "string";
}

function isSandboxPayment(value: unknown): value is SandboxPaymentResult {
  return isRecord(value)
    && typeof value.id === "number"
    && typeof value.campaignId === "number"
    && typeof value.amount === "number"
    && value.currency === "FCFA"
    && typeof value.provider === "string"
    && typeof value.status === "string"
    && typeof value.sandboxReference === "string"
    && typeof value.message === "string";
}

function readWorkflow(): CreateWorkflow | null {
  try {
    const stored = window.localStorage.getItem(WORKFLOW_STORAGE_KEY);
    if (!stored) return null;
    const value: unknown = JSON.parse(stored);
    if (!isRecord(value) || typeof value.adId !== "string") {
      console.error("Saved campaign workflow is invalid and was ignored.");
      return null;
    }

    const campaign = isCampaign(value.campaign) ? value.campaign : null;
    const payment = isSandboxPayment(value.payment) ? value.payment : null;

    return {
      adId: value.adId,
      campaign,
      idempotencyKey: typeof value.idempotencyKey === "string" ? value.idempotencyKey : null,
      payment,
    };
  } catch (error) {
    console.error("Could not read the saved campaign workflow.", error);
    return null;
  }
}

function saveWorkflow(workflow: CreateWorkflow): void {
  try {
    window.localStorage.setItem(WORKFLOW_STORAGE_KEY, JSON.stringify(workflow));
  } catch (error) {
    console.error("Could not save the campaign workflow.", error);
    throw new Error("Your browser could not save the campaign progress. Check available storage and try again.");
  }
}

const initialAd: Ad = {
  id: "preview",
  shopName: "Your business",
  headline: "Your headline goes here",
  description: "Tell customers what makes your business special.",
  image: "",
  city: "Buea",
  views: 0,
  clicks: 0,
  whatsappClicks: 0,
  budget: 5000,
  spent: 0,
  status: "Pending",
  whatsapp: "237",
  target: "All",
};

export default function CreateAdPage() {
  const [ad, setAd] = useState<Ad>(initialAd);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [remoteAd, setRemoteAd] = useState<Ad | null>(null);
  const [campaign, setCampaign] = useState<CampaignResult | null>(null);
  const [payment, setPayment] = useState<SandboxPaymentResult | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string | null>(null);
  const [checkingPayment, setCheckingPayment] = useState(false);
  const [momoNumber, setMomoNumber] = useState("");
  const [editorNotice, setEditorNotice] = useState("");

  useEffect(() => {
    const workflow = readWorkflow();
    if (workflow) {
      const savedAd = readStoredAds().find((item) => item.id === workflow.adId);
      if (!savedAd) return;
      setAd(savedAd);
      setRemoteAd(savedAd);
      setCampaign(workflow.campaign);
      setIdempotencyKey(workflow.idempotencyKey);
      setPayment(workflow.payment);
      setSuccess(workflow.payment !== null);
      return;
    }

    try {
      const storedDraft = window.localStorage.getItem(EDITOR_DRAFT_KEY);
      if (!storedDraft) return;
      const value: unknown = JSON.parse(storedDraft);
      if (!isRecord(value) || typeof value.shopName !== "string") {
        throw new Error("The editor handoff is not a valid ad draft.");
      }
      const shopName = value.shopName;
      const city = ["Buea", "Douala", "Yaounde", "All Cameroon"].includes(String(value.city))
        ? String(value.city)
        : "Buea";
      const target = ["All", "Men", "Women"].includes(String(value.target))
        ? String(value.target)
        : "All";
      const budget = [5000, 10000, 20000].includes(Number(value.budget))
        ? Number(value.budget)
        : 5000;
      setAd((current) => ({
        ...current,
        shopName,
        headline: typeof value.headline === "string" ? value.headline : current.headline,
        description: typeof value.description === "string" ? value.description : current.description,
        image: typeof value.image === "string" ? value.image : current.image,
        city,
        target,
        budget,
      }));
      setEditorNotice("Editor details loaded. Add a public media URL and complete the campaign form.");
      window.localStorage.removeItem(EDITOR_DRAFT_KEY);
    } catch (draftError) {
      console.error("Could not load the editor ad draft.", draftError);
      setError(draftError instanceof Error ? draftError.message : "Could not load the editor ad draft.");
    }
  }, []);

  const update = (key: keyof Ad, value: string | number) => {
    setAd((current) => ({ ...current, [key]: value }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    if (!/^(?:\+?237)?6[0-9]{8}$/.test(momoNumber.replace(/[\s()-]/g, ""))) {
      setError("Enter a valid Cameroon MTN MoMo number, for example +237 6XX XXX XXX.");
      setSubmitting(false);
      return;
    }

    try {
      const accessToken = window.localStorage.getItem("bads_access_token");
      if (!accessToken) {
        throw new Error("Log in or create an Advertiser account before starting a campaign.");
      }

      let savedAd = remoteAd;
      if (!savedAd) {
        savedAd = await apiCreateAd({
          shopName: ad.shopName,
          headline: ad.headline,
          description: ad.description,
          image: ad.image,
          city: ad.city,
          target: ad.target,
          whatsapp: ad.whatsapp,
          budget: ad.budget,
        }, accessToken);
        setRemoteAd(savedAd);
      }
      const localAds = readStoredAds().filter((item) => item.id !== savedAd?.id);
      saveStoredAds([savedAd, ...localAds]);
      setAd(savedAd);
      saveWorkflow({
        adId: savedAd.id,
        campaign,
        idempotencyKey,
        payment,
      });

      let savedCampaign = campaign;
      if (!savedCampaign) {
        const adId = Number(savedAd.id);
        if (!Number.isSafeInteger(adId)) throw new Error("The API returned an invalid ad identifier.");
        savedCampaign = await apiCreateCampaign({
          name: savedAd.shopName,
          adId,
          budget: savedAd.budget,
        }, accessToken);
        setCampaign(savedCampaign);
        saveWorkflow({
          adId: savedAd.id,
          campaign: savedCampaign,
          idempotencyKey,
          payment,
        });
      }

      const key = idempotencyKey ?? crypto.randomUUID();
      if (!idempotencyKey) setIdempotencyKey(key);
      saveWorkflow({
        adId: savedAd.id,
        campaign: savedCampaign,
        idempotencyKey: key,
        payment,
      });
      const result = await apiCreateMomoPayment({
        campaignId: savedCampaign.id,
        amount: savedCampaign.budget,
        phoneNumber: momoNumber,
        idempotencyKey: key,
      }, accessToken);
      setPayment(result);
      const nextKey = result.status === "FAILED" ? null : key;
      setIdempotencyKey(nextKey);
      saveWorkflow({
        adId: savedAd.id,
        campaign: savedCampaign,
        idempotencyKey: nextKey,
        payment: result,
      });
      setSuccess(true);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not start this campaign. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const checkPaymentStatus = async () => {
    if (!payment) return;
    const accessToken = window.localStorage.getItem("bads_access_token");
    if (!accessToken) {
      setError("Your login session is missing. Log in again to check payment status.");
      return;
    }
    setCheckingPayment(true);
    setError("");
    try {
      const updatedPayment = await apiGetMomoPaymentStatus(payment.id, accessToken);
      setPayment(updatedPayment);
      const nextKey = updatedPayment.status === "FAILED" ? null : idempotencyKey;
      setIdempotencyKey(nextKey);
      if (remoteAd) {
        saveWorkflow({
          adId: remoteAd.id,
          campaign,
          idempotencyKey: nextKey,
          payment: updatedPayment,
        });
      }
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "Could not check the payment status.");
    } finally {
      setCheckingPayment(false);
    }
  };

  const startAnotherAd = () => {
    try {
      window.localStorage.removeItem(WORKFLOW_STORAGE_KEY);
    } catch (storageError) {
      console.error("Could not clear the completed campaign workflow.", storageError);
    }
    setSuccess(false);
    setAd(initialAd);
    setRemoteAd(null);
    setCampaign(null);
    setPayment(null);
    setIdempotencyKey(null);
    setError("");
  };

  return (
    <div className="page-shell pb-16 pt-10 sm:pt-14">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#d8ad4c]">Campaign setup</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Create your ad</h1>
        <p className="mt-2 text-sm text-[#a4a198]">Build a local campaign for customers across Cameroon.</p>
        {editorNotice && <p role="status" className="mt-3 rounded-xl border border-[#d8ad4c]/25 bg-[#d8ad4c]/[0.06] p-3 text-sm text-[#f0d48a]">{editorNotice}</p>}
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[1fr_0.85fr]">
        <form onSubmit={submit} className="glass-card space-y-5 rounded-2xl p-5 sm:p-7">
          <label className="block">
            <span className="mb-2 block text-sm font-medium">Shop name</span>
            <input className="field" required maxLength={70} disabled={Boolean(remoteAd)} value={ad.shopName === "Your business" ? "" : ad.shopName} placeholder="e.g. Naya Boutique" onChange={(event) => update("shopName", event.target.value)} />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium">Headline</span>
            <input className="field" required maxLength={100} disabled={Boolean(remoteAd)} value={ad.headline === "Your headline goes here" ? "" : ad.headline} placeholder="A short headline customers remember" onChange={(event) => update("headline", event.target.value)} />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium">Description</span>
            <textarea className="field min-h-28 resize-y" required maxLength={500} disabled={Boolean(remoteAd)} value={ad.description === "Tell customers what makes your business special." ? "" : ad.description} placeholder="Tell people about your offer, product or service" onChange={(event) => update("description", event.target.value)} />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium">Photo or video URL</span>
            <input className="field" type="url" disabled={Boolean(remoteAd)} value={ad.image} placeholder="https://example.com/your-photo.jpg" onChange={(event) => update("image", event.target.value)} />
            <span className="mt-1.5 block text-xs text-[#87847b]">Paste a public image or video link for this preview.</span>
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium">WhatsApp number</span>
            <input className="field" type="tel" required minLength={8} maxLength={20} disabled={Boolean(remoteAd)} value={ad.whatsapp === "237" ? "" : ad.whatsapp} placeholder="+237 6XX XXX XXX" onChange={(event) => update("whatsapp", event.target.value)} />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium">MTN MoMo payment number</span>
            <input className="field" type="tel" required minLength={8} maxLength={20} value={momoNumber} placeholder="+237 6XX XXX XXX" onChange={(event) => setMomoNumber(event.target.value)} />
            <span className="mt-1.5 block text-xs text-[#87847b]">The sandbox payment request is sent to this number; it can differ from your WhatsApp contact.</span>
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm font-medium">Target city</span>
              <select className="field" disabled={Boolean(remoteAd)} value={ad.city} onChange={(event) => update("city", event.target.value)}>
                <option>Buea</option><option>Douala</option><option>Yaounde</option><option>All Cameroon</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium">Audience</span>
              <select className="field" disabled={Boolean(remoteAd)} value={ad.target} onChange={(event) => update("target", event.target.value)}>
                <option>All</option><option>Men</option><option>Women</option>
              </select>
            </label>
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Campaign budget</legend>
            <div className="grid grid-cols-3 gap-2">
              {[5000, 10000, 20000].map((budget) => (
                <button
                  type="button"
                  key={budget}
                  disabled={Boolean(remoteAd)}
                  onClick={() => update("budget", budget)}
                  aria-pressed={ad.budget === budget}
                  className={`rounded-xl border px-2 py-3 text-center text-sm transition ${
                    ad.budget === budget ? "border-[#d8ad4c] bg-[#d8ad4c]/10 text-[#f0d48a]" : "border-white/10 text-[#bdbab1] hover:border-white/25"
                  }`}
                >
                  {budget.toLocaleString("en-US")} <span className="block pt-1 text-[10px]">FCFA</span>
                </button>
              ))}
            </div>
          </fieldset>
          {error && <p role="alert" className="rounded-xl border border-[#d8ad4c]/30 bg-[#d8ad4c]/[0.06] p-3 text-sm text-[#f0d48a]">{error}</p>}
          <button type="submit" className="gold-button w-full" disabled={submitting || Boolean(payment && payment.status === "PENDING")}>
            {submitting ? "Contacting B-ADS..." : `Pay with MoMo sandbox · ${ad.budget.toLocaleString("en-US")} FCFA`}
          </button>
          <p className="text-center text-xs leading-5 text-[#87847b]">Sandbox only. No live money is charged. You must approve the request on your MoMo phone.</p>
        </form>

        <aside className="lg:sticky lg:top-24">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Live ad preview</h2>
            <span className="text-xs text-[#a4a198]">Sponsored placement</span>
          </div>
          <AdCard ad={ad} />
          <p className="mt-3 text-center text-xs text-[#87847b]">Your ad may appear differently across devices.</p>
        </aside>
      </div>

      {success && payment && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-black/75 p-4" role="dialog" aria-modal="true" aria-labelledby="success-title">
          <div className="glass-card w-full max-w-md rounded-3xl p-7 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#d8ad4c]/15 text-2xl text-[#f0d48a]">✓</div>
            <h2 id="success-title" className="mt-5 text-2xl font-semibold">MoMo sandbox request</h2>
            <p className="mt-3 text-sm leading-6 text-[#bdbab1]">{payment.message}</p>
            <p className="mt-4 rounded-xl border border-white/10 bg-black/20 p-3 text-xs text-[#a4a198]">
              Status: <span className="font-semibold text-[#f0d48a]">{payment.status}</span><br />
              Reference: <span className="break-all">{payment.sandboxReference}</span>
            </p>
            {error && <p role="alert" className="mt-3 text-sm text-[#f0d48a]">{error}</p>}
            <button type="button" className="outline-button mt-5 w-full" onClick={checkPaymentStatus} disabled={checkingPayment || payment.status === "PAID" || payment.status === "FAILED"}>
              {checkingPayment ? "Checking..." : "Check payment status"}
            </button>
            {payment.status === "FAILED" && (
              <button
                type="button"
                className="outline-button mt-3 w-full"
                onClick={() => { setIdempotencyKey(null); setPayment(null); setSuccess(false); }}
              >
                Retry sandbox payment
              </button>
            )}
            <button type="button" className="gold-button mt-3 w-full" onClick={startAnotherAd}>Create another ad</button>
          </div>
        </div>
      )}
    </div>
  );
}
