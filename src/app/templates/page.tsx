import Link from "next/link";
import { adTemplates } from "@/lib/studio";

export default function TemplatesPage() {
  return (
    <div className="page-shell pb-16 pt-10 sm:pt-14">
      <div className="mb-9 max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#c5a3ff]">B-ADS Studio</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-5xl">Templates made for your next idea.</h1>
        <p className="mt-4 text-sm leading-6 text-[#a4a198]">Start with a format for your business, then add your own photo, offer, location and WhatsApp details.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {adTemplates.map((template) => (
          <article key={template.id} className="glass-card group overflow-hidden rounded-3xl">
            <div className="relative flex aspect-[16/10] items-end overflow-hidden p-5" style={{ background: `radial-gradient(circle at 75% 22%, ${template.accent}88, transparent 38%), linear-gradient(145deg, #211c2b, #101012 70%)` }}>
              <div className="absolute right-6 top-2 text-[110px] font-black opacity-20 transition-transform duration-500 group-hover:scale-110" style={{ color: template.accent }}>{template.icon}</div>
              <div className="relative">
                <span className="rounded-full border border-white/20 bg-black/25 px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-white/80">{template.category} · 9:16</span>
                <p className="mt-3 text-2xl font-semibold">{template.title}</p>
              </div>
            </div>
            <div className="p-5">
              <p className="text-sm leading-6 text-[#a4a198]">{template.description}</p>
              <Link className="outline-button mt-5 w-full text-sm" href={`/studio?template=${template.id}`}>Use this template <span aria-hidden="true">→</span></Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
