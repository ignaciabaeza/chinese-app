"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { canGoBack } from "@/components/BackLink";
import { useAuth } from "@/components/AuthProvider";
import { PainterIllustration } from "@/components/Illustrations";
import { Arrow, Button, CrossIcon, Segmented } from "@/components/ui";

export default function AuthPage() {
  const router = useRouter();
  const { login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const result = mode === "login"
      ? await login(email, password)
      : await register(email, password);

    setLoading(false);
    if (result.error) {
      setError(result.error);
    } else {
      // Back to the page that sent the user here (a lesson, review…), else Learn.
      if (canGoBack()) router.back(); else router.replace("/");
      router.refresh();
    }
  }

  const register_ = mode === "register";
  return (
    <div className="mx-auto w-full max-w-[1040px] animate-fade-up md:grid md:grid-cols-[1.1fr_1fr] md:items-center md:gap-10">
      <div className="overflow-hidden rounded-card bg-lime md:rounded-hero">
        <div className="mx-auto w-full max-w-[460px] px-4 pt-6"><PainterIllustration label="" /></div>
      </div>

      <div className="mt-6 md:mt-0">
        <h1 className="font-display text-[32px] leading-tight sm:text-[40px]">{register_ ? "Start your streak" : "Keep your streak"}</h1>
        <p className="mt-1 text-[16px] font-medium text-ink-soft">
          {register_ ? "Make an account: your words and progress sync across devices." : "Sign in to save your words and progress."}
        </p>

        <div className="mt-5">
          <Segmented
            label="Account"
            value={mode}
            onChange={(m) => { setMode(m); setError(""); }}
            options={[{ value: "login", label: "Sign in" }, { value: "register", label: "Create account" }]}
          />
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4" noValidate={false}>
          <label className="flex flex-col gap-2">
            <span className="text-[16px] font-bold">Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              placeholder="ana@example.com"
              aria-invalid={error ? true : undefined}
              className="input-parchment min-h-[56px] w-full"
            />
          </label>

          <label className="flex flex-col gap-2">
            <span className="text-[16px] font-bold">Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={register_ ? 8 : undefined}
              autoComplete={register_ ? "new-password" : "current-password"}
              placeholder={register_ ? "At least 8 characters" : "Your password"}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "auth-error" : undefined}
              className="input-parchment min-h-[56px] w-full"
            />
          </label>

          {error && (
            <p id="auth-error" role="alert" className="inline-flex items-center gap-2 text-[15px] font-bold text-orange">
              <CrossIcon size={16} />{error}
            </p>
          )}

          <Button type="submit" disabled={loading} className="mt-2 w-full">
            {loading ? "Please wait…" : register_ ? <>Create account <Arrow /></> : <>Sign in <Arrow /></>}
          </Button>
        </form>
      </div>
    </div>
  );
}
