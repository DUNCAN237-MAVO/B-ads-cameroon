"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiCreatePurchasePayment, apiGetEntitlements, apiGetMomoPaymentStatus, type PurchaseType, type SandboxPaymentResult } from "@/lib/api";

const products: Record<PurchaseType, { title: string; amount: string; detail: string }> = {
  EXPORT_SINGLE: { title: "1 HD ad export", amount: "1,000", detail: "Download one video without a B-ADS watermark." },
  EXPORT_PACK: { title: "3 HD ad exports", amount: "2,500", detail: "Use three watermark-free video exports." },
  PRO_SUBSCRIPTION: { title: "Pro monthly plan", amount: "5,000", detail: "Unlimited exports, all templates and AI script drafts for one month." },
  BUSINESS_SUBSCRIPTION: { title: "Business monthly plan", amount: "15,000", detail: "Everything in Pro, plus priority support and custom logo placement." },
  BOOST_1000: { title: "Reach boost · 1,000 people", amount: "5,000", detail: "Set a reach goal of 1,000 people for your approved ad." },
  BOOST_3000: { title: "Reach boost · 3,000 people", amount: "10,000", detail: "Set a reach goal of 3,000 people for your approved ad." },
};

function isPurchaseType(value: string | null): value is PurchaseType {
  return value !== null && Object.prototype.hasOwnProperty.call(products, value);
}

export default function CheckoutPage() {
  const [purchaseType, setPurchaseType] = useState<PurchaseType>("EXPORT_SINGLE");
  const [adId, setAdId] = useState<number | undefined>();
  const [phone, setPhone] = useState("");
  const [payment, setPayment] = useState<SandboxPaymentResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requestedType = params.get("purchase");
    if (isPurchaseType(requestedType)) setPurchaseType(requestedType);
    const requestedAd = Number(params.get("adId"));
    if (Number.isSafeInteger(requestedAd) && requestedAd > 0) setAdId(requestedAd);
  }, []);

  const product = products[purchaseType];

  const beginPayment = async () => {
    const token = window.localStorage.getItem("bads_access_token");
    if (!token) {
      setError("Log in as an Advertiser before making a payment.");
      return;
    }
    if ((purchaseType === "BOOST_1000" || purchaseType === "BOOST_3000") && !adId) {
      setError("Choose a specific ad from the feed or dashboard before boosting.");
      return;
    }
    if (!/^(?:\+?237)?6[0-9]{8}$/.test(phone.replace(/[\s()-]/g, ""))) {
      setError("Enter a valid Cameroon MTN number, for example +237 6XX XXX XXX.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      setPayment(await apiCreatePurchasePayment({
        purchaseType,
        phoneNumber: phone,
        idempotencyKey: crypto.randomUUID(),
        ...(adId ? { adId } : {}),
      }, token));
    } catch (paymentError) {
      setError(paymentError instanceof Error ? paymentError.message : "Could not start the MTN MoMo sandbox payment.");
    } finally {
      setBusy(false);
    }
  };

  const checkStatus = async () => {
    const token = window.localStorage.getItem("bads_access_token");
    if (!token || !payment) {
      setError("Log in again before checking this payment.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const current = await apiGetMomoPaymentStatus(payment.id, token);
      setPayment(current);
      if (current.status === "SUCCESSFUL" || current.status === "PAID") await apiGetEntitlements(token);
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "Could not check the payment status.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page-shell grid min-h-[72vh] place-items-center py-12">
      <section className="glass-card w-full max-w-xl rounded-3xl p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c5a3ff]">Secure sandbox checkout</p>
        <h1 className="mt-2 text-3xl font-semibold">Pay with MTN MoMo</h1>
        <p className="mt-2 text-sm leading-6 text-[#a4a198]">Payments stay in the MTN sandbox. No real money is charged.</p>
        <label className="mt-6 block text-sm">Choose a product
          <select className="field mt-2" value={purchaseType} disabled={Boolean(payment)} onChange={(event) => {
            const value = event.target.value;
            if (isPurchaseType(value)) setPurchaseType(value);
          }}>
            {Object.entries(products).map(([id, item]) => <option key={id} value={id}>{item.title} · {item.amount} FCFA</option>)}
          </select>
        </label>
        <div className="mt-4 rounded-2xl border border-[#c5a3ff]/20 bg-[#a979ee]/[0.07] p-4">
          <div className="flex items-center justify-between gap-3"><h2 className="font-semibold">{product.title}</h2><span className="font-semibold text-[#f0d48a]">{product.amount} FCFA</span></div>
          <p className="mt-2 text-sm text-[#a4a198]">{product.detail}</p>
          {(purchaseType === "BOOST_1000" || purchaseType === "BOOST_3000") && <p className="mt-2 text-xs text-[#8e8a80]">Reach is a campaign target and depends on ad approval, targeting and delivery.</p>}
        </div>
        <label className="mt-5 block text-sm">MTN MoMo number
          <input className="field mt-2" type="tel" value={phone} disabled={Boolean(payment)} onChange={(event) => setPhone(event.target.value)} placeholder="+237 6XX XXX XXX" />
        </label>
        {payment && <p className="mt-4 rounded-xl border border-white/10 bg-black/20 p-4 text-sm">Payment status: <strong className="text-[#f0d48a]">{payment.status}</strong><br />{payment.message}<br />Reference: {payment.sandboxReference}</p>}
        {error && <p role="alert" className="mt-4 rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-200">{error}</p>}
        {!payment ? (
          <button type="button" className="gold-button mt-5 w-full" disabled={busy} onClick={beginPayment}>{busy ? "Contacting MTN sandbox…" : `Pay ${product.amount} FCFA with MoMo`}</button>
        ) : (payment.status === "SUCCESSFUL" || payment.status === "PAID") ? (
          <div className="mt-5 grid gap-3 sm:grid-cols-2"><Link href="/dashboard/transactions" className="gold-button">View receipt</Link><Link href="/studio" className="outline-button">Back to Studio</Link></div>
        ) : (
          <button type="button" className="outline-button mt-5 w-full" disabled={busy} onClick={checkStatus}>{busy ? "Checking…" : "Check payment status"}</button>
        )}
        {!payment && <p className="mt-4 text-center text-xs text-[#8e8a80]">Your phone must be eligible for MTN’s sandbox test environment.</p>}
      </section>
    </div>
  );
}
