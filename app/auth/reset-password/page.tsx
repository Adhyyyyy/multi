"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { KeyRound, CheckCircle2, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setIsSaving(true);
    try {
      const supabase = createClient();
      const { error: updateErr } = await supabase.auth.updateUser({ password });
      if (updateErr) {
        setError(updateErr.message);
        setIsSaving(false);
        return;
      }
      setStatus("Password updated successfully. Redirecting to login...");
      setIsSaving(false);
      setTimeout(() => router.push("/auth/login"), 1500);
    } catch {
      setError("Could not update password. Please reopen the recovery link from your email.");
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1F2421] flex flex-col justify-center items-center px-6">
      <div className="max-w-md w-full bg-white rounded-3xl border border-[#E5DFD7] p-8 space-y-6 shadow-xs">
        <div className="text-center space-y-2">
          <span className="w-10 h-10 rounded-xl bg-[#F3E6E0] text-[#C85A32] inline-flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </span>
          <h1 className="text-2xl font-light text-[#1F2421]">Reset Caregiver Password</h1>
          <p className="text-xs text-[#7D8881]">
            Choose a new secure password for your EchoMind-AI account (FR-AUT-04).
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}
        {status && (
          <div className="p-3 rounded-xl bg-[#E8EDE9] border border-[#5B7065]/30 text-xs text-[#5B7065] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{status}</span>
          </div>
        )}

        <form onSubmit={handleReset} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#4A524D] mb-1">New Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-[#E5DFD7] bg-[#FAF8F5] text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4A524D] mb-1">Confirm Password</label>
            <input
              type="password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-[#E5DFD7] bg-[#FAF8F5] text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={isSaving}
            className="w-full py-3 rounded-xl bg-[#C85A32] text-white text-xs font-medium flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <span>{isSaving ? "Updating..." : "Update Password"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="text-center">
          <Link href="/auth/login" className="text-xs text-[#7D8881] hover:text-[#1F2421]">
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}

