"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  Lock,
  Mail,
  Eye,
  EyeOff,
  AlertCircle,
} from "lucide-react";
import { clearAuthSession, setAuthSession } from "@/lib/api";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const body = new URLSearchParams();
      body.append("username", email.trim());
      body.append("password", password);

      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || "Invalid administrator credentials");
      }

      const data = await res.json();
      if (data.user.role !== "ADMIN") {
        clearAuthSession();
        throw new Error(
          "Access denied: Administrator privileges are required for this portal."
        );
      }

      setAuthSession(data.access_token, data.user);
      router.push("/admin");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Sign-in failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F0E6] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-2xl border-2 border-[#124E4A] shadow-sm p-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-11 h-11 rounded-xl bg-[#124E4A] text-white flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#124E4A] bg-[#DCE8E2] px-2 py-0.5 rounded">
              Administrator Portal
            </span>
            <h1 className="text-xl font-bold text-[#124E4A] mt-1">
              SENTRIX AI Admin
            </h1>
          </div>
        </div>
        <p className="text-xs text-[#526863] mb-6">
          Restricted access for platform administrators. All sign-in attempts
          are audited.
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-[#FEE2E2] text-[#991B1B] text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#124E4A] mb-1.5">
              Administrator Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#526863] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@sentrix.ai"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#D5E0DA] text-sm focus:outline-none focus:border-[#124E4A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#124E4A] mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#526863] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-[#D5E0DA] text-sm focus:outline-none focus:border-[#124E4A]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#526863] hover:text-[#124E4A]"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg text-sm font-semibold bg-[#124E4A] text-white hover:bg-[#0D3B38] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {loading ? "Verifying..." : "Sign In to Admin Console"}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-[#DCE8E2] text-center text-xs text-[#526863]">
          Not an administrator?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#124E4A] hover:underline"
          >
            Go to Investigator Portal
          </Link>
        </div>
      </div>
    </div>
  );
}
