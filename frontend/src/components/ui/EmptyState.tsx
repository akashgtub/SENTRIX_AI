"use client";

import React from "react";
import { LucideIcon, Sparkles } from "lucide-react";
import { usePlatform } from "@/context/PlatformContext";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
  showDemoHint?: boolean;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  showDemoHint = true,
}: EmptyStateProps) {
  const { demoMode, setDemoMode } = usePlatform();

  return (
    <div className="bg-white rounded-xl border border-dashed border-[#C2D1CA] p-10 text-center flex flex-col items-center justify-center">
      <div className="w-12 h-12 rounded-xl bg-[#DCE8E2] text-[#124E4A] flex items-center justify-center mb-4">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-base font-semibold text-[#124E4A] mb-1.5">{title}</h3>
      <p className="text-sm text-[#526863] max-w-md mb-5">{description}</p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        {action}
        {showDemoHint && !demoMode && (
          <button
            type="button"
            onClick={() => setDemoMode(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-[#DCE8E2] text-[#124E4A] hover:bg-[#C9DDD3] transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Preview with Synthetic Demo Data
          </button>
        )}
      </div>
    </div>
  );
}
