"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileWarning,
  SearchCheck,
  ShieldAlert,
  History,
  GitFork,
  Clock,
  FileText,
  Settings,
  Users,
  Bot,
  Database,
  ScrollText,
  UserCircle,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Shield,
  Sparkles,
  LogOut,
} from "lucide-react";
import { usePlatform } from "@/context/PlatformContext";
import { apiFetch, clearAuthSession, getToken } from "@/lib/api";

const ADMIN_NAV = [
  { label: "Admin Overview", href: "/admin", icon: LayoutDashboard },
  { label: "User Management", href: "/admin/users", icon: Users },
  { label: "All Complaints", href: "/admin/complaints", icon: FileWarning },
  { label: "Investigations", href: "/admin/investigations", icon: SearchCheck },
  { label: "AI Agent Monitor", href: "/admin/agents", icon: Bot },
  { label: "Intel Sources", href: "/admin/intelligence-sources", icon: Database },
  { label: "Audit Logs", href: "/admin/audit-logs", icon: ScrollText },
  { label: "System Settings", href: "/admin/settings", icon: Settings },
];

const INVESTIGATOR_NAV = [
  { label: "Overview", href: "/app", icon: LayoutDashboard },
  { label: "Complaints", href: "/app/complaints", icon: FileWarning },
  { label: "Investigations", href: "/app/investigations", icon: SearchCheck },
  { label: "Threat Intelligence", href: "/app/threat-intelligence", icon: ShieldAlert },
  { label: "Historical Intelligence", href: "/app/historical-intelligence", icon: History },
  { label: "Correlation Graph", href: "/app/correlation-graph", icon: GitFork },
  { label: "Investigation Timeline", href: "/app/timeline", icon: Clock },
  { label: "Intelligence Reports", href: "/app/reports", icon: FileText },
  { label: "My Profile", href: "/app/profile", icon: UserCircle },
];

interface AuthUser {
  email: string;
  full_name: string;
  role: string;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    demoMode,
    setDemoMode,
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileMenuOpen,
    setMobileMenuOpen,
  } = usePlatform();

  const isPublicRoute =
    pathname === "/login" ||
    pathname === "/admin/login" ||
    pathname === "/signup" ||
    pathname === "/";
  const isAdminRoute = pathname.startsWith("/admin");

  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(!isPublicRoute);

  useEffect(() => {
    if (isPublicRoute) {
      setCheckingAuth(false);
      return;
    }

    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    setCheckingAuth(true);
    apiFetch<AuthUser>("/api/auth/me")
      .then((user) => {
        if (isAdminRoute && user.role !== "ADMIN") {
          router.replace("/app");
          return;
        }
        if (pathname.startsWith("/app") && user.role === "ADMIN") {
          router.replace("/admin");
          return;
        }
        setAuthUser(user);
        setCheckingAuth(false);
      })
      .catch(() => {
        clearAuthSession();
        router.replace("/login?expired=1");
      });
  }, [pathname, isPublicRoute, isAdminRoute, router]);

  const handleLogout = async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignore network errors on logout
    } finally {
      clearAuthSession();
      router.replace("/login");
    }
  };

  if (isPublicRoute) {
    return <>{children}</>;
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#F5F0E6] flex flex-col items-center justify-center gap-3 text-[#124E4A]">
        <div className="w-10 h-10 rounded-xl bg-[#124E4A] text-white flex items-center justify-center animate-pulse">
          <Shield className="w-5 h-5" />
        </div>
        <p className="text-sm font-medium text-[#526863]">
          Authenticating...
        </p>
      </div>
    );
  }

  const navItems = isAdminRoute ? ADMIN_NAV : INVESTIGATOR_NAV;
  const homeHref = isAdminRoute ? "/admin" : "/app";

  return (
    <div className="min-h-screen flex bg-[#F5F0E6] text-[#102A27]">
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen bg-[#124E4A] text-white flex flex-col transition-all duration-200 shrink-0 ${
          sidebarCollapsed ? "w-[72px]" : "w-64"
        } ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
          <Link
            href={homeHref}
            className="flex items-center gap-2.5 overflow-hidden"
            onClick={() => setMobileMenuOpen(false)}
          >
            <div className="w-9 h-9 rounded-lg bg-[#DCE8E2] text-[#124E4A] flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            {!sidebarCollapsed && (
              <div className="leading-tight">
                <span className="font-bold tracking-wide text-sm block">
                  SENTRIX AI
                </span>
                <span className="text-[11px] text-[#DCE8E2]/80 block">
                  {isAdminRoute ? "Admin Console" : "Investigator"}
                </span>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-md hover:bg-white/10"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-2.5 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === homeHref
                ? pathname === homeHref
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                title={sidebarCollapsed ? item.label : undefined}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-[#DCE8E2] text-[#124E4A]"
                    : "text-white/85 hover:bg-white/10 hover:text-white"
                } ${sidebarCollapsed ? "justify-center" : ""}`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!sidebarCollapsed && (
                  <span className="truncate">{item.label}</span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:flex p-3 border-t border-white/10 justify-end">
          <button
            type="button"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs text-white/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            aria-label={
              sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"
            }
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <>
                <ChevronLeft className="w-4 h-4" />
                <span>Collapse</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white/90 backdrop-blur border-b border-[#D5E0DA] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#124E4A] hover:bg-[#DCE8E2]/60"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            {authUser && (
              <div className="hidden sm:flex items-center gap-2 text-xs text-[#124E4A] bg-[#DCE8E2]/70 px-3 py-1.5 rounded-full font-medium">
                <span>{authUser.full_name}</span>
                <span className="text-[#526863]">• {authUser.role}</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDemoMode(!demoMode)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                demoMode
                  ? "bg-[#124E4A] text-white border-[#124E4A]"
                  : "bg-[#F5F0E6] text-[#124E4A] border-[#C2D1CA] hover:bg-[#DCE8E2]"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{demoMode ? "Demo: ON" : "Demo: OFF"}</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-white text-[#991B1B] border border-[#FECACA] hover:bg-[#FEE2E2] transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
