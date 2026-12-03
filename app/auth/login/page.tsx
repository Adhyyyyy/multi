"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { 
  ShieldCheck, 
  KeyRound, 
  Tablet, 
  ArrowRight, 
  User, 
  Lock,
  Sparkles,
  CheckCircle2
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [authMode, setAuthMode] = useState<"caregiver" | "patient_kiosk">("caregiver");
  
  // Caregiver Login State (FR-AUT-01, FR-AUT-03)
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"primary_admin" | "editor" | "viewer_healthcare" | "administrator">("primary_admin");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  // Password Recovery Modal State (FR-AUT-04)
  const [showRecovery, setShowRecovery] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState("");

  // Kiosk Device Pairing State (FR-AUT-02)
  const [kioskCode, setKioskCode] = useState("kiosk-device-artie-2026");

  const handleCaregiverLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);
    setInfoMessage(null);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setErrorMessage(error.message);
        setIsLoading(false);
        return;
      }

      document.cookie = `echomind_demo_role=${role}; path=/; max-age=86400; SameSite=Lax`;
      setIsLoading(false);
      router.push(role === "viewer_healthcare" ? "/caregiver/analytics" : "/caregiver");
    } catch {
      setErrorMessage("Authentication service unavailable. You can use the Academic Demo Session below.");
      setIsLoading(false);
    }
  };

  const handleDemoSessionLogin = () => {
    setErrorMessage(null);
    document.cookie = `echomind_demo_role=${role}; path=/; max-age=86400; SameSite=Lax`;
    router.push(role === "viewer_healthcare" ? "/caregiver/analytics" : "/caregiver");
  };

  const handlePasswordRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);
    setIsLoading(true);

    try {
      const supabase = createClient();
      const redirectTo =
        typeof window !== "undefined" ? `${window.location.origin}/auth/reset-password` : undefined;
      const { error } = await supabase.auth.resetPasswordForEmail(recoveryEmail, { redirectTo });
      if (error) {
        setErrorMessage(error.message);
      } else {
        setInfoMessage(`Password recovery email sent to ${recoveryEmail}. Check your inbox.`);
        setShowRecovery(false);
      }
    } catch {
      setErrorMessage("Could not send recovery email.");
    }
    setIsLoading(false);
  };

  const handleKioskPairing = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/auth/kiosk-pair", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kioskToken: kioskCode }),
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        setErrorMessage(json?.error || "Invalid kiosk device token.");
        setIsLoading(false);
        return;
      }

      setIsLoading(false);
      router.push("/patient");
    } catch {
      setErrorMessage("Could not verify kiosk device token.");
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#23201D] flex flex-col justify-between selection:bg-[#F6E9E2] selection:text-[#C45B38]">
      <header className="px-8 py-5 border-b border-[#E6DDD0] flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-[#C45B38] text-[#FFFCF8] flex items-center justify-center font-bold text-sm">
            E
          </span>
          <span className="font-serif-editorial text-lg tracking-tight text-[#23201D]">
            EchoMind
          </span>
        </Link>

        <span className="text-xs text-[#847B71]">
          Division of Information Technology, CUCEK
        </span>
      </header>

      <main className="max-w-md w-full mx-auto px-6 py-12">
        <div className="bg-[#FFFCF8] rounded-3xl border border-[#E6DDD0] p-8 md:p-10 shadow-xs space-y-6">
          <div className="text-center space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F6E9E2] text-[#C45B38] text-xs font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Family &amp; Caregiver Sign-In</span>
            </span>
            <h1 className="font-serif-editorial text-2xl text-[#23201D]">
              Welcome Home
            </h1>
            <p className="text-xs text-[#847B71] max-w-xs mx-auto">
              Sign in to manage family memories or pair a living-room tablet.
            </p>
          </div>

          <div className="grid grid-cols-2 p-1 rounded-full bg-[#F3ECE2] border border-[#E6DDD0]">
            <button
              type="button"
              onClick={() => {
                setAuthMode("caregiver");
                setErrorMessage(null);
              }}
              className={`py-2 rounded-full text-xs font-medium transition-all ${
                authMode === "caregiver"
                  ? "bg-[#FFFCF8] text-[#23201D] shadow-xs"
                  : "text-[#847B71] hover:text-[#23201D]"
              }`}
            >
              Caregiver Portal
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("patient_kiosk");
                setErrorMessage(null);
              }}
              className={`py-2 rounded-full text-xs font-medium transition-all ${
                authMode === "patient_kiosk"
                  ? "bg-[#FFFCF8] text-[#23201D] shadow-xs"
                  : "text-[#847B71] hover:text-[#23201D]"
              }`}
            >
              Patient Tablet
            </button>
          </div>

          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {errorMessage}
            </div>
          )}

          {infoMessage && (
            <div className="p-3.5 rounded-xl bg-[#E8EDE9] border border-[#5B7065]/30 text-xs text-[#5B7065] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{infoMessage}</span>
            </div>
          )}

          {authMode === "caregiver" ? (
            showRecovery ? (
              <form onSubmit={handlePasswordRecovery} className="space-y-4">
                <h2 className="text-sm font-medium text-[#1F2421]">
                  Reset Caregiver Credentials (FR-AUT-04)
                </h2>
                <p className="text-xs text-[#7D8881]">
                  Enter your registered email address to receive a secure password reset link.
                </p>
                <input
                  type="email"
                  required
                  value={recoveryEmail}
                  onChange={(e) => setRecoveryEmail(e.target.value)}
                  placeholder="caregiver@family.org"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#E5DFD7] bg-[#FAF8F5] text-xs text-[#1F2421]"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowRecovery(false)}
                    className="flex-1 py-2.5 rounded-xl border border-[#E5DFD7] text-xs text-[#4A524D]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="flex-1 py-2.5 rounded-xl bg-[#C85A32] text-white text-xs font-medium disabled:opacity-50"
                  >
                    {isLoading ? "Sending..." : "Send Reset Link"}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleCaregiverLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#4A524D] mb-1.5">
                    Care Role (FR-AUT-03)
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as typeof role)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5DFD7] bg-[#FAF8F5] text-xs text-[#1F2421] focus:outline-hidden focus:border-[#C85A32]"
                  >
                    <option value="primary_admin">Primary Family Caregiver (Admin)</option>
                    <option value="editor">Care Circle Member (Editor)</option>
                    <option value="viewer_healthcare">Healthcare Provider (Read-Only)</option>
                    <option value="administrator">System Administrator</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#4A524D] mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#7D8881] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="caregiver@family.org"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5DFD7] bg-[#FAF8F5] text-xs text-[#1F2421] focus:outline-hidden focus:border-[#C85A32]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-[#4A524D]">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setRecoveryEmail(email);
                        setShowRecovery(true);
                      }}
                      className="text-[11px] text-[#C85A32] hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#7D8881] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5DFD7] bg-[#FAF8F5] text-xs text-[#1F2421] focus:outline-hidden focus:border-[#C85A32]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 rounded-xl bg-[#C85A32] hover:bg-[#A64724] text-white text-xs font-medium transition-all shadow-xs flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <span>{isLoading ? "Authenticating..." : "Sign In with Supabase Auth"}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <div className="pt-2 border-t border-[#E5DFD7] space-y-2">
                  <button
                    type="button"
                    onClick={handleDemoSessionLogin}
                    className="w-full py-2.5 rounded-xl border border-[#E5DFD7] bg-[#FAF8F5] hover:bg-[#F4EFEB] text-[#1F2421] text-xs font-medium flex items-center justify-center gap-2 transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#C85A32]" />
                    <span>Enter Academic Evaluation Session ({role})</span>
                  </button>
                  <p className="text-[10px] text-[#7D8881] text-center">
                    Tests selected RBAC role immediately without creating a Supabase Auth user.
                  </p>
                </div>
              </form>
            )
          ) : (
            <form onSubmit={handleKioskPairing} className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#F4EFEB] border border-[#E5DFD7] space-y-2">
                <div className="flex items-center gap-2 text-xs font-medium text-[#1F2421]">
                  <Tablet className="w-4 h-4 text-[#C85A32]" />
                  <span>Verified Kiosk Device Pairing</span>
                </div>
                <p className="text-[11px] text-[#4A524D] leading-relaxed">
                  Room tablets pair securely using their assigned <code className="font-mono">kiosk_device_token</code> in PostgreSQL (FR-AUT-02).
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4A524D] mb-1.5">
                  Kiosk Device Token
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#7D8881] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={kioskCode}
                    onChange={(e) => setKioskCode(e.target.value)}
                    placeholder="kiosk-device-artie-2026"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5DFD7] bg-[#FAF8F5] text-xs font-mono text-[#1F2421] focus:outline-hidden focus:border-[#C85A32]"
                  />
                </div>
                <span className="text-[10px] text-[#5B7065] block mt-1">
                  Arthur Pendelton • Room 204-B (`kiosk-device-artie-2026`)
                </span>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 rounded-xl bg-[#1F2421] hover:bg-[#2C332F] text-white text-xs font-medium transition-all shadow-xs flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <span>{isLoading ? "Verifying Token..." : "Pair & Launch Tablet Kiosk"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </main>

      <footer className="px-8 py-5 border-t border-[#E5DFD7] text-center text-xs text-[#7D8881]">
        Strict Non-Clinical Disclaimer • EchoMind-AI is an academic cognitive memory support tool (SRS Section 1.4 &amp; 5.2).
      </footer>
    </div>
  );
}
