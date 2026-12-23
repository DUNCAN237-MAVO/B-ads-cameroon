"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiDownloadReceipt, apiGetMomoPaymentStatus, apiGetPayments, type PaymentHistoryItem } from "@/lib/api";

export default function TransactionsPage() {
  const [payments, setPayments] = useState<PaymentHistoryItem[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState<number | null>(null);
  const [checking, setChecking] = useState<number | null>(null);

  useEffect(() => {
    const token = window.localStorage.getItem("bads_access_token");
    if (!token) {
      setError("Log in to view your transaction history.");
      setLoading(false);
      return;
    }
    apiGetPayments(token).then(setPayments).catch((loadError: unknown) => {
      setError(loadError instanceof Error ? loadError.message : "Could not load transaction history.");
    }).finally(() => setLoading(false));
  }, []);

  const downloadReceipt = async (id: number) => {
    const token = window.localStorage.getItem("bads_access_token");
    if (!token) return setError("Log in again before downloading a receipt.");
    setDownloading(id);
    setError("");
    try {
      const blob = await apiDownloadReceipt(id, token);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `b-ads-receipt-${id}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : "Could not download the receipt.");
    } finally {
      setDownloading(null);
    }
  };

  const checkStatus = async (id: number) => {
    const token = window.localStorage.getItem("bads_access_token");
    if (!token) return setError("Log in again before checking payment status.");
    setChecking(id);
    setError("");
    try {
      const current = await apiGetMomoPaymentStatus(id, token);
      setPayments((items) => items.map((item) => item.id === id ? {
        ...item,
        ...current,
        transactionId: current.transactionId ?? item.transactionId,
        createdAt: current.createdAt ?? item.createdAt,
        productName: current.productName ?? item.productName,
      } : item));
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "Could not check the payment status.");
    } finally {
      setChecking(null);
    }
  };

  return (
    <div className="page-shell pb-16 pt-10 sm:pt-14">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#d8ad4c]">Account</p><h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Transaction history</h1><p className="mt-2 text-sm text-[#a4a198]">MTN MoMo sandbox transactions and downloadable receipts.</p></div>
        <Link href="/dashboard" className="outline-button">Back to Dashboard</Link>
      </div>
      {error && <p role="alert" className="mb-5 rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-200">{error}</p>}
      {loading ? <p className="text-sm text-[#a4a198]">Loading transactions…</p> : (
        <div className="space-y-3">
          {payments.map((payment) => (
            <article key={payment.id} className="glass-card flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-semibold">{payment.productName}</h2>
                <p className="mt-1 text-sm text-[#a4a198]">{new Date(payment.createdAt).toLocaleString()} · {payment.transactionId || payment.sandboxReference}</p>
                <p className="mt-1 text-xs text-[#8e8a80]">{payment.status} · MTN MoMo sandbox</p>
              </div>
              <div className="flex flex-wrap items-center gap-3"><span className="font-semibold text-[#f0d48a]">{payment.amount.toLocaleString("en-US")} FCFA</span>
                {payment.status === "PENDING" && <button type="button" className="outline-button min-h-10 px-3 text-xs" disabled={checking === payment.id} onClick={() => checkStatus(payment.id)}>{checking === payment.id ? "Checking…" : "Check status"}</button>}
                <button type="button" className="outline-button min-h-10 px-4 text-sm" disabled={downloading === payment.id || payment.status !== "SUCCESSFUL" && payment.status !== "PAID"} onClick={() => downloadReceipt(payment.id)}>{downloading === payment.id ? "Preparing…" : "Download PDF"}</button>
              </div>
            </article>
          ))}
          {payments.length === 0 && <p className="glass-card rounded-2xl p-8 text-center text-sm text-[#a4a198]">No payments found yet.</p>}
        </div>
      )}
    </div>
  );
}
