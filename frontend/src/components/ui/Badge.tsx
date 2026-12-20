import React from "react";

type BadgeVariant =
  | "teal"
  | "sage"
  | "amber"
  | "red"
  | "neutral"
  | "demo";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  teal: "bg-[#124E4A] text-white border-[#124E4A]",
  sage: "bg-[#DCE8E2] text-[#124E4A] border-[#C2D1CA]",
  amber: "bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]",
  red: "bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]",
  neutral: "bg-[#F5F0E6] text-[#526863] border-[#D5E0DA]",
  demo: "bg-[#E0F2FE] text-[#075985] border-[#BAE6FD]",
};

export function Badge({
  children,
  variant = "sage",
  className = "",
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
