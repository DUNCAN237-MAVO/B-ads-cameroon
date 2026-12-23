"use client";

import { useState } from "react";

export default function SettingsPage() {
  const [notice, setNotice] = useState("");

  const comingSoon = (feature: string) => {
    setNotice(`${feature} is coming soon. Your account has not been changed.`);
  };

  return (
    <div className="page-shell max-w-3xl pb-16 pt-10 sm:pt-14">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#d8ad4c]">Account</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Settings</h1>
      <p className="mt-2 text-sm text-[#a4a198]">Profile and security controls for your B-ADS account.</p>
      <section className="glass-card mt-8 divide-y divide-white/[0.08] rounded-2xl px-5 sm:px-7">
        <div className="flex flex-wrap items-center justify-between gap-4 py-5">
          <div><h2 className="font-semibold">Edit profile</h2><p className="mt-1 text-sm text-[#a4a198]">Update your name and contact details.</p></div>
          <button type="button" className="outline-button min-h-10 px-4 text-sm" onClick={() => comingSoon("Profile editing")}>Edit Profile · Coming Soon</button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 py-5">
          <div><h2 className="font-semibold">Profile photo</h2><p className="mt-1 text-sm text-[#a4a198]">Add a photo to help customers recognize your business.</p></div>
          <button type="button" className="outline-button min-h-10 px-4 text-sm" onClick={() => comingSoon("Profile photo changes")}>Change Photo · Coming Soon</button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 py-5">
          <div><h2 className="font-semibold">Password</h2><p className="mt-1 text-sm text-[#a4a198]">Change the password linked to your account.</p></div>
          <button type="button" className="outline-button min-h-10 px-4 text-sm" onClick={() => comingSoon("Password changes")}>Change Password · Coming Soon</button>
        </div>
      </section>
      {notice && <p role="status" className="mt-4 rounded-xl border border-[#d8ad4c]/25 bg-[#d8ad4c]/[0.06] p-3 text-sm text-[#f0d48a]">{notice}</p>}
    </div>
  );
}
