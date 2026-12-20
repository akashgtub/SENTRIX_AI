"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Shield,
  User,
  Mail,
  Lock,
  Building2,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export default function SignupPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [organization, setOrganization] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (
      password.length < 8 ||
      !/[A-Za-z]/.test(password) ||
      !/\d/.test(password)
    ) {
      setError(
        "Password must be at least 8 characters and include at least one letter and one number."
      );
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!consent) {
      setError("You must agree to the investigator registration terms.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          password,
          organization: organization.trim() || null,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || "Registration failed.");
      }

      setSuccess(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F0E6] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#D5E0DA] shadow-sm p-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-11 h-11 rounded-xl bg-[#DCE8E2] text-[#124E4A] flex items-center justify-center">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#526863]">
              Investigator Registration
            </span>
            <h1 className="text-xl font-bold text-[#124E4A]">
              Create Account
            </h1>
          </div>
        </div>

        {success ? (
          <div className="mt-6 space-y-4">
            <div className="p-4 rounded-xl bg-[#DCE8E2] border border-[#124E4A]/30 text-[#124E4A] text-sm flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold mb-1">
                  Registration Submitted — Pending Approval
                </p>
                <p className="text-xs leading-relaxed">
                  Your investigator account has been created with{" "}
                  <strong>PENDING</strong> status. An administrator must approve
                  your account before you can sign in to the Investigator
                  Dashboard.
                </p>
              </div>
            </div>
            <Link
              href="/login"
              className="block w-full text-center py-2.5 rounded-lg text-sm font-semibold bg-[#124E4A] text-white hover:bg-[#0D3B38]"
            >
              Return to Investigator Sign-In
            </Link>
          </div>
        ) : (
          <>
            <p className="text-xs text-[#526863] mb-5">
              Register for an Investigator account. New accounts require
              administrator approval.
            </p>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-[#FEE2E2] text-[#991B1B] text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#124E4A] mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#526863] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Mercer"
                    className="w-full pl-10 pr-4 py-2 rounded-lg border border-[#D5E0DA] text-sm focus:outline-none focus:border-[#124E4A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#124E4A] mb-1">
                  Email Address *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#526863] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex.mercer@agency.gov"
                    className="w-full pl-10 pr-4 py-2 rounded-lg border border-[#D5E0DA] text-sm focus:outline-none focus:border-[#124E4A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#124E4A] mb-1">
                  Organization (Optional)
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-[#526863] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="Cybercrime Response Unit"
                    className="w-full pl-10 pr-4 py-2 rounded-lg border border-[#D5E0DA] text-sm focus:outline-none focus:border-[#124E4A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#124E4A] mb-1">
                  Password * (min 8 chars, letter + number)
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#526863] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2 rounded-lg border border-[#D5E0DA] text-sm focus:outline-none focus:border-[#124E4A]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#526863] hover:text-[#124E4A]"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#124E4A] mb-1">
                  Confirm Password *
                </label>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#D5E0DA] text-sm focus:outline-none focus:border-[#124E4A]"
                />
              </div>

              <label className="flex items-start gap-2 text-xs text-[#526863] pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 accent-[#124E4A]"
                />
                <span>
                  I confirm that I am authorized to register as an investigator
                  and agree to platform audit logging.
                </span>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-lg text-sm font-semibold bg-[#124E4A] text-white hover:bg-[#0D3B38] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {loading ? "Submitting..." : "Register Investigator Account"}
              </button>
            </form>

            <div className="mt-5 pt-4 border-t border-[#DCE8E2] text-center text-xs text-[#526863]">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-semibold text-[#124E4A] hover:underline"
              >
                Sign In
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
