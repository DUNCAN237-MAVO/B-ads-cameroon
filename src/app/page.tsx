"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import InstallAppButton from "@/components/InstallAppButton";

const steps = [
  { number: "01", title: "Create your ad", text: "Tell Cameroon what makes your business worth discovering." },
  { number: "02", title: "Pay with MoMo", text: "Choose a campaign budget and use MTN MoMo sandbox payments while B-ADS is in testing." },
  { number: "03", title: "Get customers", text: "Reach nearby people and start conversations directly on WhatsApp." },
];

const budgets = [
  { amount: "5,000", detail: "A local boost" },
  { amount: "10,000", detail: "More people, more reach" },
  { amount: "20,000", detail: "Go further across Cameroon" },
];

function prefersLowResourceMode() {
  const connection = (navigator as Navigator & {
    connection?: { effectiveType?: string; saveData?: boolean };
  }).connection;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
    || connection?.saveData === true
    || connection?.effectiveType === "slow-2g"
    || connection?.effectiveType === "2g";
}

function useGoldWebGL(canvasRef: React.RefObject<HTMLCanvasElement>) {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || prefersLowResourceMode()) return;
    const gl = canvas.getContext("webgl", { alpha: true, antialias: true });
    if (!gl) return;

    const vertexSource = `
      attribute vec2 position;
      void main() { gl_Position = vec4(position, 0.0, 1.0); }
    `;
    const fragmentSource = `
      precision mediump float;
      uniform vec2 resolution;
      uniform float time;
      void main() {
        vec2 uv = (gl_FragCoord.xy * 2.0 - resolution) / min(resolution.x, resolution.y);
        float wave = sin(uv.x * 2.8 + time * 0.45) * 0.08 + cos(uv.y * 2.1 - time * 0.35) * 0.06;
        float radius = length(uv - vec2(0.18, 0.0));
        float glow = 0.014 / max(abs(radius - 0.56 + wave), 0.035);
        float haze = exp(-radius * 3.2) * 0.12;
        float alpha = clamp((glow + haze) * (1.0 - smoothstep(0.65, 1.3, radius)), 0.0, 0.46);
        vec3 gold = vec3(0.85, 0.66, 0.25);
        gl_FragColor = vec4(gold, alpha);
      }
    `;

    const compileShader = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error("Could not compile landing-page WebGL shader.", gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vertexShader = compileShader(gl.VERTEX_SHADER, vertexSource);
    const fragmentShader = compileShader(gl.FRAGMENT_SHADER, fragmentSource);
    if (!vertexShader || !fragmentShader) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error("Could not link landing-page WebGL program.", gl.getProgramInfoLog(program));
      return;
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    gl.useProgram(program);
    const position = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const resolution = gl.getUniformLocation(program, "resolution");
    const time = gl.getUniformLocation(program, "time");
    const start = performance.now();
    let frame = 0;
    let resizeObserver: ResizeObserver | undefined;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(rect.width * ratio));
      canvas.height = Math.max(1, Math.floor(rect.height * ratio));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(canvas);
    } else {
      window.addEventListener("resize", resize);
    }

    const draw = (now: number) => {
      gl.uniform2f(resolution, canvas.width, canvas.height);
      gl.uniform1f(time, (now - start) / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      frame = window.requestAnimationFrame(draw);
    };
    frame = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
      window.removeEventListener("resize", resize);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
    };
  }, [canvasRef]);
}

export default function HomePage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useGoldWebGL(canvasRef);

  useEffect(() => {
    if (prefersLowResourceMode()) return;
    let cancelled = false;
    let killTween: (() => void) | undefined;
    void import("gsap").then(({ gsap }) => {
      if (cancelled) return;
      const tween = gsap.fromTo(
        ".hero-copy",
        { y: 24, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.9, stagger: 0.12, ease: "power3.out" },
      );
      killTween = () => tween.kill();
    }).catch((error: unknown) => {
      console.warn("Landing animation could not load; static content remains available.", error);
    });
    return () => {
      cancelled = true;
      killTween?.();
    };
  }, []);

  return (
    <>
      <section className="relative isolate flex min-h-[650px] items-center overflow-hidden border-b border-white/[0.06] sm:min-h-[730px]">
        <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 h-full w-full" />
        <div className="absolute inset-0 -z-20 bg-[radial-gradient(ellipse_at_68%_48%,rgba(216,173,76,0.12),transparent_42%)]" />
        <div className="page-shell py-24 sm:py-32">
          <div className="hero-copy mb-7 inline-flex items-center gap-2 rounded-full border border-[#d8ad4c]/25 bg-[#d8ad4c]/[0.06] px-4 py-2 text-xs font-medium tracking-wide text-[#f0d48a]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#d8ad4c]" />
            Made for businesses in Cameroon
          </div>
          <h1 className="hero-copy max-w-4xl text-5xl font-semibold leading-[1.05] tracking-[-0.045em] text-[#f8f6f0] sm:text-7xl lg:text-[88px]">
            Advertise your business{" "}
            <span className="bg-gradient-to-r from-[#f0d48a] via-[#d8ad4c] to-[#f0d48a] bg-clip-text text-transparent">
              to all Cameroon.
            </span>
          </h1>
          <p className="hero-copy mt-7 max-w-xl text-base leading-7 text-[#b8b5ac] sm:text-lg sm:leading-8">
            One simple platform to put your business in front of local customers, start real conversations, and grow.
          </p>
          <div className="hero-copy mt-9 flex flex-col gap-3 sm:flex-row">
            <Link href="/editor" prefetch={false} className="purple-button">
              Create a video ad <span aria-hidden="true">→</span>
            </Link>
            <Link href="/create-ad" prefetch={false} className="gold-button">
              Promote your business
            </Link>
            <Link href="/feed" prefetch={false} className="outline-button">
              Explore the feed
            </Link>
            <InstallAppButton className="outline-button" />
          </div>
          <p className="hero-copy mt-7 text-xs tracking-wide text-[#8e8a80]">
            FCFA budgets · Local businesses · WhatsApp connections
          </p>
        </div>
        <div className="pointer-events-none absolute bottom-12 right-[12%] hidden h-40 w-40 items-center justify-center rounded-full border border-[#d8ad4c]/20 bg-[#d8ad4c]/[0.03] text-6xl font-black text-[#d8ad4c]/20 lg:flex">
          B
        </div>
      </section>

      <section className="page-shell py-20 sm:py-28">
        <div className="mb-10 max-w-xl">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.24em] text-[#d8ad4c]">Simple by design</p>
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">From your shop to their screen.</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {steps.map((step) => (
            <div className="glass-card rounded-2xl p-6 sm:p-7" key={step.number}>
              <span className="text-sm font-bold tracking-widest text-[#d8ad4c]">{step.number}</span>
              <h3 className="mt-8 text-xl font-semibold">{step.title}</h3>
              <p className="mt-3 text-sm leading-6 text-[#a4a198]">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-white/[0.07] bg-white/[0.015]">
        <div className="page-shell grid gap-12 py-20 sm:py-24 md:grid-cols-[0.8fr_1.2fr] md:items-center">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.24em] text-[#d8ad4c]">Clear local budgets</p>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Start at your own pace.</h2>
            <p className="mt-4 max-w-md text-sm leading-6 text-[#a4a198]">
              Pick a campaign budget that fits your business. All prices are shown in FCFA.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {budgets.map((budget) => (
              <div key={budget.amount} className="glass-card rounded-2xl p-5">
                <p className="text-2xl font-semibold text-[#f0d48a]">{budget.amount}</p>
                <p className="mt-1 text-xs font-medium tracking-wide text-[#f8f6f0]">FCFA</p>
                <p className="mt-5 text-xs leading-5 text-[#a4a198]">{budget.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="page-shell py-20 sm:py-24">
        <div className="glass-card grid gap-8 overflow-hidden rounded-3xl p-6 sm:p-9 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#c5a3ff]">B-ADS Studio</p>
            <h2 className="mt-3 max-w-xl text-3xl font-semibold tracking-tight sm:text-4xl">Make scroll-stopping ads for your business.</h2>
            <p className="mt-4 max-w-xl text-sm leading-6 text-[#a4a198]">Choose a Cameroon-ready template, add your photos and offer, then export a social-ready video. Your free export includes a B-ADS watermark.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/editor" prefetch={false} className="purple-button">Open the editor</Link>
              <Link href="/templates" prefetch={false} className="outline-button">Browse 12 templates</Link>
              <Link href="/pricing" prefetch={false} className="outline-button">See plans</Link>
            </div>
          </div>
          <div className="relative mx-auto flex aspect-[9/12] w-full max-w-[240px] items-end overflow-hidden rounded-[2rem] border border-white/10 bg-[radial-gradient(circle_at_60%_20%,rgba(197,163,255,0.65),transparent_35%),linear-gradient(155deg,#292034,#111114_65%)] p-5 shadow-[0_30px_90px_rgba(169,121,238,0.18)]">
            <div className="absolute right-4 top-4 rounded-full border border-white/20 bg-black/20 px-3 py-1 text-[10px] uppercase tracking-[0.2em]">B-ADS Studio</div>
            <div className="relative">
              <p className="text-xs uppercase tracking-[0.2em] text-[#d9c2ff]">Made in Cameroon</p>
              <p className="mt-2 text-3xl font-semibold">Your next idea, on screen.</p>
              <p className="mt-3 text-sm text-white/65">Templates · Captions · Export</p>
            </div>
          </div>
        </div>
        <div className="mt-6 glass-card rounded-2xl p-6 sm:flex sm:items-center sm:justify-between sm:gap-6">
          <div>
            <h2 className="text-xl font-semibold">Install B-ADS on your phone</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#a4a198]">Add the app to your home screen for a full-screen B-ADS experience. Android supports browser installation; on iPhone, use Safari’s Share menu.</p>
          </div>
          <div className="mt-4 flex flex-wrap gap-3 sm:mt-0">
            <InstallAppButton className="gold-button" />
            <Link href="/download" prefetch={false} className="outline-button">Android install guide</Link>
          </div>
        </div>
      </section>

      <section className="page-shell py-20 sm:py-24">
        <div className="grid gap-5 md:grid-cols-3">
          <div className="glass-card rounded-2xl p-6">
            <p className="text-3xl font-semibold text-[#f0d48a]">2,000+</p>
            <p className="mt-2 text-sm text-[#a4a198]">estimated views per 10,000 FCFA campaign</p>
          </div>
          <div className="glass-card rounded-2xl p-6 md:col-span-2">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#a4a198]">Starting close to home</p>
            <div className="mt-5 flex flex-wrap gap-3">
              {["Buea", "Douala", "Yaounde"].map((city) => (
                <span key={city} className="rounded-full border border-[#d8ad4c]/25 bg-[#d8ad4c]/[0.06] px-4 py-2 text-sm text-[#f0d48a]">
                  {city}, Cameroon
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-10 flex flex-col items-start justify-between gap-5 rounded-2xl border border-[#d8ad4c]/20 bg-[#d8ad4c]/[0.04] p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="text-xl font-semibold">Your next customer is out there.</h2>
            <p className="mt-2 text-sm text-[#a4a198]">Put your business where Cameroon is looking.</p>
          </div>
          <Link href="/create-ad" prefetch={false} className="gold-button shrink-0">Create your first ad</Link>
        </div>
      </section>
    </>
  );
}
