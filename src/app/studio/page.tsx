"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import {
  apiCreatePurchasePayment,
  apiGetEntitlements,
  apiGetMomoPaymentStatus,
  apiGetProjects,
  apiSaveProject,
  apiUsePaidExport,
  apiUseFreeExport,
  type Entitlements,
  type PurchaseType,
  type SandboxPaymentResult,
  type StudioProject,
} from "@/lib/api";
import { adTemplates, makeAdScripts, type AdProject } from "@/lib/studio";

const FREE_ENTITLEMENTS: Entitlements = {
  plan: "FREE",
  planExpiresAt: null,
  remainingExports: 1,
  exportCredits: 0,
  canExportWithoutWatermark: false,
  templatesUnlocked: false,
  aiGeneratorUnlocked: false,
  customLogo: false,
};

const defaultProject: AdProject = {
  id: "",
  name: "My Cameroon ad",
  templateId: "restaurant",
  ratio: "9:16",
  businessName: "Your business",
  offer: "A new reason to shop local",
  price: "",
  location: "Buea",
  whatsapp: "",
  caption: "",
  sticker: "✦",
  filter: "none",
  transition: "fade",
  duration: 8,
  updatedAt: new Date().toISOString(),
};

const filters = [
  { id: "none", label: "Original", css: "none" },
  { id: "warm", label: "Warm", css: "saturate(1.2) sepia(0.13)" },
  { id: "mono", label: "Mono", css: "grayscale(1)" },
  { id: "vivid", label: "Vivid", css: "saturate(1.5) contrast(1.08)" },
];

type ExportAsset = { file: File; url: string };

function toDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not read the selected file."));
    reader.onerror = () => reject(new Error("Could not read the selected file."));
    reader.readAsDataURL(file);
  });
}

function toBytes(file: File): Promise<Uint8Array> {
  return file.arrayBuffer().then((buffer) => new Uint8Array(buffer));
}

function projectFromSaved(saved: StudioProject): AdProject {
  const content = saved.content;
  const ratio = content.ratio === "1:1" || content.ratio === "16:9" ? content.ratio : "9:16";
  const duration = typeof content.duration === "number" && Number.isFinite(content.duration)
    ? Math.max(5, Math.min(30, content.duration))
    : defaultProject.duration;
  const templateId = adTemplates.some((template) => template.id === saved.templateId)
    ? saved.templateId
    : defaultProject.templateId;
  return {
    ...defaultProject,
    id: String(saved.id),
    name: saved.name,
    templateId,
    ratio,
    businessName: typeof content.businessName === "string" ? content.businessName : defaultProject.businessName,
    offer: typeof content.offer === "string" ? content.offer : defaultProject.offer,
    price: typeof content.price === "string" ? content.price : "",
    location: typeof content.location === "string" ? content.location : defaultProject.location,
    whatsapp: typeof content.whatsapp === "string" ? content.whatsapp : "",
    caption: typeof content.caption === "string" ? content.caption : "",
    sticker: typeof content.sticker === "string" ? content.sticker : defaultProject.sticker,
    filter: typeof content.filter === "string" ? content.filter : defaultProject.filter,
    transition: typeof content.transition === "string" ? content.transition : defaultProject.transition,
    duration,
    updatedAt: saved.updatedAt,
  };
}

function getToken(): string | null {
  return window.localStorage.getItem("bads_access_token");
}

export default function StudioPage() {
  const [project, setProject] = useState<AdProject>(defaultProject);
  const [asset, setAsset] = useState<ExportAsset | null>(null);
  const [music, setMusic] = useState<File | null>(null);
  const [logoDataUrl, setLogoDataUrl] = useState("");
  const [savedProjects, setSavedProjects] = useState<StudioProject[]>([]);
  const [entitlements, setEntitlements] = useState<Entitlements>(FREE_ENTITLEMENTS);
  const [payment, setPayment] = useState<SandboxPaymentResult | null>(null);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [purchaseType, setPurchaseType] = useState<PurchaseType>("EXPORT_SINGLE");
  const [showPayment, setShowPayment] = useState(false);
  const [showGenerator, setShowGenerator] = useState(false);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [generatorInput, setGeneratorInput] = useState({ businessName: "", sells: "", price: "", location: "Buea", whatsapp: "" });
  const [generatedCopy, setGeneratedCopy] = useState<ReturnType<typeof makeAdScripts>>([]);
  const [selectedCopy, setSelectedCopy] = useState(0);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const logoRef = useRef<HTMLImageElement>(null);
  const mediaUrl = asset?.url ?? "";
  const template = useMemo(
    () => adTemplates.find((item) => item.id === project.templateId) ?? adTemplates[0],
    [project.templateId],
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const templateId = params.get("template");
    const requestedTemplate = adTemplates.find((item) => item.id === templateId);
    if (requestedTemplate) setProject((current) => ({ ...current, templateId: requestedTemplate.id, name: `${requestedTemplate.title} ad` }));

    const token = getToken();
    if (!token) {
      const used = Number(window.localStorage.getItem("bads_free_export_count") || "0");
      if (used > 0) setEntitlements((current) => ({ ...current, remainingExports: 0 }));
      return;
    }
    apiGetEntitlements(token).then((value) => {
      setEntitlements(value);
      if (!value.templatesUnlocked && requestedTemplate && adTemplates.findIndex((item) => item.id === requestedTemplate.id) > 1) {
        setProject((current) => ({ ...current, templateId: "restaurant", name: "Restaurant ad" }));
        setShowUpgrade(true);
      }
    }).catch((loadError: unknown) => {
      setError(loadError instanceof Error ? loadError.message : "Could not load your plan details.");
    });
    apiGetProjects(token).then(setSavedProjects).catch((loadError: unknown) => {
      setError(loadError instanceof Error ? loadError.message : "Could not load your saved projects.");
    });
  }, []);

  useEffect(() => () => {
    if (asset?.url) URL.revokeObjectURL(asset.url);
  }, [asset?.url]);

  const update = <K extends keyof AdProject>(key: K, value: AdProject[K]) => {
    setProject((current) => ({ ...current, [key]: value, updatedAt: new Date().toISOString() }));
  };

  const selectMedia = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      setError("Choose an image or video file.");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError("For reliable project saving and MP4 export, keep your source file under 15 MB.");
      return;
    }
    setAsset({ file, url: URL.createObjectURL(file) });
  };

  const selectMusic = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("audio/")) {
      setError("Choose an audio file for your soundtrack.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("Keep the soundtrack under 8 MB.");
      return;
    }
    setMusic(file);
    setError("");
  };

  const selectLogo = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 3 * 1024 * 1024) {
      setError("Choose an image logo under 3 MB.");
      return;
    }
    try {
      setLogoDataUrl(await toDataUrl(file));
      setError("");
    } catch (logoError) {
      setError(logoError instanceof Error ? logoError.message : "Could not read the logo file.");
    }
  };

  const autoCaption = () => {
    const text = project.offer.trim();
    if (!text) {
      setError("Add an offer headline before generating captions.");
      return;
    }
    update("caption", text);
  };

  const openPayment = (type: PurchaseType = "EXPORT_SINGLE") => {
    setPurchaseType(type);
    setPayment(null);
    setError("");
    setShowPayment(true);
  };

  const startPayment = async () => {
    const token = getToken();
    if (!token) {
      setError("Log in as an Advertiser before buying an export.");
      return;
    }
    if (!/^(?:\+?237)?6[0-9]{8}$/.test(phoneNumber.replace(/[\s()-]/g, ""))) {
      setError("Enter a valid Cameroon MTN number, for example +237 6XX XXX XXX.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await apiCreatePurchasePayment({
        purchaseType,
        phoneNumber,
        idempotencyKey: crypto.randomUUID(),
      }, token);
      setPayment(result);
      if (result.status === "SUCCESSFUL" || result.status === "PAID") {
        setEntitlements(await apiGetEntitlements(token));
      }
    } catch (paymentError) {
      setError(paymentError instanceof Error ? paymentError.message : "Could not start the MTN MoMo sandbox payment.");
    } finally {
      setBusy(false);
    }
  };

  const checkPayment = async () => {
    const token = getToken();
    if (!token || !payment) return;
    setBusy(true);
    setError("");
    try {
      const updatedPayment = await apiGetMomoPaymentStatus(payment.id, token);
      setPayment(updatedPayment);
      if (updatedPayment.status === "SUCCESSFUL" || updatedPayment.status === "PAID") {
        setEntitlements(await apiGetEntitlements(token));
        setNotice("Payment confirmed by the MTN MoMo sandbox. Your B-ADS entitlements are updated.");
      }
    } catch (paymentError) {
      setError(paymentError instanceof Error ? paymentError.message : "Could not check the sandbox payment status.");
    } finally {
      setBusy(false);
    }
  };

  const saveProject = async () => {
    const token = getToken();
    if (!token) {
      setError("Log in to save projects to the Spring Boot API.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const content = {
        ...project,
        mediaDataUrl: asset ? await toDataUrl(asset.file) : "",
        mediaType: asset?.file.type ?? "",
        musicDataUrl: music ? await toDataUrl(music) : "",
        musicType: music?.type ?? "",
        customLogoDataUrl: logoDataUrl,
      };
      const saved = await apiSaveProject({
        ...(Number.isSafeInteger(Number(project.id)) && Number(project.id) > 0 ? { id: Number(project.id) } : {}),
        name: project.name.trim() || "Untitled ad",
        templateId: project.templateId,
        content,
      }, token);
      setProject((current) => ({ ...current, id: String(saved.id) }));
      setSavedProjects((current) => [saved, ...current.filter((item) => item.id !== saved.id)]);
      setNotice("Project saved to your B-ADS account.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save your project.");
    } finally {
      setBusy(false);
    }
  };

  const loadProject = (saved: StudioProject) => {
    const content = saved.content;
    setProject(projectFromSaved(saved));
    setError("");
    setNotice(`Loaded ${saved.name} and its saved creative assets.`);
    const mediaDataUrl = content.mediaDataUrl;
    if (typeof mediaDataUrl === "string" && mediaDataUrl.startsWith("data:")) {
      fetch(mediaDataUrl).then((response) => response.blob()).then((blob) => {
        const file = new File([blob], "saved-project-media", { type: blob.type });
        setAsset({ file, url: URL.createObjectURL(file) });
      }).catch((loadError: unknown) => {
        setError(loadError instanceof Error ? loadError.message : "Could not restore project media.");
      });
    }
    const musicDataUrl = content.musicDataUrl;
    if (typeof musicDataUrl === "string" && musicDataUrl.startsWith("data:")) {
      fetch(musicDataUrl).then((response) => response.blob()).then((blob) => {
        setMusic(new File([blob], "saved-project-audio", { type: blob.type }));
      }).catch((loadError: unknown) => {
        setError(loadError instanceof Error ? loadError.message : "Could not restore project audio.");
      });
    } else {
      setMusic(null);
    }
    setLogoDataUrl(typeof content.customLogoDataUrl === "string" ? content.customLogoDataUrl : "");
  };

  const generateCopy = () => {
    const copy = makeAdScripts(generatorInput);
    setGeneratedCopy(copy);
    setSelectedCopy(0);
  };

  const applyCopy = () => {
    const copy = generatedCopy[selectedCopy];
    if (!copy) return;
    setProject((current) => ({
      ...current,
      businessName: generatorInput.businessName || current.businessName,
      offer: generatorInput.sells || current.offer,
      price: generatorInput.price,
      location: generatorInput.location,
      whatsapp: generatorInput.whatsapp,
      caption: copy.caption,
      updatedAt: new Date().toISOString(),
    }));
    setShowGenerator(false);
  };

  const renderCanvasClip = async (watermark: boolean): Promise<Blob> => {
    const width = project.ratio === "9:16" ? 720 : 960;
    const height = project.ratio === "16:9" ? 540 : project.ratio === "1:1" ? 960 : 1280;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context || typeof canvas.captureStream !== "function" || typeof MediaRecorder === "undefined") {
      throw new Error("This browser cannot record the ad preview. Try the latest Chrome or Edge.");
    }
    const stream = canvas.captureStream(30);
    const mimeType = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find((type) => MediaRecorder.isTypeSupported(type));
    if (!mimeType) throw new Error("This browser does not support video recording.");
    const chunks: BlobPart[] = [];
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4_000_000 });
    const startedAt = performance.now();
    const durationMs = project.duration * 1000;
    const source = asset?.file.type.startsWith("video/") ? videoRef.current : imageRef.current;
    if (source instanceof HTMLVideoElement) {
      source.currentTime = 0;
      await source.play();
    }

    const draw = (time: number) => {
      const elapsed = time - startedAt;
      const progressValue = Math.min(1, elapsed / durationMs);
      setProgress(Math.round(progressValue * 85));
      context.save();
      context.fillStyle = "#14111b";
      context.fillRect(0, 0, width, height);
      context.filter = filters.find((filter) => filter.id === project.filter)?.css ?? "none";
      if (source && (source instanceof HTMLImageElement ? source.complete : source.readyState >= 2)) {
        const sourceWidth = source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
        const sourceHeight = source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;
        const zoomScale = project.transition === "zoom" ? 1.04 + progressValue * 0.1 : 1;
        const scale = Math.max(width / Math.max(sourceWidth, 1), height / Math.max(sourceHeight, 1)) * zoomScale;
        const drawWidth = sourceWidth * scale;
        const drawHeight = sourceHeight * scale;
        context.drawImage(source, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
      } else {
        const gradient = context.createLinearGradient(0, 0, width, height);
        gradient.addColorStop(0, `${template.accent}aa`);
        gradient.addColorStop(0.45, "#22192c");
        gradient.addColorStop(1, "#101014");
        context.fillStyle = gradient;
        context.fillRect(0, 0, width, height);
      }
      context.filter = "none";
      const fade = project.transition === "fade" ? Math.min(1, progressValue * 8, (1 - progressValue) * 8 + 0.1) : 1;
      context.globalAlpha = Math.max(0.5, fade);
      const shade = context.createLinearGradient(0, height * 0.42, 0, height);
      shade.addColorStop(0, "rgba(10,9,13,0)");
      shade.addColorStop(1, "rgba(10,9,13,0.92)");
      context.fillStyle = shade;
      context.fillRect(0, 0, width, height);
      context.fillStyle = "#ffffff";
      context.textAlign = "left";
      context.font = `700 ${Math.round(width * 0.065)}px Arial`;
      context.fillText(project.sticker, width * 0.08, height * 0.66);
      context.font = `700 ${Math.round(width * 0.065)}px Arial`;
      const businessLines = project.businessName.match(/.{1,24}/g) ?? [project.businessName];
      businessLines.slice(0, 2).forEach((line, index) => context.fillText(line, width * 0.08, height * (0.73 + index * 0.075)));
      context.font = `500 ${Math.round(width * 0.034)}px Arial`;
      const offerLines = project.offer.match(/.{1,42}/g) ?? [project.offer];
      offerLines.slice(0, 2).forEach((line, index) => context.fillText(line, width * 0.08, height * (0.86 + index * 0.045)));
      context.fillStyle = "#f0d48a";
      context.font = `700 ${Math.round(width * 0.033)}px Arial`;
      const footer = [project.price && `${project.price} FCFA`, project.location, project.whatsapp && `WhatsApp ${project.whatsapp}`].filter(Boolean).join("  ·  ");
      context.fillText(footer.slice(0, 54), width * 0.08, height * 0.96);
      const caption = project.caption || project.offer;
      const captionWords = caption.split(/\s+/).filter(Boolean);
      const captionsPerSegment = Math.max(1, Math.ceil(captionWords.length / 4));
      const captionSegments = Array.from({ length: Math.ceil(captionWords.length / captionsPerSegment) }, (_, index) =>
        captionWords.slice(index * captionsPerSegment, (index + 1) * captionsPerSegment).join(" "),
      );
      const activeCaption = captionSegments[Math.min(captionSegments.length - 1, Math.floor(progressValue * captionSegments.length))] ?? "";
      if (activeCaption) {
        context.globalAlpha = 1;
        context.fillStyle = "rgba(0,0,0,0.66)";
        context.fillRect(width * 0.07, height * 0.57, width * 0.86, height * 0.07);
        context.fillStyle = "#ffffff";
        context.textAlign = "center";
        context.font = `600 ${Math.round(width * 0.038)}px Arial`;
        context.fillText(activeCaption.slice(0, 54), width / 2, height * 0.615);
      }
      if (logoRef.current?.complete && logoRef.current.naturalWidth > 0) {
        context.globalAlpha = 1;
        context.drawImage(logoRef.current, width * 0.77, height * 0.07, width * 0.15, width * 0.15);
      }
      if (watermark) {
        context.textAlign = "right";
        context.fillStyle = "rgba(255,255,255,0.74)";
        context.font = `700 ${Math.round(width * 0.025)}px Arial`;
        context.fillText("B-ADS", width * 0.94, height * 0.05);
      }
      context.restore();
      if (elapsed < durationMs) requestAnimationFrame(draw);
      else if (source instanceof HTMLVideoElement) source.pause();
    };

    const blob = new Promise<Blob>((resolve, reject) => {
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      recorder.onerror = () => reject(new Error("The browser could not record this ad."));
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        resolve(new Blob(chunks, { type: mimeType }));
      };
    });
    recorder.start(250);
    requestAnimationFrame(draw);
    window.setTimeout(() => {
      if (recorder.state !== "inactive") recorder.stop();
    }, durationMs + 500);
    return blob;
  };

  const transcodeMp4 = async (recording: Blob): Promise<Blob> => {
    setProgress(88);
    const [{ FFmpeg }, { fetchFile, toBlobURL }] = await Promise.all([
      import("@ffmpeg/ffmpeg"),
      import("@ffmpeg/util"),
    ]);
    const ffmpeg = new FFmpeg();
    const baseURL = "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd";
    try {
      await ffmpeg.load({
        coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, "text/javascript"),
        wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, "application/wasm"),
      });
      await ffmpeg.writeFile("recording.webm", await fetchFile(recording));
      const args = ["-i", "recording.webm"];
      if (music) {
        const extension = music.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "") || "mp3";
        const musicPath = `soundtrack.${extension}`;
        await ffmpeg.writeFile(musicPath, await toBytes(music));
        args.push("-stream_loop", "-1", "-i", musicPath, "-map", "0:v:0", "-map", "1:a:0");
      }
      args.push("-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p");
      if (music) args.push("-c:a", "aac", "-shortest");
      else args.push("-an");
      args.push("bads-ad.mp4");
      await ffmpeg.exec(args);
      const data = await ffmpeg.readFile("bads-ad.mp4");
      if (typeof data === "string") throw new Error("The video encoder returned invalid MP4 data.");
      const output = new Uint8Array(data);
      return new Blob([output.buffer as ArrayBuffer], { type: "video/mp4" });
    } finally {
      ffmpeg.terminate();
    }
  };

  const exportVideo = async (watermark: boolean) => {
    setBusy(true);
    setProgress(0);
    setError("");
    setNotice("");
    try {
      const recording = await renderCanvasClip(watermark);
      const mp4 = await transcodeMp4(recording);
      const token = getToken();
      if (watermark) {
        if (token) {
          setEntitlements(await apiUseFreeExport(token));
        } else {
          const used = Number(window.localStorage.getItem("bads_free_export_count") || "0");
          window.localStorage.setItem("bads_free_export_count", String(used + 1));
          setEntitlements((current) => ({ ...current, remainingExports: 0 }));
        }
      } else {
        if (!token) throw new Error("Log in before using a paid HD export.");
        setEntitlements(await apiUsePaidExport(token));
      }
      const downloadUrl = URL.createObjectURL(mp4);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = `${(project.name || "b-ads-video").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.mp4`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
      setProgress(100);
      setNotice(watermark ? "Watermarked MP4 downloaded." : "HD MP4 downloaded.");
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : "Could not export this video.");
    } finally {
      setBusy(false);
    }
  };

  const freeExportAvailable = entitlements.plan === "FREE" && entitlements.remainingExports > 0;
  const paidExportAvailable = entitlements.canExportWithoutWatermark;

  return (
    <div className="page-shell pb-16 pt-8 sm:pt-12">
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#c5a3ff]">B-ADS Studio · Cameroon</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Create your next video ad</h1>
          <p className="mt-2 text-sm text-[#a4a198]">Design a mobile-first promo, save your project and export a watermarked MP4 free.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/templates" className="outline-button min-h-10 px-4 text-sm">Browse templates</Link>
          <Link href="/editor" className="purple-button min-h-10 px-4 text-sm">Open full editor</Link>
          <button type="button" className="purple-button min-h-10 px-4 text-sm" onClick={() => entitlements.aiGeneratorUnlocked ? setShowGenerator(true) : setShowUpgrade(true)}>✦ Generate scripts</button>
        </div>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(300px,0.75fr)]">
        <section className="glass-card rounded-3xl p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <label className="sr-only" htmlFor="project-name">Project name</label>
              <input id="project-name" className="field max-w-xs font-semibold" value={project.name} onChange={(event) => update("name", event.target.value)} />
            </div>
            <span className="rounded-full border border-[#c5a3ff]/25 bg-[#a979ee]/10 px-3 py-1 text-xs text-[#d9c2ff]">{entitlements.plan} plan</span>
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_250px]">
            <div className="flex min-h-[330px] items-center justify-center rounded-2xl border border-white/10 bg-[#09090b] p-4">
              <div
                className={`relative flex max-h-[560px] w-full max-w-[390px] items-end overflow-hidden rounded-2xl border border-white/10 bg-[#21192b] ${
                  project.ratio === "9:16" ? "aspect-[9/16]" : project.ratio === "1:1" ? "aspect-square" : "aspect-video"
                }`}
                style={{ backgroundImage: `radial-gradient(circle at 75% 20%, ${template.accent}99, transparent 38%), linear-gradient(150deg,#241a2c,#111115 70%)` }}
              >
                {asset && asset.file.type.startsWith("video/") && <video ref={videoRef} className="absolute inset-0 h-full w-full object-cover" src={mediaUrl} controls playsInline preload="metadata" style={{ filter: filters.find((item) => item.id === project.filter)?.css }} />}
                {asset && asset.file.type.startsWith("image/") && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img ref={imageRef} src={mediaUrl} alt="Ad creative preview" className="absolute inset-0 h-full w-full object-cover" style={{ filter: filters.find((item) => item.id === project.filter)?.css }} />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent" />
                {logoDataUrl && entitlements.customLogo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logoDataUrl} alt="" className="absolute right-4 top-4 h-10 w-10 rounded-full object-contain" />
                )}
                <div className="relative w-full p-5 sm:p-7">
                  <div className="mb-3 text-3xl" aria-hidden="true">{project.sticker}</div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#d9c2ff]">{project.location || "Cameroon"}</p>
                  <p className="mt-2 text-2xl font-bold leading-tight sm:text-3xl">{project.businessName || "Your business"}</p>
                  <p className="mt-2 text-sm leading-5 text-white/80">{project.offer || "Your offer will appear here"}</p>
                  {project.caption && <p className="mt-2 max-w-sm rounded-lg bg-black/55 px-3 py-2 text-xs leading-5 text-white">{project.caption}</p>}
                  <p className="mt-4 text-sm font-semibold text-[#f0d48a]">{project.price && `${project.price} FCFA`}{project.whatsapp && ` · WhatsApp ${project.whatsapp}`}</p>
                  {!paidExportAvailable && <span className="absolute right-4 top-4 rounded-full bg-black/40 px-2.5 py-1 text-[9px] font-bold tracking-widest">B-ADS</span>}
                </div>
              </div>
            </div>
            <div className="space-y-4">
              <fieldset>
                <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#a4a198]">Canvas size</legend>
                <div className="grid grid-cols-3 gap-2">
                  {(["9:16", "1:1", "16:9"] as const).map((ratio) => (
                    <button key={ratio} type="button" onClick={() => update("ratio", ratio)} className={`rounded-xl border px-2 py-2 text-xs ${project.ratio === ratio ? "border-[#c5a3ff]/70 bg-[#a979ee]/15 text-[#e2d2ff]" : "border-white/10 text-[#a4a198]"}`}>{ratio}</button>
                  ))}
                </div>
              </fieldset>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#a4a198]">Template
                <select className="field mt-2 text-sm" value={project.templateId} onChange={(event) => update("templateId", event.target.value)}>
                  {adTemplates.map((item, index) => <option key={item.id} value={item.id} disabled={!entitlements.templatesUnlocked && index > 1}>{item.title}{!entitlements.templatesUnlocked && index > 1 ? " · Pro" : ""}</option>)}
                </select>
              </label>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#a4a198]">Upload photo/video
                <input className="field mt-2 text-sm file:mr-2 file:rounded-full file:border-0 file:bg-[#a979ee]/20 file:px-3 file:py-1 file:text-xs file:text-[#e2d2ff]" type="file" accept="image/*,video/*" onChange={selectMedia} />
              </label>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#a4a198]">Music track
                <input className="field mt-2 text-sm" type="file" accept="audio/*" onChange={selectMusic} />
              </label>
              {asset && <p className="truncate text-xs text-[#a4a198]">Media: {asset.file.name}</p>}
              {music && <p className="truncate text-xs text-[#a4a198]">Audio: {music.name}</p>}
              {entitlements.customLogo && <label className="block text-xs font-semibold uppercase tracking-wider text-[#a4a198]">Business logo
                <input className="field mt-2 text-sm" type="file" accept="image/*" onChange={selectLogo} />
              </label>}
              {logoDataUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img ref={logoRef} src={logoDataUrl} alt="Custom business logo" className="hidden" />
              )}
            </div>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="block text-sm">Business name<input className="field mt-2" maxLength={70} value={project.businessName} onChange={(event) => update("businessName", event.target.value)} /></label>
            <label className="block text-sm">Offer / headline<input className="field mt-2" maxLength={100} value={project.offer} onChange={(event) => update("offer", event.target.value)} /></label>
            <label className="block text-sm">Price in FCFA<input className="field mt-2" inputMode="numeric" value={project.price} onChange={(event) => update("price", event.target.value.replace(/[^\d,.\s]/g, ""))} placeholder="e.g. 15,000" /></label>
            <label className="block text-sm">Location<input className="field mt-2" maxLength={80} value={project.location} onChange={(event) => update("location", event.target.value)} placeholder="Buea, Cameroon" /></label>
            <label className="block text-sm">WhatsApp<input className="field mt-2" type="tel" value={project.whatsapp} onChange={(event) => update("whatsapp", event.target.value)} placeholder="+237 6XX XXX XXX" /></label>
            <label className="block text-sm">Caption<input className="field mt-2" maxLength={180} value={project.caption} onChange={(event) => update("caption", event.target.value)} placeholder="Caption / auto-caption track" />
              <button type="button" className="mt-2 text-xs text-[#d9c2ff] hover:text-white" onClick={autoCaption}>Auto-caption from offer text</button>
            </label>
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-3">
            <fieldset>
              <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#a4a198]">Filters</legend>
              <div className="flex flex-wrap gap-2">{filters.map((filter) => <button key={filter.id} type="button" onClick={() => update("filter", filter.id)} className={`rounded-full border px-3 py-1.5 text-xs ${project.filter === filter.id ? "border-[#c5a3ff]/60 text-[#d9c2ff]" : "border-white/10 text-[#a4a198]"}`}>{filter.label}</button>)}</div>
            </fieldset>
            <fieldset>
              <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#a4a198]">Stickers</legend>
              <div className="flex gap-2">{["✦", "🔥", "✨", "★", "❤"].map((sticker) => <button key={sticker} type="button" aria-label={`Use ${sticker} sticker`} onClick={() => update("sticker", sticker)} className={`h-9 w-9 rounded-xl border text-lg ${project.sticker === sticker ? "border-[#c5a3ff]/60 bg-[#a979ee]/15" : "border-white/10"}`}>{sticker}</button>)}</div>
            </fieldset>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#a4a198]">Transition
              <select className="field mt-2 text-sm" value={project.transition} onChange={(event) => update("transition", event.target.value)}><option value="fade">Fade</option><option value="zoom">Zoom</option><option value="cut">Cut</option></select>
            </label>
          </div>

          <div className="mt-6 rounded-2xl border border-white/10 bg-black/20 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h2 className="text-sm font-semibold">Timeline</h2><p className="mt-1 text-xs text-[#8e8a80]">Clip, text, caption and audio tracks</p></div>
              <label className="flex items-center gap-2 text-xs text-[#a4a198]">Duration
                <input type="range" min="5" max="30" value={project.duration} onChange={(event) => update("duration", Number(event.target.value))} className="accent-[#c5a3ff]" />
                <span className="w-9 text-right text-white">{project.duration}s</span>
              </label>
            </div>
            <div className="mt-4 space-y-2">
              <div className="flex h-9 items-center gap-3 rounded-lg bg-[#a979ee]/15 px-3 text-xs"><span className="w-14 text-[#d9c2ff]">MEDIA</span><span className="h-4 flex-1 rounded bg-gradient-to-r from-[#9d73d0] to-[#47375d]" /></div>
              <div className="flex h-9 items-center gap-3 rounded-lg bg-[#d8ad4c]/10 px-3 text-xs"><span className="w-14 text-[#f0d48a]">TEXT</span><span className="h-4 w-[75%] rounded bg-gradient-to-r from-[#bc903a] to-transparent" /></div>
              <div className="flex h-9 items-center gap-3 rounded-lg bg-white/[0.04] px-3 text-xs"><span className="w-14 text-[#bdbab1]">CAPTION</span><span className="h-4 w-[58%] rounded bg-gradient-to-r from-white/25 to-transparent" /></div>
              <div className="flex h-9 items-center gap-3 rounded-lg bg-white/[0.04] px-3 text-xs"><span className="w-14 text-[#bdbab1]">AUDIO</span><span className="h-4 w-[88%] rounded bg-[repeating-linear-gradient(90deg,rgba(197,163,255,0.48)_0,rgba(197,163,255,0.48)_2px,transparent_2px,transparent_6px)]" /></div>
            </div>
          </div>
          {progress > 0 && busy && <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-[#c5a3ff] transition-all" style={{ width: `${progress}%` }} /></div>}
          {error && <p role="alert" className="mt-4 rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-200">{error}</p>}
          {notice && <p role="status" className="mt-4 rounded-xl border border-[#c5a3ff]/30 bg-[#a979ee]/10 p-3 text-sm text-[#e2d2ff]">{notice}</p>}
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" className="outline-button" disabled={busy} onClick={saveProject}>{busy ? "Working…" : "Save project"}</button>
            {freeExportAvailable && <button type="button" className="purple-button" disabled={busy} onClick={() => exportVideo(true)}>Export free · B-ADS watermark</button>}
            {paidExportAvailable ? (
              <button type="button" className="gold-button" disabled={busy} onClick={() => exportVideo(false)}>Export HD · no watermark</button>
            ) : (
              <button type="button" className="gold-button" disabled={busy} onClick={() => openPayment()}>Pay 1,000 FCFA to download HD</button>
            )}
            <button type="button" className="outline-button" disabled={busy} onClick={() => openPayment("EXPORT_PACK")}>3 exports · 2,500 FCFA</button>
          </div>
          <p className="mt-3 text-xs leading-5 text-[#8e8a80]">MP4 is rendered in your browser using WebAssembly; initial encoder download requires internet. Sandbox payment is required before paid HD export.</p>
        </section>

        <aside className="space-y-5">
          <section className="glass-card rounded-3xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c5a3ff]">Your plan</p><h2 className="mt-2 text-2xl font-semibold">{entitlements.plan}</h2></div>
              <span className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-[#bdbab1]">{entitlements.plan === "FREE" ? `${entitlements.remainingExports} free · ${entitlements.exportCredits} HD credits` : "Unlimited exports"}</span>
            </div>
            <p className="mt-3 text-sm text-[#a4a198]">Your free download includes a B-ADS watermark. Upgrade for watermark-free HD exports.</p>
            <Link href="/pricing" className="outline-button mt-4 w-full">Compare plans</Link>
          </section>
          <section className="glass-card rounded-3xl p-5 sm:p-6">
            <div className="flex items-center justify-between"><h2 className="font-semibold">My Projects</h2><button type="button" className="text-xs text-[#d9c2ff]" onClick={() => { const token = getToken(); if (token) apiGetProjects(token).then(setSavedProjects).catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "Could not refresh projects.")); }}>Refresh</button></div>
            <div className="mt-4 space-y-2">
              {savedProjects.map((saved) => (
                <button key={saved.id} type="button" onClick={() => loadProject(saved)} className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-black/15 p-3 text-left hover:border-[#c5a3ff]/30">
                  <span className="min-w-0"><span className="block truncate text-sm font-medium">{saved.name}</span><span className="text-xs text-[#8e8a80]">{saved.templateId} · {new Date(saved.updatedAt).toLocaleDateString()}</span></span>
                  <span className="text-[#d9c2ff]">↗</span>
                </button>
              ))}
              {savedProjects.length === 0 && <p className="rounded-xl border border-dashed border-white/10 p-4 text-sm text-[#8e8a80]">Sign in and save a project to see it here.</p>}
            </div>
          </section>
          <section className="glass-card rounded-3xl p-5 sm:p-6">
            <h2 className="font-semibold">Export guide</h2>
            <ol className="mt-3 space-y-2 text-sm leading-6 text-[#a4a198]">
              <li>1. Upload a photo or short clip (up to 15 MB).</li>
              <li>2. Add your business name, offer and Cameroon location.</li>
              <li>3. Preview a watermarked free MP4 or pay with MTN MoMo sandbox for HD.</li>
            </ol>
          </section>
        </aside>
      </div>

      {showPayment && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-black/80 p-4" role="dialog" aria-modal="true" aria-labelledby="export-payment-title">
          <div className="glass-card w-full max-w-md rounded-3xl p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#d8ad4c]">MTN MoMo sandbox</p><h2 id="export-payment-title" className="mt-2 text-2xl font-semibold">Unlock your export</h2></div><button type="button" aria-label="Close payment dialog" className="text-2xl text-[#bdbab1]" onClick={() => setShowPayment(false)}>×</button></div>
            <label className="mt-5 block text-sm">Export option
              <select className="field mt-2" value={purchaseType} onChange={(event) => setPurchaseType(event.target.value as PurchaseType)}>
                <option value="EXPORT_SINGLE">1 HD export · 1,000 FCFA</option>
                <option value="EXPORT_PACK">3 HD exports · 2,500 FCFA</option>
              </select>
            </label>
            <label className="mt-4 block text-sm">MTN MoMo phone number
              <input className="field mt-2" type="tel" value={phoneNumber} onChange={(event) => setPhoneNumber(event.target.value)} placeholder="+237 6XX XXX XXX" />
            </label>
            <p className="mt-3 text-xs leading-5 text-[#8e8a80]">This sends a payment request to your phone using MTN’s sandbox environment only. No real money is charged.</p>
            {payment && <p className="mt-4 rounded-xl border border-white/10 bg-black/20 p-3 text-sm">Status: <strong className="text-[#f0d48a]">{payment.status}</strong><br />{payment.message}</p>}
            {error && <p role="alert" className="mt-4 text-sm text-red-200">{error}</p>}
            {payment && payment.status !== "SUCCESSFUL" && payment.status !== "PAID" && (
              <button type="button" className="outline-button mt-4 w-full" disabled={busy} onClick={checkPayment}>Check sandbox status</button>
            )}
            {!payment && <button type="button" className="gold-button mt-5 w-full" disabled={busy} onClick={startPayment}>{busy ? "Contacting MTN sandbox…" : "Pay with MoMo sandbox"}</button>}
            {(payment?.status === "SUCCESSFUL" || payment?.status === "PAID") && <button type="button" className="gold-button mt-5 w-full" onClick={() => setShowPayment(false)}>Continue to export</button>}
          </div>
        </div>
      )}

      {showGenerator && (
        <div className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-black/80 p-4" role="dialog" aria-modal="true" aria-labelledby="generator-title">
          <div className="glass-card my-6 w-full max-w-3xl rounded-3xl p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c5a3ff]">AI Ad Generator</p><h2 id="generator-title" className="mt-2 text-2xl font-semibold">Create a script and caption</h2><p className="mt-2 text-sm text-[#a4a198]">Drafts are generated from your business details and kept in the browser.</p></div><button type="button" aria-label="Close generator" className="text-2xl text-[#bdbab1]" onClick={() => setShowGenerator(false)}>×</button></div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {([
                ["businessName", "Business name", "e.g. Muna's Kitchen"],
                ["sells", "What you sell", "e.g. grilled fish and plantain"],
                ["price", "Price (FCFA)", "e.g. 5,000"],
                ["location", "Location", "Buea"],
                ["whatsapp", "WhatsApp", "+237 6XX XXX XXX"],
              ] as const).map(([field, label, placeholder]) => (
                <label key={field} className="text-sm">{label}<input className="field mt-2" value={generatorInput[field]} onChange={(event) => setGeneratorInput((current) => ({ ...current, [field]: event.target.value }))} placeholder={placeholder} /></label>
              ))}
            </div>
            <button type="button" className="purple-button mt-5" onClick={generateCopy}>Generate 3 scripts</button>
            {generatedCopy.length > 0 && <div className="mt-5 space-y-3">{generatedCopy.map((copy, index) => (
              <button key={copy.script} type="button" onClick={() => setSelectedCopy(index)} className={`block w-full rounded-2xl border p-4 text-left ${selectedCopy === index ? "border-[#c5a3ff]/60 bg-[#a979ee]/10" : "border-white/10"}`}>
                <span className="text-xs font-semibold text-[#d9c2ff]">SCRIPT {index + 1}</span><p className="mt-2 text-sm leading-6">{copy.script}</p><p className="mt-2 text-xs text-[#a4a198]">{copy.caption}</p><p className="mt-1 text-xs text-[#c5a3ff]">{copy.hashtags}</p>
              </button>
            ))}<button type="button" className="gold-button mt-2 w-full" onClick={applyCopy}>Use this script</button></div>}
          </div>
        </div>
      )}
      {showUpgrade && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-black/80 p-4" role="dialog" aria-modal="true" aria-labelledby="upgrade-title">
          <div className="glass-card w-full max-w-md rounded-3xl p-6 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c5a3ff]">B-ADS Pro</p>
            <h2 id="upgrade-title" className="mt-2 text-2xl font-semibold">Unlock every creative tool</h2>
            <p className="mt-3 text-sm leading-6 text-[#a4a198]">Pro unlocks all 12 templates and the AI-assisted script generator. Business adds a custom logo overlay and priority support.</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2"><Link href="/checkout?purchase=PRO_SUBSCRIPTION" className="purple-button">Pro · 5,000 FCFA</Link><Link href="/checkout?purchase=BUSINESS_SUBSCRIPTION" className="gold-button">Business · 15,000 FCFA</Link></div>
            <button type="button" className="outline-button mt-3 w-full" onClick={() => setShowUpgrade(false)}>Not now</button>
          </div>
        </div>
      )}
    </div>
  );
}
