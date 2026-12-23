"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties } from "react";
import {
  apiGetEntitlements,
  apiGetProjects,
  apiSaveProject,
  apiUseFreeExport,
  apiUsePaidExport,
  type Entitlements,
} from "@/lib/api";
import { adTemplates } from "@/lib/studio";

type Clip = {
  id: string;
  name: string;
  url: string;
  file: File;
  kind: "video" | "image";
  duration: number;
  trimStart: number;
  trimEnd: number;
  speed: number;
};

type TextLayer = {
  id: string;
  text: string;
  x: number;
  y: number;
  size: number;
  color: string;
  font: string;
  bold: boolean;
  animation: "fade" | "slide" | "bounce";
  start: number;
  duration: number;
};

type StickerLayer = { id: string; emoji: string; x: number; y: number; size: number };
type ImageOverlay = { id: string; name: string; url: string; file: File; x: number; y: number; size: number };
type AudioLayer = {
  id: string;
  name: string;
  url: string;
  file: File;
  duration: number;
  trimStart: number;
  trimEnd: number;
  volume: number;
  fadeIn: number;
  fadeOut: number;
};

type EditorProject = {
  name: string;
  clips: Clip[];
  texts: TextLayer[];
  stickers: StickerLayer[];
  imageOverlays: ImageOverlay[];
  audio: AudioLayer[];
  ratio: "9:16" | "1:1" | "16:9";
  quality: 720 | 1080;
  filter: string;
  brightness: number;
  contrast: number;
  saturation: number;
  sharpness: number;
  transition: "fade" | "slide" | "zoom" | "spin" | "glitch";
  crop: "cover" | "contain";
  rotation: number;
  flipX: boolean;
  flipY: boolean;
};

const initialProject: EditorProject = {
  name: "Cameroon promo",
  clips: [],
  texts: [],
  stickers: [],
  imageOverlays: [],
  audio: [],
  ratio: "9:16",
  quality: 720,
  filter: "Original",
  brightness: 100,
  contrast: 100,
  saturation: 100,
  sharpness: 0,
  transition: "fade",
  crop: "cover",
  rotation: 0,
  flipX: false,
  flipY: false,
};

const filterPresets = [
  "Original", "Bright", "Vintage", "Cinematic", "Black & White", "Warm", "Cool", "Vivid", "Soft",
  "Golden", "Matte", "Noir", "Pastel", "Retro", "Dramatic", "Sepia", "Dream", "Neon",
  "Fade", "Autumn", "Ocean", "High Contrast",
];
const speedOptions = [0.5, 1, 1.5, 2];
const emojiOptions = ["✨", "🔥", "⭐", "❤️", "📍", "💸", "🎉", "☀️"];
const capcutTemplates = [
  { title: "Promo", icon: "⚡", color: "#e5aa49" },
  { title: "Food", icon: "🍲", color: "#db8953" },
  { title: "Boutique", icon: "✦", color: "#b994ee" },
  { title: "Phone Shop", icon: "▣", color: "#73b5ce" },
  { title: "Birthday", icon: "🎂", color: "#dc80a5" },
];

const filterCss: Record<string, string> = {
  Original: "none",
  Bright: "brightness(1.16) saturate(1.08)",
  Vintage: "sepia(.32) contrast(.9) saturate(.82)",
  Cinematic: "contrast(1.16) saturate(.82) brightness(.94)",
  "Black & White": "grayscale(1) contrast(1.08)",
  Warm: "sepia(.15) saturate(1.18)",
  Cool: "hue-rotate(10deg) saturate(.88) brightness(1.04)",
  Vivid: "saturate(1.4) contrast(1.06)",
  Soft: "brightness(1.05) contrast(.9) saturate(.88)",
  Golden: "sepia(.2) saturate(1.3) brightness(1.06)",
  Matte: "contrast(.88) brightness(1.03) saturate(.84)",
  Noir: "grayscale(1) contrast(1.4) brightness(.82)",
  Pastel: "saturate(.7) brightness(1.15)",
  Retro: "sepia(.24) hue-rotate(-8deg) contrast(1.08)",
  Dramatic: "contrast(1.35) saturate(1.12) brightness(.88)",
  Sepia: "sepia(.8)",
  Dream: "saturate(.85) brightness(1.13) blur(.25px)",
  Neon: "saturate(1.8) contrast(1.18) hue-rotate(-8deg)",
  Fade: "contrast(.82) brightness(1.08) saturate(.75)",
  Autumn: "sepia(.25) hue-rotate(-15deg) saturate(1.3)",
  Ocean: "hue-rotate(18deg) saturate(1.15) brightness(1.02)",
  "High Contrast": "contrast(1.5) saturate(1.08)",
};

function makeId(): string {
  return crypto.randomUUID();
}

function clipSeconds(clip: Clip): number {
  return Math.max(0.1, (clip.trimEnd - clip.trimStart) / clip.speed);
}

function projectDuration(project: EditorProject): number {
  return project.clips.reduce((total, clip) => total + clipSeconds(clip), 0);
}

function canvasDimensions(project: EditorProject): { width: number; height: number } {
  const longSide = project.quality === 1080 ? 1920 : 1280;
  const shortSide = project.quality === 1080 ? 1080 : 720;
  if (project.ratio === "9:16") return { width: shortSide, height: longSide };
  if (project.ratio === "1:1") return { width: shortSide, height: shortSide };
  return { width: longSide, height: shortSide };
}

function createBadsLoop(): File {
  const sampleRate = 22050;
  const seconds = 8;
  const samples = sampleRate * seconds;
  const buffer = new ArrayBuffer(44 + samples * 2);
  const view = new DataView(buffer);
  const write = (offset: number, value: string) => {
    for (let index = 0; index < value.length; index += 1) view.setUint8(offset + index, value.charCodeAt(index));
  };
  write(0, "RIFF");
  view.setUint32(4, 36 + samples * 2, true);
  write(8, "WAVE");
  write(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  write(36, "data");
  view.setUint32(40, samples * 2, true);
  const notes = [220, 277.18, 329.63, 440];
  for (let index = 0; index < samples; index += 1) {
    const time = index / sampleRate;
    const note = notes[Math.floor(time / 2) % notes.length];
    const envelope = Math.min(1, time * 8, (seconds - time) * 8);
    const sample = Math.sin(2 * Math.PI * note * time) * 0.16 * envelope;
    view.setInt16(44 + index * 2, Math.round(sample * 32767), true);
  }
  return new File([buffer], "B-ADS-original-loop.wav", { type: "audio/wav" });
}

function readToken(): string | null {
  return window.localStorage.getItem("bads_access_token");
}

export default function EditorPage() {
  const router = useRouter();
  const [project, setProject] = useState<EditorProject>(initialProject);
  const projectRef = useRef(project);
  const pastRef = useRef<EditorProject[]>([]);
  const futureRef = useRef<EditorProject[]>([]);
  const [historyVersion, setHistoryVersion] = useState(0);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);
  const [playhead, setPlayhead] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [busy, setBusy] = useState(false);
  const [voiceRecording, setVoiceRecording] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [entitlements, setEntitlements] = useState<Entitlements | null>(null);
  const [freeUsed, setFreeUsed] = useState(false);
  const [projects, setProjects] = useState<{ id: number; name: string; templateId: string; updatedAt: string; content: Record<string, unknown> }[]>([]);
  const [speechListening, setSpeechListening] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const voiceRecorderRef = useRef<MediaRecorder | null>(null);
  const voiceStreamRef = useRef<MediaStream | null>(null);
  const voicePartsRef = useRef<BlobPart[]>([]);
  const objectUrlsRef = useRef<string[]>([]);
  const draggingClipRef = useRef<string | null>(null);
  const speechRef = useRef<{ stop: () => void } | null>(null);

  const commit = (next: EditorProject) => {
    pastRef.current = [...pastRef.current.slice(-39), projectRef.current];
    futureRef.current = [];
    projectRef.current = next;
    setProject(next);
    setHistoryVersion((version) => version + 1);
    setNotice("");
    setError("");
  };

  const patch = <K extends keyof EditorProject>(key: K, value: EditorProject[K]) => {
    commit({ ...projectRef.current, [key]: value });
  };

  const undo = () => {
    const previous = pastRef.current.pop();
    if (!previous) return;
    futureRef.current = [...futureRef.current, projectRef.current];
    projectRef.current = previous;
    setProject(previous);
    setHistoryVersion((version) => version + 1);
    setNotice("Last edit undone.");
  };

  const redo = () => {
    const next = futureRef.current.pop();
    if (!next) return;
    pastRef.current = [...pastRef.current, projectRef.current];
    projectRef.current = next;
    setProject(next);
    setHistoryVersion((version) => version + 1);
    setNotice("Edit restored.");
  };

  useEffect(() => {
    projectRef.current = project;
  }, [project]);

  useEffect(() => {
    const templateId = new URLSearchParams(window.location.search).get("template");
    const template = adTemplates.find((item) => item.id === templateId);
    if (template) {
      const layer: TextLayer = {
        id: makeId(),
        text: `${template.title} in Cameroon`,
        x: 50,
        y: 74,
        size: 40,
        color: "#ffffff",
        font: "Arial",
        bold: true,
        animation: "fade",
        start: 0,
        duration: 5,
      };
      const next = {
        ...projectRef.current,
        name: `${template.title} template`,
        texts: [layer],
        stickers: [...projectRef.current.stickers, { id: makeId(), emoji: template.icon, x: 78, y: 28, size: 42 }],
      };
      projectRef.current = next;
      setProject(next);
      setHistoryVersion((version) => version + 1);
      setSelectedTextId(layer.id);
      setNotice(`${template.title} template loaded. Upload your own media to continue.`);
    }
    const token = readToken();
    setFreeUsed(window.localStorage.getItem("bads_editor_free_export") === "1");
    if (!token) return;
    apiGetEntitlements(token).then(setEntitlements).catch((loadError: unknown) => {
      setError(loadError instanceof Error ? loadError.message : "Could not load export entitlements.");
    });
    apiGetProjects(token).then(setProjects).catch((loadError: unknown) => {
      setError(loadError instanceof Error ? loadError.message : "Could not load saved drafts.");
    });
  }, []);

  useEffect(() => () => {
    objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    voiceStreamRef.current?.getTracks().forEach((track) => track.stop());
    speechRef.current?.stop();
  }, []);

  const addMedia = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;
    setError("");
    setNotice("");
    const currentSize = projectRef.current.clips.reduce((sum, clip) => sum + clip.file.size, 0);
    if (files.some((file) => !file.type.startsWith("video/") && !file.type.startsWith("image/"))) {
      setError("Choose video or image files only.");
      return;
    }
    if (currentSize + files.reduce((sum, file) => sum + file.size, 0) > 40 * 1024 * 1024) {
      setError("Keep the total video and photo source files under 40 MB for browser editing.");
      return;
    }
    setBusy(true);
    try {
      const clips = await Promise.all(files.map(async (file): Promise<Clip> => {
        const url = URL.createObjectURL(file);
        objectUrlsRef.current.push(url);
        const kind = file.type.startsWith("video/") ? "video" : "image";
        const duration = kind === "video"
          ? await new Promise<number>((resolve) => {
            const probe = document.createElement("video");
            probe.preload = "metadata";
            probe.onloadedmetadata = () => resolve(Number.isFinite(probe.duration) ? Math.min(probe.duration, 120) : 5);
            probe.onerror = () => resolve(5);
            probe.src = url;
          })
          : 5;
        const clipDuration = Math.max(1, duration);
        return {
          id: makeId(),
          name: file.name,
          url,
          file,
          kind,
          duration: clipDuration,
          trimStart: 0,
          trimEnd: clipDuration,
          speed: 1,
        };
      }));
      const next = { ...projectRef.current, clips: [...projectRef.current.clips, ...clips] };
      commit(next);
      setSelectedClipId(clips[0].id);
      setNotice(`${clips.length} media ${clips.length === 1 ? "clip" : "clips"} added.`);
    } catch (mediaError) {
      setError(mediaError instanceof Error ? mediaError.message : "Could not load the selected media.");
    } finally {
      setBusy(false);
    }
  };

  const selectedClip = project.clips.find((clip) => clip.id === selectedClipId) ?? project.clips[0] ?? null;
  const selectedText = project.texts.find((text) => text.id === selectedTextId) ?? null;
  const totalDuration = projectDuration(project);
  const clipOffsets = useMemo(() => {
    let cursor = 0;
    return project.clips.map((clip) => {
      const entry = { clip, start: cursor, end: cursor + clipSeconds(clip) };
      cursor = entry.end;
      return entry;
    });
  }, [project.clips]);
  const activeClipIndex = Math.max(0, project.clips.findIndex((clip) => clip.id === selectedClip?.id));

  const selectAudio = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("audio/") || file.size > 12 * 1024 * 1024) {
      setError("Choose an audio file under 12 MB.");
      return;
    }
    const url = URL.createObjectURL(file);
    objectUrlsRef.current.push(url);
    const duration = await new Promise<number>((resolve) => {
      const audio = new Audio();
      audio.onloadedmetadata = () => resolve(Number.isFinite(audio.duration) ? audio.duration : 8);
      audio.onerror = () => resolve(8);
      audio.src = url;
    });
    const track: AudioLayer = {
      id: makeId(), name: file.name, url, file, duration: Math.max(1, duration),
      trimStart: 0, trimEnd: Math.max(1, duration), volume: 0.8, fadeIn: 0, fadeOut: 0,
    };
    commit({ ...projectRef.current, audio: [...projectRef.current.audio, track] });
    setNotice(`${file.name} added to the audio track.`);
  };

  const selectImageOverlay = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      setError("Choose an image overlay under 5 MB.");
      return;
    }
    const url = URL.createObjectURL(file);
    objectUrlsRef.current.push(url);
    const overlay: ImageOverlay = { id: makeId(), name: file.name, url, file, x: 78, y: 28, size: 18 };
    commit({ ...projectRef.current, imageOverlays: [...projectRef.current.imageOverlays, overlay] });
    setNotice(`${file.name} added as an image overlay.`);
  };

  const addLibraryTrack = () => {
    const file = createBadsLoop();
    const url = URL.createObjectURL(file);
    objectUrlsRef.current.push(url);
    const track: AudioLayer = {
      id: makeId(), name: file.name, url, file, duration: 8, trimStart: 0, trimEnd: 8,
      volume: 0.45, fadeIn: 0.5, fadeOut: 0.5,
    };
    commit({ ...projectRef.current, audio: [...projectRef.current.audio, track] });
    setNotice("Added the original B-ADS synthesized music loop.");
  };

  const addText = () => {
    const layer: TextLayer = {
      id: makeId(), text: "Your message", x: 50, y: 74, size: 40, color: "#ffffff",
      font: "Arial", bold: true, animation: "fade", start: 0, duration: 5,
    };
    commit({ ...projectRef.current, texts: [...projectRef.current.texts, layer] });
    setSelectedTextId(layer.id);
    setNotice("Text layer added. Edit it in the Text track controls.");
  };

  const updateText = <K extends keyof TextLayer>(key: K, value: TextLayer[K]) => {
    if (!selectedText) return;
    commit({
      ...projectRef.current,
      texts: projectRef.current.texts.map((layer) => layer.id === selectedText.id ? { ...layer, [key]: value } : layer),
    });
  };

  const addSticker = (emoji: string) => {
    const sticker: StickerLayer = { id: makeId(), emoji, x: 78, y: 30, size: 46 };
    commit({ ...projectRef.current, stickers: [...projectRef.current.stickers, sticker] });
    setNotice(`${emoji} sticker added to the sticker track.`);
  };

  const updateSelectedClip = (updater: (clip: Clip) => Clip) => {
    if (!selectedClip) return;
    commit({
      ...projectRef.current,
      clips: projectRef.current.clips.map((clip) => clip.id === selectedClip.id ? updater(clip) : clip),
    });
  };

  const splitClip = () => {
    if (!selectedClip) return;
    const offset = clipOffsets.find((item) => item.clip.id === selectedClip.id);
    const localSeconds = (playhead - (offset?.start ?? 0)) * selectedClip.speed;
    const splitAt = selectedClip.trimStart + localSeconds;
    if (splitAt <= selectedClip.trimStart + 0.25 || splitAt >= selectedClip.trimEnd - 0.25) {
      setError("Move the playhead inside the selected clip before splitting.");
      return;
    }
    const left = { ...selectedClip, id: makeId(), trimEnd: splitAt };
    const right = { ...selectedClip, id: makeId(), trimStart: splitAt };
    const index = project.clips.findIndex((clip) => clip.id === selectedClip.id);
    const clips = [...project.clips];
    clips.splice(index, 1, left, right);
    commit({ ...projectRef.current, clips });
    setSelectedClipId(right.id);
    setNotice("Clip split at the playhead.");
  };

  const deleteSelectedClip = () => {
    if (!selectedClip) return setError("Add or select a clip first.");
    const clips = project.clips.filter((clip) => clip.id !== selectedClip.id);
    commit({ ...projectRef.current, clips });
    setSelectedClipId(clips[Math.min(activeClipIndex, clips.length - 1)]?.id ?? null);
    setPlayhead(0);
    setNotice("Clip deleted from the timeline.");
  };

  const duplicateSelectedClip = () => {
    if (!selectedClip) return setError("Add or select a clip first.");
    const duplicate = { ...selectedClip, id: makeId(), name: `${selectedClip.name} copy` };
    const index = project.clips.findIndex((clip) => clip.id === selectedClip.id);
    const clips = [...project.clips];
    clips.splice(index + 1, 0, duplicate);
    commit({ ...projectRef.current, clips });
    setSelectedClipId(duplicate.id);
    setNotice("Clip duplicated.");
  };

  const moveClip = (clipId: string, delta: number) => {
    const index = project.clips.findIndex((clip) => clip.id === clipId);
    const destination = index + delta;
    if (index < 0 || destination < 0 || destination >= project.clips.length) return;
    const clips = [...project.clips];
    const [clip] = clips.splice(index, 1);
    clips.splice(destination, 0, clip);
    commit({ ...projectRef.current, clips });
    setNotice("Timeline clip reordered.");
  };

  const onDropClip = (targetId: string) => {
    const draggedId = draggingClipRef.current;
    draggingClipRef.current = null;
    if (!draggedId || draggedId === targetId) return;
    const from = project.clips.findIndex((clip) => clip.id === draggedId);
    const to = project.clips.findIndex((clip) => clip.id === targetId);
    if (from < 0 || to < 0) return;
    const clips = [...project.clips];
    const [clip] = clips.splice(from, 1);
    clips.splice(to, 0, clip);
    commit({ ...projectRef.current, clips });
    setNotice("Timeline clip reordered.");
  };

  const togglePlayback = async () => {
    if (!selectedClip) return setError("Upload a photo or video to start editing.");
    if (playing) {
      setPlaying(false);
      videoRef.current?.pause();
      return;
    }
    setPlaying(true);
    if (selectedClip.kind === "video") {
      try {
        if (videoRef.current) await videoRef.current.play();
      } catch {
        setPlaying(false);
        setError("This video could not play in the browser. Try a supported MP4 or WebM file.");
      }
    }
  };

  const advanceClip = useCallback(() => {
    const next = project.clips[activeClipIndex + 1];
    if (!next) {
      setPlaying(false);
      setPlayhead(0);
      return;
    }
    const nextOffset = clipOffsets.find((item) => item.clip.id === next.id)?.start ?? 0;
    setSelectedClipId(next.id);
    setPlayhead(nextOffset);
  }, [activeClipIndex, clipOffsets, project.clips]);

  useEffect(() => {
    if (!playing || !selectedClip || selectedClip.kind !== "image") return;
    const timer = window.setInterval(() => {
      setPlayhead((current) => {
        const offset = clipOffsets.find((item) => item.clip.id === selectedClip.id);
        const next = current + 0.1;
        if (next >= (offset?.end ?? 0)) {
          window.setTimeout(advanceClip, 0);
          return offset?.end ?? 0;
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, [playing, selectedClip, clipOffsets, advanceClip]);

  useEffect(() => {
    if (!selectedClip || selectedClip.kind !== "video" || !videoRef.current) return;
    const video = videoRef.current;
    video.playbackRate = selectedClip.speed;
    if (playing) video.play().catch(() => setPlaying(false));
    else video.pause();
  }, [selectedClip, playing]);

  const handleVideoTime = () => {
    if (!selectedClip || !videoRef.current) return;
    const offset = clipOffsets.find((item) => item.clip.id === selectedClip.id);
    const elapsed = Math.max(0, videoRef.current.currentTime - selectedClip.trimStart) / selectedClip.speed;
    setPlayhead((offset?.start ?? 0) + elapsed);
    if (videoRef.current.currentTime >= selectedClip.trimEnd - 0.05 && playing) {
      videoRef.current.pause();
      advanceClip();
    }
  };

  const recordVoiceover = async () => {
    if (voiceRecording) {
      voiceRecorderRef.current?.stop();
      setVoiceRecording(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Voice recording is not supported in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      voiceStreamRef.current = stream;
      voicePartsRef.current = [];
      const recorder = new MediaRecorder(stream);
      voiceRecorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size) voicePartsRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const file = new File(voicePartsRef.current, `B-ADS-voiceover-${Date.now()}.webm`, { type: recorder.mimeType || "audio/webm" });
        const url = URL.createObjectURL(file);
        objectUrlsRef.current.push(url);
        const track: AudioLayer = {
          id: makeId(), name: file.name, url, file, duration: 10, trimStart: 0, trimEnd: 10,
          volume: 1, fadeIn: 0, fadeOut: 0,
        };
        commit({ ...projectRef.current, audio: [...projectRef.current.audio, track] });
        voiceStreamRef.current?.getTracks().forEach((trackItem) => trackItem.stop());
        voiceStreamRef.current = null;
        setNotice("Voiceover saved to the audio track.");
      };
      recorder.start();
      setVoiceRecording(true);
      setError("");
    } catch (recordError) {
      setError(recordError instanceof Error ? recordError.message : "Microphone permission was denied.");
    }
  };

  const makeAutoCaptions = () => {
    type RecognitionResult = { results: ArrayLike<ArrayLike<{ transcript: string }>> };
    type Recognition = {
      continuous: boolean;
      interimResults: boolean;
      onresult: ((event: RecognitionResult) => void) | null;
      onerror: ((event: { error?: string }) => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
    };
    type RecognitionWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    const speechWindow = window as RecognitionWindow;
    const RecognitionApi = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!RecognitionApi) {
      setNotice("Auto-captions are not available in this browser. Add captions manually in the Text track.");
      return;
    }
    const recognizer = new RecognitionApi();
    speechRef.current = recognizer;
    recognizer.continuous = true;
    recognizer.interimResults = false;
    recognizer.onresult = (event) => {
      const transcript = Array.from(event.results).map((result) => result[0]?.transcript ?? "").join(" ").trim();
      if (!transcript) return;
      const existing = projectRef.current.texts.find((layer) => layer.text.startsWith("Auto captions"));
      if (existing) {
        commit({ ...projectRef.current, texts: projectRef.current.texts.map((layer) => layer.id === existing.id ? { ...layer, text: `Auto captions: ${transcript}` } : layer) });
      } else {
        const layer: TextLayer = { id: makeId(), text: `Auto captions: ${transcript}`, x: 50, y: 82, size: 28, color: "#ffffff", font: "Arial", bold: true, animation: "fade", start: 0, duration: 30 };
        commit({ ...projectRef.current, texts: [...projectRef.current.texts, layer] });
        setSelectedTextId(layer.id);
      }
    };
    recognizer.onerror = (event) => setError(`Auto-caption recognition stopped${event.error ? `: ${event.error}` : "."}`);
    recognizer.onend = () => {
      setSpeechListening(false);
      setNotice("Auto-caption recording ended. Review the text track.");
    };
    recognizer.start();
    setSpeechListening(true);
    setNotice("Listening for captions. Speak clearly, then press Stop captions.");
  };

  const stopAutoCaptions = () => {
    speechRef.current?.stop();
    setSpeechListening(false);
  };

  const saveDraft = async () => {
    setBusy(true);
    setNotice("");
    setError("");
    try {
      const token = readToken();
      if (token) {
        const allFiles = [
          ...project.clips.map((clip) => clip.file),
          ...project.audio.map((track) => track.file),
          ...project.imageOverlays.map((overlay) => overlay.file),
        ];
        const totalBytes = allFiles.reduce((sum, file) => sum + file.size, 0);
        if (totalBytes > 15 * 1024 * 1024) throw new Error("Keep combined project media under 15 MB to save it to your B-ADS account.");
        const attachments = await Promise.all(allFiles.map((file) => new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not read project media."));
          reader.onerror = () => reject(new Error("Could not read project media."));
          reader.readAsDataURL(file);
        })));
        let attachmentIndex = 0;
        const content = {
          version: 1,
          project: {
            ...project,
            clips: project.clips.map((clip) => ({ ...clip, url: "", file: undefined, dataUrl: attachments[attachmentIndex++] })),
            audio: project.audio.map((track) => ({ ...track, url: "", file: undefined, dataUrl: attachments[attachmentIndex++] })),
            imageOverlays: project.imageOverlays.map((overlay) => ({ ...overlay, url: "", file: undefined, dataUrl: attachments[attachmentIndex++] })),
          },
        };
        const saved = await apiSaveProject({
          name: project.name.trim() || "Untitled edit",
          templateId: "editor",
          content: content as unknown as Record<string, unknown>,
        }, token);
        setProjects((current) => [saved, ...current.filter((item) => item.id !== saved.id)]);
        setNotice("Draft and media saved to your B-ADS account.");
      } else {
        const draft = JSON.stringify(project, (key, value: unknown) =>
          key === "file" || key === "url" ? undefined : value,
        );
        window.localStorage.setItem("bads_editor_draft", draft);
        setNotice("Draft saved in this browser. Sign in to persist uploaded media across devices.");
      }
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save your edit.");
    } finally {
      setBusy(false);
    }
  };

  const loadDraft = async (id: number) => {
    const saved = projects.find((item) => item.id === id);
    if (!saved) return setError("That saved draft is no longer available.");
    const value = saved.content.project;
    if (typeof value !== "object" || value === null) return setError("This saved draft has an unsupported format.");
    const stored = value as Record<string, unknown>;
    try {
      const restoreMedia = async (items: unknown, kind: "clip" | "audio" | "overlay") => {
        if (!Array.isArray(items)) return [];
        return Promise.all(items.map(async (item) => {
          if (typeof item !== "object" || item === null) throw new Error("Saved draft media is invalid.");
          const media = item as Record<string, unknown>;
          if (typeof media.dataUrl !== "string" || typeof media.name !== "string") throw new Error("Saved draft is missing its media file.");
          const response = await fetch(media.dataUrl);
          const blob = await response.blob();
          const file = new File([blob], media.name, { type: blob.type });
          const url = URL.createObjectURL(file);
          objectUrlsRef.current.push(url);
          if (kind === "clip") return { ...media, url, file, kind: media.kind === "image" ? "image" : "video" } as Clip;
          if (kind === "overlay") return { ...media, url, file } as ImageOverlay;
          return { ...media, url, file } as AudioLayer;
        }));
      };
      const clips = await restoreMedia(stored.clips, "clip") as Clip[];
      const audio = await restoreMedia(stored.audio, "audio") as AudioLayer[];
      const imageOverlays = await restoreMedia(stored.imageOverlays, "overlay") as ImageOverlay[];
      const next = { ...initialProject, ...stored, clips, audio, imageOverlays } as EditorProject;
      commit(next);
      setSelectedClipId(clips[0]?.id ?? null);
      setNotice(`Loaded draft “${saved.name}”.`);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load that draft.");
    }
  };

  const handoffToAds = (mode: "save" | "share") => {
    const firstText = project.texts[0]?.text ?? "";
    const payload = {
      shopName: project.name,
      headline: firstText || "My B-ADS video ad",
      description: firstText || "Video ad creative made with B-ADS Studio.",
      image: "",
      city: "Buea",
      target: "All",
      budget: 5000,
      mode,
    };
    window.localStorage.setItem("bads_editor_ad_draft", JSON.stringify(payload));
    setNotice(mode === "share"
      ? "Creative details copied to Create Ad. Complete your media URL, MoMo payment and submit for admin review."
      : "Ad details copied to Create Ad. Complete the campaign form to save it to My Ads.");
    router.push("/create-ad?source=editor");
  };

  const exportVideo = async (watermark: boolean) => {
    if (project.clips.length === 0) return setError("Upload a video or photo before exporting.");
    setBusy(true);
    setError("");
    setNotice("");
    setPlaying(false);
    videoRef.current?.pause();
    try {
      const recording = await recordTimeline(watermark);
      setNotice("Encoding MP4 in your browser…");
      const [{ FFmpeg }, { fetchFile, toBlobURL }] = await Promise.all([import("@ffmpeg/ffmpeg"), import("@ffmpeg/util")]);
      const ffmpeg = new FFmpeg();
      const base = "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd";
      try {
        await ffmpeg.load({
          coreURL: await toBlobURL(`${base}/ffmpeg-core.js`, "text/javascript"),
          wasmURL: await toBlobURL(`${base}/ffmpeg-core.wasm`, "application/wasm"),
        });
        await ffmpeg.writeFile("timeline.webm", await fetchFile(recording));
        const args = ["-i", "timeline.webm", "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p"];
        if (project.audio.length > 0) args.push("-c:a", "aac", "-b:a", "160k");
        else args.push("-an");
        args.push("bads-edit.mp4");
        await ffmpeg.exec(args);
        const data = await ffmpeg.readFile("bads-edit.mp4");
        if (typeof data === "string") throw new Error("The video encoder returned invalid MP4 data.");
        const mp4 = new Blob([new Uint8Array(data).buffer as ArrayBuffer], { type: "video/mp4" });
        const token = readToken();
        if (watermark) {
          if (token) setEntitlements(await apiUseFreeExport(token));
          else {
            if (freeUsed) throw new Error("Your free watermarked export has already been used on this browser.");
            window.localStorage.setItem("bads_editor_free_export", "1");
            setFreeUsed(true);
          }
        } else {
          if (!token) throw new Error("Log in and purchase an export or subscription before removing the watermark.");
          setEntitlements(await apiUsePaidExport(token));
        }
        const url = URL.createObjectURL(mp4);
        objectUrlsRef.current.push(url);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "b-ads-edit"}-${project.quality}p.mp4`;
        anchor.click();
        setNotice(`Your ${project.quality}p MP4 export is ready${watermark ? " with the B-ADS watermark" : ""}.`);
      } finally {
        ffmpeg.terminate();
      }
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : "Could not export this timeline.");
    } finally {
      setBusy(false);
    }
  };

  const recordTimeline = async (watermark: boolean): Promise<Blob> => {
    const dimensions = canvasDimensions(project);
    const canvas = document.createElement("canvas");
    canvas.width = dimensions.width;
    canvas.height = dimensions.height;
    const context = canvas.getContext("2d");
    if (!context || typeof canvas.captureStream !== "function" || typeof MediaRecorder === "undefined") {
      throw new Error("This browser cannot record video. Use the latest Chrome or Edge.");
    }
    const sources = await Promise.all(project.clips.map(async (clip) => {
      if (clip.kind === "image") {
        const image = new Image();
        image.src = clip.url;
        await new Promise<void>((resolve, reject) => {
          image.onload = () => resolve();
          image.onerror = () => reject(new Error(`Could not load ${clip.name}.`));
        });
        return { clip, image };
      }
      const video = document.createElement("video");
      video.muted = true;
      video.playsInline = true;
      video.preload = "auto";
      video.src = clip.url;
      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve();
        video.onerror = () => reject(new Error(`Could not load ${clip.name}.`));
      });
      return { clip, video };
    }));
    const overlayImages = await Promise.all(project.imageOverlays.map(async (overlay) => {
      const image = new Image();
      image.src = overlay.url;
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error(`Could not load overlay ${overlay.name}.`));
      });
      return { overlay, image };
    }));
    const canvasStream = canvas.captureStream(30);
    const audioContext = project.audio.length ? new AudioContext() : null;
    if (audioContext) await audioContext.resume();
    const audioElements: { element: HTMLAudioElement; track: AudioLayer }[] = [];
    for (const track of project.audio) {
      if (!audioContext) continue;
      const element = new Audio(track.url);
      element.preload = "auto";
      await new Promise<void>((resolve, reject) => {
        element.onloadedmetadata = () => resolve();
        element.onerror = () => reject(new Error(`Could not load audio ${track.name}.`));
        element.load();
      });
      element.currentTime = track.trimStart;
      const source = audioContext.createMediaElementSource(element);
      const gain = audioContext.createGain();
      const start = audioContext.currentTime;
      const fadeIn = Math.max(0, track.fadeIn);
      const fadeOut = Math.max(0, track.fadeOut);
      gain.gain.setValueAtTime(fadeIn ? 0 : track.volume, start);
      if (fadeIn) gain.gain.linearRampToValueAtTime(track.volume, start + fadeIn);
      if (fadeOut && totalDuration > fadeOut) {
        gain.gain.setValueAtTime(track.volume, start + totalDuration - fadeOut);
        gain.gain.linearRampToValueAtTime(0, start + totalDuration);
      }
      source.connect(gain);
      gain.connect(audioContext.destination);
      const mediaStream = audioContext.createMediaStreamDestination();
      gain.connect(mediaStream);
      mediaStream.stream.getAudioTracks().forEach((audioTrack) => canvasStream.addTrack(audioTrack));
      audioElements.push({ element, track });
    }
    const mimeType = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find((type) => MediaRecorder.isTypeSupported(type));
    if (!mimeType) throw new Error("This browser does not support WebM recording.");
    const chunks: BlobPart[] = [];
    const recorder = new MediaRecorder(canvasStream, { mimeType, videoBitsPerSecond: project.quality === 1080 ? 8_000_000 : 5_000_000 });
    const offsets: { id: string; start: number; end: number }[] = [];
    let cursor = 0;
    project.clips.forEach((clip) => {
      offsets.push({ id: clip.id, start: cursor, end: cursor + clipSeconds(clip) });
      cursor += clipSeconds(clip);
    });
    const startTime = performance.now();
    let currentSourceId = "";
    const frame = (now: number) => {
      const time = (now - startTime) / 1000;
      if (time >= totalDuration) {
        recorder.stop();
        audioElements.forEach(({ element }) => element.pause());
        return;
      }
      const activeOffset = offsets.find((item) => time >= item.start && time < item.end) ?? offsets[offsets.length - 1];
      const active = sources.find((item) => item.clip.id === activeOffset.id);
      const localTime = time - activeOffset.start;
      context.save();
      context.fillStyle = "#09090b";
      context.fillRect(0, 0, canvas.width, canvas.height);
      const source = active?.clip.kind === "image" ? active.image : active?.video;
      const sourceWidth = source instanceof HTMLVideoElement ? source.videoWidth : source?.naturalWidth ?? 0;
      const sourceHeight = source instanceof HTMLVideoElement ? source.videoHeight : source?.naturalHeight ?? 0;
      if (source && sourceWidth > 0 && sourceHeight > 0 && active) {
        const scale = project.crop === "cover"
          ? Math.max(canvas.width / sourceWidth, canvas.height / sourceHeight)
          : Math.min(canvas.width / sourceWidth, canvas.height / sourceHeight);
        const transitionProgress = Math.min(1, localTime / 0.5);
        context.globalAlpha = project.transition === "fade" && localTime < 0.5 ? transitionProgress : 1;
        const zoomFactor = project.transition === "zoom" && localTime < 0.5 ? 1 + (1 - transitionProgress) * 0.12 : 1;
        const spin = project.transition === "spin" && localTime < 0.5 ? (1 - transitionProgress) * 0.1 : 0;
        const slide = project.transition === "slide" && localTime < 0.5 ? (1 - transitionProgress) * canvas.width * 0.12 : 0;
        context.translate(canvas.width / 2 + slide, canvas.height / 2);
        context.rotate((project.rotation * Math.PI) / 180 + spin);
        context.scale((project.flipX ? -1 : 1) * zoomFactor, (project.flipY ? -1 : 1) * zoomFactor);
        const glitch = project.transition === "glitch" && localTime < 0.5 ? ` hue-rotate(${Math.round((1 - transitionProgress) * 55)}deg)` : "";
        context.filter = `${filterCss[project.filter] ?? "none"} brightness(${project.brightness / 100}) contrast(${project.contrast / 100 + project.sharpness / 500}) saturate(${project.saturation / 100})${glitch}`;
        const drawWidth = sourceWidth * scale;
        const drawHeight = sourceHeight * scale;
        context.drawImage(source, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
        context.filter = "none";
        context.setTransform(1, 0, 0, 1, 0, 0);
        project.texts.filter((layer) => time >= layer.start && time <= layer.start + layer.duration).forEach((layer) => {
          const age = time - layer.start;
          const textAlpha = layer.animation === "fade" ? Math.min(1, age / 0.35) : 1;
          const slideOffset = layer.animation === "slide" ? Math.max(0, 1 - age / 0.35) * canvas.width * 0.08 : 0;
          const bounceOffset = layer.animation === "bounce" && age < 0.5 ? Math.sin((age / 0.5) * Math.PI) * canvas.height * 0.025 : 0;
          context.globalAlpha = textAlpha;
          context.fillStyle = "rgba(0,0,0,.42)";
          context.fillRect(canvas.width * (layer.x / 100 - 0.42) + slideOffset, canvas.height * (layer.y / 100 - 0.06) - bounceOffset, canvas.width * 0.84, canvas.height * 0.12);
          context.textAlign = "center";
          context.textBaseline = "middle";
          context.font = `${layer.bold ? "700" : "400"} ${Math.round(canvas.width * layer.size / 1000)}px ${layer.font}`;
          context.fillStyle = layer.color;
          context.fillText(layer.text.slice(0, 80), canvas.width * layer.x / 100 + slideOffset, canvas.height * layer.y / 100 - bounceOffset, canvas.width * 0.82);
          context.globalAlpha = 1;
        });
        project.stickers.forEach((sticker) => {
          context.font = `${Math.round(canvas.width * sticker.size / 500)}px Arial`;
          context.textAlign = "center";
          context.fillText(sticker.emoji, canvas.width * sticker.x / 100, canvas.height * sticker.y / 100);
        });
        overlayImages.forEach(({ overlay, image }) => {
          const size = canvas.width * overlay.size / 100;
          context.drawImage(image, canvas.width * overlay.x / 100 - size / 2, canvas.height * overlay.y / 100 - size / 2, size, size);
        });
        if (watermark) {
          context.globalAlpha = 0.8;
          context.font = `700 ${Math.round(canvas.width * 0.035)}px Arial`;
          context.textAlign = "right";
          context.fillStyle = "#ffffff";
          context.fillText("B-ADS", canvas.width * 0.95, canvas.height * 0.06);
        }
        context.globalAlpha = 1;
        context.restore();
        if (source instanceof HTMLVideoElement) {
          const mediaTime = active.clip.trimStart + localTime * active.clip.speed;
          if (Math.abs(source.currentTime - mediaTime) > 0.25) {
            try { source.currentTime = mediaTime; } catch { /* the decoder may be seeking */ }
          }
          if (currentSourceId !== active.clip.id) {
            sources.forEach((item) => {
              if (item.clip.kind === "video") item.video?.pause();
            });
            source.playbackRate = active.clip.speed;
            source.play().catch(() => undefined);
            currentSourceId = active.clip.id;
          }
        }
      } else {
        context.fillStyle = "#f0d48a";
        context.font = "700 36px Arial";
        context.textAlign = "center";
        context.fillText("B-ADS", canvas.width / 2, canvas.height / 2);
        context.restore();
      }
      requestAnimationFrame(frame);
    };
    const result = new Promise<Blob>((resolve, reject) => {
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      recorder.onerror = () => reject(new Error("The browser could not record this timeline."));
      recorder.onstop = () => {
        canvasStream.getTracks().forEach((track) => track.stop());
        audioElements.forEach(({ element }) => element.pause());
        audioContext?.close();
        resolve(new Blob(chunks, { type: mimeType }));
      };
    });
    recorder.start(250);
    audioElements.forEach(({ element }) => element.play().catch(() => undefined));
    requestAnimationFrame(frame);
    return result;
  };

  const filterStyle = `${filterCss[project.filter] ?? "none"} brightness(${project.brightness / 100}) contrast(${project.contrast / 100 + project.sharpness / 500}) saturate(${project.saturation / 100})`;
  const previewStyle: CSSProperties = {
    filter: filterStyle,
    objectFit: project.crop,
    transform: `rotate(${project.rotation}deg) scale(${project.flipX ? -1 : 1},${project.flipY ? -1 : 1})`,
  };

  const selectTemplate = (title: string, icon: string) => {
    const firstText = project.texts[0];
    const texts = firstText
      ? project.texts.map((layer, index) => index === 0 ? { ...layer, text: `${title} in Cameroon` } : layer)
      : [{ id: makeId(), text: `${title} in Cameroon`, x: 50, y: 74, size: 40, color: "#ffffff", font: "Arial", bold: true, animation: "fade" as const, start: 0, duration: 5 }];
    commit({ ...projectRef.current, name: `${title} template`, texts, stickers: [...project.stickers, { id: makeId(), emoji: icon, x: 78, y: 28, size: 42 }] });
    setSelectedTextId(texts[0].id);
    setNotice(`${title} template applied.`);
  };

  const currentClipOffset = clipOffsets.find((item) => item.clip.id === selectedClip?.id);
  const remainingFree = entitlements ? entitlements.remainingExports > 0 : !freeUsed;
  const canExportWithoutWatermark = entitlements?.canExportWithoutWatermark === true;

  return (
    <div className="page-shell pb-16 pt-6 sm:pt-10">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c5a3ff]">B-ADS Studio · Editor</p>
          <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Make a video ad</h1>
          <p className="mt-2 text-sm text-[#a4a198]">Edit clips, captions and audio in one mobile-friendly timeline.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="outline-button min-h-10 px-3 text-sm" disabled={!pastRef.current.length} onClick={undo}>Undo</button>
          <button type="button" className="outline-button min-h-10 px-3 text-sm" disabled={!futureRef.current.length} onClick={redo}>Redo</button>
          <Link href="/studio" className="outline-button min-h-10 px-4 text-sm">Simple Studio</Link>
        </div>
      </header>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(300px,.65fr)]">
        <section className="glass-card rounded-3xl p-3 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="min-w-[180px] flex-1 text-xs text-[#a4a198]">Project title
              <input className="field mt-1.5" maxLength={70} value={project.name} onChange={(event) => patch("name", event.target.value)} />
            </label>
            <div className="flex gap-2">
              <label className="outline-button min-h-10 cursor-pointer px-3 text-xs">Upload media<input className="sr-only" type="file" accept="image/*,video/*" multiple onChange={addMedia} /></label>
              <button type="button" className="outline-button min-h-10 px-3 text-xs" disabled={!selectedClip} onClick={togglePlayback}>{playing ? "Pause" : "Play"}</button>
            </div>
          </div>

          <div className="mt-4 flex min-h-[300px] items-center justify-center rounded-2xl bg-[#050505] p-3 sm:min-h-[440px]">
            <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#15131a]" style={{ aspectRatio: project.ratio === "9:16" ? "9 / 16" : project.ratio === "1:1" ? "1 / 1" : "16 / 9", width: project.ratio === "9:16" ? "min(100%, 300px)" : "min(100%, 620px)", maxHeight: "68vh" }}>
              {selectedClip?.kind === "video" && <video ref={videoRef} key={selectedClip.id} src={selectedClip.url} playsInline muted preload="metadata" className="absolute inset-0 h-full w-full" style={previewStyle} onTimeUpdate={handleVideoTime} onEnded={advanceClip} onLoadedMetadata={() => { if (videoRef.current && selectedClip) videoRef.current.currentTime = selectedClip.trimStart; }} />}
              {selectedClip?.kind === "image" && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={selectedClip.url} alt={selectedClip.name} className="absolute inset-0 h-full w-full" style={previewStyle} />
              )}
              {project.texts.filter((layer) => !selectedText || layer.id === selectedText.id).map((layer) => (
                <div key={layer.id} className={`editor-text-${layer.animation} absolute max-w-[86%] -translate-x-1/2 -translate-y-1/2 rounded-lg bg-black/35 px-3 py-2 text-center`} style={{ left: `${layer.x}%`, top: `${layer.y}%`, color: layer.color, fontSize: `${Math.max(12, layer.size / 2)}px`, fontFamily: layer.font, fontWeight: layer.bold ? 700 : 400 }}>
                  {layer.text}
                </div>
              ))}
              {project.stickers.map((sticker) => <span key={sticker.id} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${sticker.x}%`, top: `${sticker.y}%`, fontSize: `${sticker.size}px` }}>{sticker.emoji}</span>)}
              {project.imageOverlays.map((overlay) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={overlay.id} src={overlay.url} alt={overlay.name} className="absolute -translate-x-1/2 -translate-y-1/2 rounded-lg object-contain" style={{ left: `${overlay.x}%`, top: `${overlay.y}%`, width: `${overlay.size}%`, maxHeight: "24%" }} />
              ))}
              {!(entitlements?.canExportWithoutWatermark) && <span className="absolute right-2 top-2 rounded bg-black/60 px-2 py-1 text-[10px] font-bold tracking-widest">B-ADS</span>}
              {!selectedClip && <div className="absolute inset-0 grid place-items-center p-8 text-center text-sm text-[#a4a198]">Upload video clips or photos to start your edit.</div>}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button type="button" className="outline-button min-h-10 px-3 text-xs" disabled={!selectedClip} onClick={splitClip}>Split</button>
              <button type="button" className="outline-button min-h-10 px-3 text-xs" disabled={!selectedClip} onClick={duplicateSelectedClip}>Duplicate</button>
              <button type="button" className="outline-button min-h-10 px-3 text-xs" disabled={!selectedClip} onClick={deleteSelectedClip}>Delete</button>
              <button type="button" className="outline-button min-h-10 px-3 text-xs" disabled={!selectedClip || activeClipIndex === 0} onClick={() => selectedClip && moveClip(selectedClip.id, -1)}>Move earlier</button>
              <button type="button" className="outline-button min-h-10 px-3 text-xs" disabled={!selectedClip || activeClipIndex >= project.clips.length - 1} onClick={() => selectedClip && moveClip(selectedClip.id, 1)}>Move later</button>
            </div>
            <label className="flex items-center gap-2 text-xs text-[#a4a198]">Timeline zoom
              <input type="range" min="0.5" max="2.5" step="0.1" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} className="w-24 accent-[#c5a3ff]" />
            </label>
          </div>

          <section className="mt-4 rounded-2xl border border-white/10 bg-black/20 p-3 sm:p-4" aria-label="Video timeline">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">Timeline <span className="ml-2 text-xs font-normal text-[#8e8a80]">{totalDuration.toFixed(1)}s</span></h2>
              <span className="text-xs text-[#a4a198]">Drag clips to reorder · trim selected clip below</span>
            </div>
            <div className="space-y-2 overflow-x-auto pb-2">
              {[
                { label: "VIDEO", color: "bg-[#a979ee]/70", items: project.clips },
                { label: "AUDIO", color: "bg-[#6b9f82]/80", items: project.audio },
                { label: "TEXT", color: "bg-[#d8ad4c]/80", items: project.texts },
                { label: "STICKER", color: "bg-[#5c9db8]/80", items: [...project.stickers, ...project.imageOverlays] },
              ].map((track) => (
                <div key={track.label} className="flex min-w-max items-center gap-2">
                  <span className="w-[62px] shrink-0 text-[9px] font-bold tracking-wider text-[#a4a198]">{track.label}</span>
                  <div className="flex min-h-10 flex-1 items-center gap-1 rounded-lg bg-white/[0.035] p-1">
                    {track.items.map((item, index) => {
                      const clip = "trimEnd" in item ? item as Clip : null;
                      const layerName = clip?.name ?? ("emoji" in item ? item.emoji : "text" in item ? item.text : ("name" in item ? item.name : "Track"));
                      return <button key={item.id} type="button" draggable={Boolean(clip)} onDragStart={() => { draggingClipRef.current = item.id; }} onDragOver={(event) => event.preventDefault()} onDrop={() => clip && onDropClip(clip.id)} onClick={() => {
                        if (clip) {
                          setSelectedClipId(clip.id);
                          setPlayhead(clipOffsets.find((offset) => offset.clip.id === clip.id)?.start ?? 0);
                        } else if ("text" in item) setSelectedTextId(item.id);
                        else setNotice(`${layerName} selected.`);
                      }} className={`h-8 truncate rounded px-2 text-left text-[10px] ${track.color} ${clip?.id === selectedClipId ? "ring-2 ring-white" : ""}`} style={{ width: `${Math.max(68, (clip ? clipSeconds(clip) : 3) * 24 * zoom)}px` }}>{index + 1}. {layerName}</button>;
                    })}
                    {track.items.length === 0 && <span className="px-2 text-[10px] text-[#68665f]">Add a {track.label.toLowerCase()} layer</span>}
                  </div>
                </div>
              ))}
            </div>
            <label className="mt-3 block text-xs text-[#a4a198]">Playhead · {playhead.toFixed(1)}s
              <input type="range" min="0" max={Math.max(totalDuration, 0.1)} step="0.1" value={Math.min(playhead, totalDuration)} onChange={(event) => {
                const next = Number(event.target.value);
                setPlayhead(next);
                const active = clipOffsets.find((offset) => next >= offset.start && next <= offset.end);
                if (active) {
                  setSelectedClipId(active.clip.id);
                  if (active.clip.kind === "video" && videoRef.current) videoRef.current.currentTime = active.clip.trimStart + (next - active.start) * active.clip.speed;
                }
              }} className="mt-1 w-full accent-[#c5a3ff]" />
            </label>
            {selectedClip && (
              <div className="mt-3 grid gap-3 border-t border-white/[0.08] pt-3 sm:grid-cols-2">
                <label className="text-xs text-[#a4a198]">Trim start · {selectedClip.trimStart.toFixed(1)}s
                  <input type="range" min="0" max={Math.max(selectedClip.trimStart, selectedClip.trimEnd - 0.2)} step="0.1" value={selectedClip.trimStart} onChange={(event) => updateSelectedClip((clip) => ({ ...clip, trimStart: Math.min(Number(event.target.value), clip.trimEnd - 0.1) }))} className="mt-2 w-full accent-[#c5a3ff]" />
                </label>
                <label className="text-xs text-[#a4a198]">Trim end · {selectedClip.trimEnd.toFixed(1)}s
                  <input type="range" min={Math.min(selectedClip.trimEnd, selectedClip.trimStart + 0.2)} max={selectedClip.duration} step="0.1" value={selectedClip.trimEnd} onChange={(event) => updateSelectedClip((clip) => ({ ...clip, trimEnd: Math.max(Number(event.target.value), clip.trimStart + 0.1) }))} className="mt-2 w-full accent-[#c5a3ff]" />
                </label>
              </div>
            )}
          </section>

          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="outline-button min-h-10 px-3 text-xs" disabled={busy} onClick={saveDraft}>{busy ? "Saving…" : "Save Draft"}</button>
            <button type="button" className="outline-button min-h-10 px-3 text-xs" onClick={() => handoffToAds("save")}>Save to My Ads</button>
            <button type="button" className="outline-button min-h-10 px-3 text-xs" onClick={() => handoffToAds("share")}>Share to Feed</button>
            <button type="button" className="purple-button min-h-10 px-3 text-xs" disabled={busy || project.clips.length === 0 || !remainingFree} onClick={() => exportVideo(true)}>{busy ? "Exporting…" : "Export free · watermark"}</button>
            <button type="button" className="gold-button min-h-10 px-3 text-xs" disabled={busy || project.clips.length === 0} onClick={() => canExportWithoutWatermark ? exportVideo(false) : router.push("/checkout?purchase=EXPORT_SINGLE")}>
              {busy ? "Exporting…" : canExportWithoutWatermark ? "Export HD · no watermark" : "Pay 1,000 FCFA to Download HD"}
            </button>
          </div>
        </section>

        <aside className="space-y-4">
          <section className="glass-card rounded-2xl p-4 sm:p-5">
            <h2 className="font-semibold">Canvas & speed</h2>
            <div className="mt-3 grid grid-cols-3 gap-2">{(["9:16", "1:1", "16:9"] as const).map((ratio) => <button key={ratio} type="button" aria-pressed={project.ratio === ratio} onClick={() => patch("ratio", ratio)} className={`rounded-xl border py-2 text-xs ${project.ratio === ratio ? "border-[#c5a3ff]/70 text-[#e2d2ff]" : "border-white/10 text-[#a4a198]"}`}>{ratio}</button>)}</div>
            <div className="mt-3 flex gap-2"><button type="button" className={`outline-button flex-1 text-xs ${project.quality === 720 ? "border-[#c5a3ff]/60" : ""}`} onClick={() => patch("quality", 720)}>720p HD</button><button type="button" className={`outline-button flex-1 text-xs ${project.quality === 1080 ? "border-[#c5a3ff]/60" : ""}`} onClick={() => patch("quality", 1080)}>1080p Full HD</button></div>
            <label className="mt-3 block text-xs text-[#a4a198]">Selected clip speed
              <div className="mt-2 grid grid-cols-4 gap-1">{speedOptions.map((speed) => <button key={speed} type="button" disabled={!selectedClip} aria-pressed={selectedClip?.speed === speed} onClick={() => updateSelectedClip((clip) => ({ ...clip, speed }))} className={`rounded-lg border py-2 text-xs ${selectedClip?.speed === speed ? "border-[#c5a3ff]/60 text-[#d9c2ff]" : "border-white/10"}`}>{speed}x</button>)}</div>
            </label>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" className="outline-button text-xs" onClick={() => patch("rotation", (project.rotation + 90) % 360)}>Rotate 90°</button>
              <button type="button" className="outline-button text-xs" onClick={() => patch("crop", project.crop === "cover" ? "contain" : "cover")}>Crop: {project.crop}</button>
              <button type="button" className="outline-button text-xs" onClick={() => patch("flipX", !project.flipX)}>Flip horizontal</button>
              <button type="button" className="outline-button text-xs" onClick={() => patch("flipY", !project.flipY)}>Flip vertical</button>
            </div>
          </section>

          <section className="glass-card rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2"><h2 className="font-semibold">Text & captions</h2><button type="button" className="outline-button min-h-9 px-3 text-xs" onClick={addText}>+ Add Text</button></div>
            <div className="mt-3 flex flex-wrap gap-2"><button type="button" className="outline-button min-h-9 px-3 text-xs" onClick={makeAutoCaptions}>{speechListening ? "Listening…" : "Auto-captions"}</button>{speechListening && <button type="button" className="outline-button min-h-9 px-3 text-xs" onClick={stopAutoCaptions}>Stop captions</button>}</div>
            {selectedText && <div className="mt-3 space-y-3">
              <label className="block text-xs text-[#a4a198]">Text<input className="field mt-1" maxLength={100} value={selectedText.text} onChange={(event) => updateText("text", event.target.value)} /></label>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs text-[#a4a198]">Font<select className="field mt-1" value={selectedText.font} onChange={(event) => updateText("font", event.target.value)}><option>Arial</option><option>Georgia</option><option>Impact</option><option>Trebuchet MS</option></select></label>
                <label className="text-xs text-[#a4a198]">Animation<select className="field mt-1" value={selectedText.animation} onChange={(event) => updateText("animation", event.target.value as TextLayer["animation"])}><option value="fade">Fade</option><option value="slide">Slide</option><option value="bounce">Bounce</option></select></label>
                <label className="text-xs text-[#a4a198]">Size<input className="field mt-1" type="range" min="18" max="72" value={selectedText.size} onChange={(event) => updateText("size", Number(event.target.value))} /></label>
                <label className="text-xs text-[#a4a198]">Colour<input className="field mt-1 h-11 p-1" type="color" value={selectedText.color} onChange={(event) => updateText("color", event.target.value)} /></label>
              </div>
              <div className="flex gap-2"><button type="button" className={`outline-button flex-1 text-xs ${selectedText.bold ? "border-[#c5a3ff]/60" : ""}`} onClick={() => updateText("bold", !selectedText.bold)}>Bold</button><button type="button" className="outline-button flex-1 text-xs" onClick={() => { commit({ ...projectRef.current, texts: projectRef.current.texts.filter((layer) => layer.id !== selectedText.id) }); setSelectedTextId(null); setNotice("Text layer deleted."); }}>Delete text</button></div>
              <label className="block text-xs text-[#a4a198]">Start · {selectedText.start.toFixed(1)}s
                <input className="mt-1 w-full accent-[#c5a3ff]" type="range" min="0" max={Math.max(0, totalDuration)} step="0.1" value={selectedText.start} onChange={(event) => updateText("start", Number(event.target.value))} />
              </label>
              <label className="block text-xs text-[#a4a198]">On-screen duration · {selectedText.duration.toFixed(1)}s
                <input className="mt-1 w-full accent-[#c5a3ff]" type="range" min="0.5" max="30" step="0.5" value={selectedText.duration} onChange={(event) => updateText("duration", Number(event.target.value))} />
              </label>
            </div>}
            {project.texts.length > 1 && <div className="mt-3 flex flex-wrap gap-1">{project.texts.map((layer) => <button type="button" key={layer.id} className="rounded-full border border-white/10 px-2 py-1 text-[10px]" onClick={() => setSelectedTextId(layer.id)}>{layer.text.slice(0, 18)}</button>)}</div>}
          </section>

          <section className="glass-card rounded-2xl p-4 sm:p-5">
            <h2 className="font-semibold">Filters & effects</h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <label className="text-xs text-[#a4a198]">Filter<select className="field mt-1" value={project.filter} onChange={(event) => patch("filter", event.target.value)}>{filterPresets.map((filter) => <option key={filter}>{filter}</option>)}</select></label>
              <label className="text-xs text-[#a4a198]">Transition<select className="field mt-1" value={project.transition} onChange={(event) => patch("transition", event.target.value as EditorProject["transition"])}><option value="fade">Fade</option><option value="slide">Slide</option><option value="zoom">Zoom</option><option value="spin">Spin</option><option value="glitch">Glitch</option></select></label>
            </div>
            {([
              ["brightness", "Brightness"], ["contrast", "Contrast"], ["saturation", "Saturation"], ["sharpness", "Sharpness"],
            ] as const).map(([key, label]) => <label key={key} className="mt-3 block text-xs text-[#a4a198]">{label} · {project[key]}
              <input className="mt-1 w-full accent-[#c5a3ff]" type="range" min="0" max="200" value={project[key]} onChange={(event) => patch(key, Number(event.target.value))} />
            </label>)}
            <p className="mt-2 text-[10px] text-[#77746b]">Sharpness is approximated with contrast in the browser renderer.</p>
          </section>

          <section className="glass-card rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2"><h2 className="font-semibold">Audio track</h2><label className="outline-button min-h-9 cursor-pointer px-3 text-xs">Upload audio<input className="sr-only" type="file" accept="audio/*" onChange={selectAudio} /></label></div>
            <div className="mt-2 flex flex-wrap gap-2"><button type="button" className="outline-button min-h-9 px-3 text-xs" onClick={addLibraryTrack}>Add B-ADS loop</button><button type="button" className="outline-button min-h-9 px-3 text-xs" onClick={recordVoiceover}>{voiceRecording ? "Stop voiceover" : "Record voiceover"}</button><label className="outline-button min-h-9 cursor-pointer px-3 text-xs">Add logo / image<input className="sr-only" type="file" accept="image/*" onChange={selectImageOverlay} /></label></div>
            {project.audio.map((track) => <div key={track.id} className="mt-3 rounded-xl border border-white/10 p-3">
              <div className="flex items-center justify-between gap-2"><span className="truncate text-xs">{track.name}</span><button type="button" className="text-xs text-red-200" onClick={() => commit({ ...projectRef.current, audio: projectRef.current.audio.filter((item) => item.id !== track.id) })}>Remove</button></div>
              <audio className="mt-2 w-full" controls src={track.url} />
              <div className="mt-2 grid grid-cols-2 gap-2">
                <label className="text-[10px] text-[#a4a198]">Trim in · {track.trimStart.toFixed(1)}s
                  <input type="range" min="0" max={Math.max(0, track.trimEnd - 0.1)} step="0.1" value={track.trimStart} onChange={(event) => commit({ ...projectRef.current, audio: projectRef.current.audio.map((item) => item.id === track.id ? { ...item, trimStart: Math.min(Number(event.target.value), item.trimEnd - 0.1) } : item) })} className="w-full accent-[#c5a3ff]" />
                </label>
                <label className="text-[10px] text-[#a4a198]">Trim out · {track.trimEnd.toFixed(1)}s
                  <input type="range" min={Math.min(track.duration, track.trimStart + 0.1)} max={track.duration} step="0.1" value={track.trimEnd} onChange={(event) => commit({ ...projectRef.current, audio: projectRef.current.audio.map((item) => item.id === track.id ? { ...item, trimEnd: Math.max(Number(event.target.value), item.trimStart + 0.1) } : item) })} className="w-full accent-[#c5a3ff]" />
                </label>
              </div>
              <label className="mt-2 block text-[10px] text-[#a4a198]">Volume · {Math.round(track.volume * 100)}%
                <input type="range" min="0" max="1" step="0.05" value={track.volume} onChange={(event) => commit({ ...projectRef.current, audio: projectRef.current.audio.map((item) => item.id === track.id ? { ...item, volume: Number(event.target.value) } : item) })} className="w-full accent-[#c5a3ff]" />
              </label>
              <div className="mt-2 grid grid-cols-2 gap-2"><label className="text-[10px] text-[#a4a198]">Fade in<input type="number" min="0" max="10" step=".1" value={track.fadeIn} onChange={(event) => commit({ ...projectRef.current, audio: projectRef.current.audio.map((item) => item.id === track.id ? { ...item, fadeIn: Number(event.target.value) } : item) })} className="field mt-1" /></label><label className="text-[10px] text-[#a4a198]">Fade out<input type="number" min="0" max="10" step=".1" value={track.fadeOut} onChange={(event) => commit({ ...projectRef.current, audio: projectRef.current.audio.map((item) => item.id === track.id ? { ...item, fadeOut: Number(event.target.value) } : item) })} className="field mt-1" /></label></div>
            </div>)}
          </section>

          <section className="glass-card rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between"><h2 className="font-semibold">Stickers & templates</h2></div>
            <div className="mt-3 flex flex-wrap gap-2">{emojiOptions.map((emoji) => <button type="button" key={emoji} aria-label={`Add ${emoji} sticker`} className="h-10 w-10 rounded-xl border border-white/10 text-xl hover:border-[#c5a3ff]/60" onClick={() => addSticker(emoji)}>{emoji}</button>)}</div>
            {project.stickers.map((sticker) => <div key={sticker.id} className="mt-2 flex items-center justify-between rounded-lg bg-white/[0.04] px-3 py-2 text-xs"><span>{sticker.emoji} Sticker</span><button type="button" onClick={() => commit({ ...projectRef.current, stickers: projectRef.current.stickers.filter((item) => item.id !== sticker.id) })}>Remove</button></div>)}
            {project.imageOverlays.map((overlay) => <div key={overlay.id} className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-white/[0.04] px-3 py-2 text-xs"><span className="truncate">{overlay.name}</span><button type="button" className="shrink-0 text-red-200" onClick={() => commit({ ...projectRef.current, imageOverlays: projectRef.current.imageOverlays.filter((item) => item.id !== overlay.id) })}>Remove</button></div>)}
            <div className="mt-4 grid grid-cols-2 gap-2">{capcutTemplates.map((template) => <button key={template.title} type="button" className="rounded-xl border border-white/10 p-3 text-left hover:border-[#c5a3ff]/50" onClick={() => selectTemplate(template.title, template.icon)}><span className="text-xl" style={{ color: template.color }}>{template.icon}</span><span className="ml-2 text-xs">{template.title}</span></button>)}</div>
            <div className="mt-3 grid grid-cols-2 gap-2">{adTemplates.slice(0, 5).map((template) => <button key={template.id} type="button" className="rounded-xl border border-white/10 px-3 py-2 text-xs hover:border-[#c5a3ff]/50" onClick={() => selectTemplate(template.title, template.icon)}>{template.icon} {template.title}</button>)}</div>
            <button type="button" className="outline-button mt-3 w-full text-xs" onClick={() => setNotice("Background removal is coming soon. Use a solid green-screen backdrop in your source clip for now.")}>Green screen / background remover · Coming Soon</button>
          </section>

          <section className="glass-card rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2"><h2 className="font-semibold">Saved drafts</h2><button type="button" className="text-xs text-[#d9c2ff]" onClick={() => {
              const token = readToken();
              if (!token) return setNotice("Sign in to load account drafts.");
              apiGetProjects(token).then(setProjects).catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "Could not refresh drafts."));
            }}>Refresh</button></div>
            <div className="mt-2 space-y-2">{projects.filter((item) => item.templateId === "editor").map((item) => <button key={item.id} type="button" className="block w-full truncate rounded-lg border border-white/10 p-2 text-left text-xs" onClick={() => loadDraft(item.id)}>{item.name} · {new Date(item.updatedAt).toLocaleDateString()}</button>)}
              {projects.filter((item) => item.templateId === "editor").length === 0 && <p className="text-xs text-[#8e8a80]">Save a draft to find it here next time.</p>}
            </div>
          </section>
        </aside>
      </div>

      {error && <p role="alert" className="fixed bottom-4 left-1/2 z-[80] w-[min(90%,560px)] -translate-x-1/2 rounded-xl border border-red-400/40 bg-[#231012] p-3 text-sm text-red-100 shadow-xl">{error}<button type="button" className="ml-3 font-semibold" onClick={() => setError("")}>Dismiss</button></p>}
      {notice && <p role="status" className="fixed bottom-4 left-1/2 z-[70] w-[min(90%,560px)] -translate-x-1/2 rounded-xl border border-[#c5a3ff]/35 bg-[#171320] p-3 text-sm text-[#e2d2ff] shadow-xl">{notice}<button type="button" className="ml-3 font-semibold" onClick={() => setNotice("")}>×</button></p>}
      <span className="sr-only" aria-live="polite">Timeline history {historyVersion} · playhead {playhead.toFixed(1)} seconds {currentClipOffset ? `of ${currentClipOffset.end.toFixed(1)}` : ""}</span>
    </div>
  );
}
