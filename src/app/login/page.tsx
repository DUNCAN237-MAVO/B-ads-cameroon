"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiLogin, apiRegister, type RegisterRole } from "@/lib/api";
import { useState, type FormEvent } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setSubmitting(true);
    const formData = new FormData(event.currentTarget);
    try {
      const email = String(formData.get("email") ?? "").trim();
      const password = String(formData.get("password") ?? "");
      const selectedRole = String(formData.get("role") ?? "ADVERTISER");
      const role: RegisterRole = selectedRole === "VIEWER" ? "VIEWER" : "ADVERTISER";
      const auth = mode === "register"
        ? await apiRegister(
          String(formData.get("name") ?? "").trim(),
          email,
          password,
          role,
        )
        : await apiLogin(email, password);
      window.localStorage.setItem("bads_access_token", auth.accessToken);
      window.localStorage.setItem("bads_user", JSON.stringify({ email: auth.email, role: auth.role }));
      router.push("/feed");
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "Could not authenticate. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-shell grid min-h-[70vh] place-items-center py-12">
      <div className="glass-card w-full max-w-md rounded-3xl p-6 sm:p-8">
        <div className="mb-7 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-[#f0d48a]/50 bg-[#d8ad4c] text-2xl font-black text-[#17130a]">B</div>
          <h1 className="mt-5 text-2xl font-semibold">{mode === "login" ? "Welcome to B-ADS" : "Create your account"}</h1>
          <p className="mt-2 text-sm text-[#a4a198]">Sign in securely to Cameroon&apos;s local ad platform.</p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          {mode === "register" && (
            <label className="block">
              <span className="mb-2 block text-sm font-medium">Name or business name</span>
              <input className="field" name="name" required maxLength={120} autoComplete="name" placeholder="Your name or business" />
            </label>
          )}
          <label className="block">
            <span className="mb-2 block text-sm font-medium">Email</span>
            <input className="field" type="email" name="email" required autoComplete="email" placeholder="you@business.com" />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium">Password</span>
            <input className="field" type="password" name="password" required minLength={8} maxLength={100} autoComplete={mode === "register" ? "new-password" : "current-password"} placeholder="Enter your password" />
          </label>
          {mode === "register" && (
            <label className="block">
              <span className="mb-2 block text-sm font-medium">Account role</span>
              <select className="field" name="role" defaultValue="ADVERTISER">
                <option value="ADVERTISER">Advertiser</option>
                <option value="VIEWER">Viewer</option>
              </select>
            </label>
          )}
          {error && <p role="alert" className="rounded-xl border border-[#d8ad4c]/30 bg-[#d8ad4c]/[0.06] p-3 text-sm text-[#f0d48a]">{error}</p>}
          <button type="submit" className="gold-button w-full" disabled={submitting}>
            {submitting ? "Please wait…" : mode === "login" ? "Login" : "Create account"}
          </button>
          <div className="flex items-center justify-between gap-3 text-xs">
            <p className="leading-5 text-[#87847b]">Authentication is handled by the B-ADS Spring Boot API. Admin accounts must be provisioned by an administrator.</p>
            {mode === "login" && <button type="button" className="shrink-0 text-[#f0d48a] hover:underline" onClick={() => setNotice("Password recovery is coming soon. Contact B-ADS support to regain access.")}>Forgot password?</button>}
          </div>
          {notice && <p role="status" className="rounded-xl border border-[#d8ad4c]/25 bg-[#d8ad4c]/[0.06] p-3 text-sm text-[#f0d48a]">{notice}</p>}
        </form>
        <button
          type="button"
          className="mt-6 w-full text-center text-sm text-[#f0d48a] hover:underline"
          onClick={() => { setError(""); setNotice(""); setMode((current) => current === "login" ? "register" : "login"); }}
        >
          {mode === "login" ? "New to B-ADS? Create an account" : "Already registered? Login"}
        </button>
        <p className="mt-3 text-center text-sm text-[#a4a198]">
          <Link href="/create-ad" className="hover:text-[#f0d48a]">Create a campaign</Link>
        </p>
      </div>
    </div>
  );
}
