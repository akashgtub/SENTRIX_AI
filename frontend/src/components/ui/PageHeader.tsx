"use client";

import React from "react";
import { usePlatform } from "@/context/PlatformContext";
import { Badge } from "./Badge";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  const { demoMode } = usePlatform();

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
      <div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-2xl font-bold tracking-tight text-[#124E4A]">
            {title}
          </h1>
          {demoMode && (
            <Badge variant="demo">Synthetic Demo Data Active</Badge>
          )}
        </div>
        <p className="text-sm text-[#526863] mt-1">{description}</p>
      </div>
      {actions && <div className="flex items-center gap-2.5 shrink-0">{actions}</div>}
    </div>
  );
}
