import Link from "next/link";

const plans = [
  { id: "FREE", name: "Free", price: "0", suffix: "always", summary: "Try the studio and publish your first idea.", features: ["1 watermarked ad export per month", "Create and save projects", "Starter templates"], action: "Start free", featured: false },
  { id: "PRO", name: "Pro", price: "5,000", suffix: "per month", summary: "More creative freedom for growing businesses.", features: ["Unlimited ad exports", "No B-ADS watermark", "All 12 templates", "AI script generator"], action: "Choose Pro", featured: true },
  { id: "BUSINESS", name: "Business", price: "15,000", suffix: "per month", summary: "Extra brand control and priority support.", features: ["Everything in Pro", "Priority support", "Custom logo on your ad"], action: "Choose Business", featured: false },
];

export default function PricingPage() {
  return (
    <div className="page-shell pb-20 pt-10 sm:pt-14">
      <div className="mx-auto mb-10 max-w-2xl text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#c5a3ff]">Simple pricing · FCFA</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">Create first. Grow when you’re ready.</h1>
        <p className="mt-4 text-sm leading-6 text-[#a4a198]">Sandbox payments only. No real money is charged while B-ADS is in sandbox mode.</p>
      </div>
      <div className="grid items-stretch gap-4 lg:grid-cols-3">
        {plans.map((plan) => (
          <section key={plan.id} className={`glass-card flex flex-col rounded-3xl p-6 sm:p-7 ${plan.featured ? "border-[#c5a3ff]/50 shadow-[0_0_40px_rgba(197,163,255,0.12)]" : ""}`}>
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">{plan.name}</h2>
              {plan.featured && <span className="rounded-full bg-[#c5a3ff]/15 px-3 py-1 text-xs text-[#d9c2ff]">Popular</span>}
            </div>
            <p className="mt-3 min-h-10 text-sm text-[#a4a198]">{plan.summary}</p>
            <p className="mt-6 text-4xl font-semibold text-[#f0d48a]">{plan.price}<span className="ml-2 text-sm font-medium text-[#a4a198]">FCFA</span></p>
            <p className="mt-1 text-xs text-[#8e8a80]">{plan.suffix}</p>
            <ul className="my-7 flex-1 space-y-3 text-sm text-[#d5d2ca]">
              {plan.features.map((feature) => <li key={feature} className="flex gap-2"><span className="text-[#c5a3ff]">✓</span>{feature}</li>)}
            </ul>
            <Link href={plan.id === "FREE" ? "/studio" : `/checkout?purchase=${plan.id === "PRO" ? "PRO_SUBSCRIPTION" : "BUSINESS_SUBSCRIPTION"}`} className={plan.featured ? "gold-button w-full" : "outline-button w-full"}>{plan.action}</Link>
          </section>
        ))}
      </div>
      <div className="glass-card mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center sm:p-6">
        <div><h2 className="font-semibold">Need one HD export?</h2><p className="mt-1 text-sm text-[#a4a198]">Get one watermark-free export for 1,000 FCFA or a 3-export pack for 2,500 FCFA.</p></div>
        <Link href="/studio?purchase=EXPORT" className="outline-button shrink-0">Export options</Link>
      </div>
    </div>
  );
}
