"use client";

import SocialActions from "@/components/SocialActions";

export type FeedPostData = {
  id: string;
  city: string;
  name: string;
  message: string;
  time: string;
};

export default function FeedPost({ post }: { post: FeedPostData }) {
  return (
    <article id={post.id} className="glass-card rounded-2xl p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-white/[0.05] font-semibold text-[#f0d48a]">{post.name.slice(0, 1)}</div>
          <div>
            <p className="font-semibold">{post.name}</p>
            <p className="text-xs text-[#a4a198]">{post.time} · {post.city}, Cameroon</p>
          </div>
        </div>
        <span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] uppercase tracking-wider text-[#a4a198]">Community</span>
      </div>
      <p className="mt-4 text-sm leading-6 text-[#d6d3cb]">{post.message}</p>
      <SocialActions id={post.id} name={post.name} shareUrl={post.id} />
    </article>
  );
}
