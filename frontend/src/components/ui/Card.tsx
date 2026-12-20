import React from "react";

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export function Card({ children, className = "" }: CardProps) {
  return (
    <div
      className={`bg-white rounded-xl border border-[#D5E0DA] shadow-[0_1px_3px_rgba(18,78,74,0.06)] ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="px-5 py-4 border-b border-[#DCE8E2] flex items-center justify-between gap-4">
      <div>
        <h3 className="text-base font-semibold text-[#124E4A]">{title}</h3>
        {subtitle && (
          <p className="text-xs text-[#526863] mt-0.5">{subtitle}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
