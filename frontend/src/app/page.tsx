"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Shield } from "lucide-react";
import { apiFetch, clearAuthSession, getToken } from "@/lib/api";

export default function EntryRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    apiFetch<{ role: string }>("/api/auth/me")
      .then((user) => {
        if (user.role === "ADMIN") {
          router.replace("/admin");
        } else {
          router.replace("/app");
        }
      })
      .catch(() => {
        clearAuthSession();
        router.replace("/login?expired=1");
      });
  }, [router]);

  return (
    <div className="min-h-screen bg-[#F5F0E6] flex flex-col items-center justify-center gap-3 text-[#124E4A]">
      <div className="w-12 h-12 rounded-xl bg-[#124E4A] text-white flex items-center justify-center animate-pulse">
        <Shield className="w-6 h-6" />
      </div>
      <p className="text-sm font-medium text-[#526863]">
        Verifying SENTRIX AI session...
      </p>
    </div>
  );
}
