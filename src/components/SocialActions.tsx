"use client";

import { useEffect, useState, type FormEvent } from "react";

type Comment = { text: string; createdAt: string };

type SocialActionsProps = {
  id: string;
  name: string;
  shareUrl: string;
};

function readComments(key: string): Comment[] {
  const stored = window.localStorage.getItem(key);
  if (!stored) return [];
  const value: unknown = JSON.parse(stored);
  if (!Array.isArray(value)) throw new Error("Saved comments have an invalid format.");
  return value.filter((item): item is Comment =>
    typeof item === "object" && item !== null
    && "text" in item && typeof item.text === "string"
    && "createdAt" in item && typeof item.createdAt === "string",
  );
}

export default function SocialActions({ id, name, shareUrl }: SocialActionsProps) {
  const suffix = encodeURIComponent(id);
  const likedKey = `bads:liked:${suffix}`;
  const savedKey = `bads:saved:${suffix}`;
  const followedKey = `bads:followed:${encodeURIComponent(name)}`;
  const commentsKey = `bads:comments:${suffix}`;
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [followed, setFollowed] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState("");
  const [showComments, setShowComments] = useState(false);
  const [status, setStatus] = useState("");
  const [copiedUrl, setCopiedUrl] = useState("");

  useEffect(() => {
    try {
      setLiked(window.localStorage.getItem(likedKey) === "1");
      setSaved(window.localStorage.getItem(savedKey) === "1");
      setFollowed(window.localStorage.getItem(followedKey) === "1");
      setComments(readComments(commentsKey));
    } catch (error) {
      console.error("Could not read this browser's saved B-ADS interactions.", error);
      setStatus("Saved interactions could not be loaded from this browser.");
    }
  }, [commentsKey, followedKey, likedKey, savedKey]);

  const toggle = (
    key: string,
    current: boolean,
    setValue: (value: boolean) => void,
    positive: string,
    negative: string,
  ) => {
    const next = !current;
    try {
      window.localStorage.setItem(key, next ? "1" : "0");
      setValue(next);
      setStatus(next ? positive : negative);
      setCopiedUrl("");
    } catch (error) {
      console.error("Could not save this B-ADS interaction.", error);
      setStatus("This browser could not save the interaction. Check local storage permissions.");
    }
  };

  const share = async () => {
    const url = `${window.location.origin}/feed#${encodeURIComponent(shareUrl)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${name} on B-ADS`, text: `See this on B-ADS Cameroon: ${name}`, url });
        setStatus("Share sheet opened.");
        setCopiedUrl("");
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setStatus("Feed link copied to clipboard.");
        setCopiedUrl("");
      } else {
        setCopiedUrl(url);
        setStatus("Copy the feed link below to share this post.");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        setStatus("Share canceled.");
        return;
      }
      setCopiedUrl(url);
      setStatus("Could not open sharing. Copy the feed link below.");
    }
  };

  const submitComment = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = commentText.trim();
    if (!text) {
      setStatus("Write a comment before posting.");
      return;
    }
    const next = [...comments, { text, createdAt: new Date().toISOString() }];
    try {
      window.localStorage.setItem(commentsKey, JSON.stringify(next));
      setComments(next);
      setCommentText("");
      setStatus("Comment saved on this device.");
    } catch (error) {
      console.error("Could not save this comment.", error);
      setStatus("Could not save your comment. Check browser storage and try again.");
    }
  };

  return (
    <div className="mt-4 border-t border-white/[0.08] pt-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={liked} onClick={() => toggle(likedKey, liked, setLiked, "You liked this post.", "Like removed.")} className={`rounded-lg px-3 py-2 text-xs ${liked ? "bg-[#d8ad4c]/15 text-[#f0d48a]" : "text-[#d6d3cb] hover:bg-white/[0.06]"}`}>{liked ? "♥ Liked" : "♡ Like"}</button>
        <button type="button" aria-expanded={showComments} onClick={() => { setShowComments((open) => !open); setStatus(""); }} className="rounded-lg px-3 py-2 text-xs text-[#d6d3cb] hover:bg-white/[0.06]">Comment{comments.length ? ` · ${comments.length}` : ""}</button>
        <button type="button" onClick={share} className="rounded-lg px-3 py-2 text-xs text-[#d6d3cb] hover:bg-white/[0.06]">Share</button>
        <button type="button" aria-pressed={saved} onClick={() => toggle(savedKey, saved, setSaved, "Post saved on this device.", "Post removed from saved items.")} className="rounded-lg px-3 py-2 text-xs text-[#d6d3cb] hover:bg-white/[0.06]">{saved ? "Saved" : "Save"}</button>
        <button type="button" aria-pressed={followed} onClick={() => toggle(followedKey, followed, setFollowed, `Following ${name}.`, `Unfollowed ${name}.`)} className="rounded-lg px-3 py-2 text-xs text-[#d6d3cb] hover:bg-white/[0.06]">{followed ? "Following" : "Follow"}</button>
      </div>
      {showComments && <form onSubmit={submitComment} className="mt-3 space-y-2">
        <label className="sr-only" htmlFor={`comment-${suffix}`}>Write a comment</label>
        <textarea id={`comment-${suffix}`} className="field min-h-16 resize-y text-sm" maxLength={300} value={commentText} onChange={(event) => setCommentText(event.target.value)} placeholder="Write a comment…" />
        <button type="submit" className="outline-button min-h-9 px-3 text-xs">Post comment</button>
        {comments.map((comment, index) => <p key={`${comment.createdAt}-${index}`} className="rounded-lg bg-white/[0.035] p-2 text-xs text-[#c2c0b9]">{comment.text}</p>)}
      </form>}
      {status && <p role="status" className="mt-2 text-xs text-[#d9c2ff]">{status}</p>}
      {copiedUrl && <input aria-label="Shareable feed URL" readOnly value={copiedUrl} onFocus={(event) => event.currentTarget.select()} className="field mt-2 text-xs" />}
    </div>
  );
}
