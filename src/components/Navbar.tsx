"use client";

import {
  FlaskConical,
  HelpCircle,
  Moon,
  Radio,
  Search,
  Settings,
  ShieldCheck,
  Sun,
} from "lucide-react";
import type { NetworkId } from "@/lib/types";

export type ActiveTab = "scanner" | "clean" | "nym" | "reputation";

interface NavbarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  network: NetworkId;
  onNetworkChange: (network: NetworkId) => void;
  mixnetEnabled: boolean;
  mixnetStatus: "disconnected" | "connecting" | "connected" | "error";
  onToggleMixnet: () => void;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  onOpenHowToUse: () => void;
  onOpenSettings: () => void;
}

const TABS: {
  id: ActiveTab;
  step: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "scanner", step: "01", label: "Wallet Audit", icon: Search },
  { id: "nym", step: "02", label: "Connection Privacy", icon: Radio },
  { id: "clean", step: "03", label: "Migration Planner", icon: ShieldCheck },
];

export function UnlinkedLogo() {
  return (
    <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-zinc-200/80 bg-gradient-to-br from-zinc-900 to-zinc-800 shadow-sm transition-transform duration-150 group-hover:scale-[1.03] dark:border-white/[0.14] dark:from-white/[0.14] dark:to-white/[0.04]">
      <svg
        viewBox="0 0 28 28"
        className="h-7 w-7"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M11.5 16.5L8.2 19.8C6.6 21.4 4.1 21.4 2.5 19.8C0.9 18.2 0.9 15.7 2.5 14.1L5.8 10.8C7.4 9.2 9.9 9.2 11.5 10.8"
          stroke="#FBBF24"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M16.5 11.5L19.8 8.2C21.4 6.6 23.9 6.6 25.5 8.2C27.1 9.8 27.1 12.3 25.5 13.9L22.2 17.2C20.6 18.8 18.1 18.8 16.5 17.2"
          stroke="#34D399"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M12.5 7.5L15.5 20.5"
          stroke="currentColor"
          className="text-white/50"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeDasharray="2.5 2.5"
        />
      </svg>
    </div>
  );
}

export function Navbar({
  activeTab,
  onTabChange,
  network,
  onNetworkChange,
  mixnetEnabled,
  mixnetStatus,
  onToggleMixnet,
  theme,
  onToggleTheme,
  onOpenHowToUse,
  onOpenSettings,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-[#FBFBFC]/85 backdrop-blur-xl transition-colors duration-300 dark:border-white/[0.08] dark:bg-[#08090A]/85">
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        {/* Top Tier: Prominent Clickable Brand + Utility Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-4 sm:py-5">
          <button
            type="button"
            onClick={() => {
              onTabChange("scanner");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            aria-label="Go to Unlinked home"
            className="group flex min-w-0 cursor-pointer items-center gap-3.5 text-left transition-opacity hover:opacity-90 active:scale-[0.99]"
          >
            <UnlinkedLogo />
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <span className="text-xl font-bold tracking-[-0.03em] text-zinc-950 sm:text-2xl dark:text-white">
                  Unlinked
                </span>
                <span className="hidden whitespace-nowrap rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 sm:inline-flex dark:text-amber-300">
                  BNB Privacy Suite
                </span>
              </div>
              <p className="hidden truncate text-xs text-zinc-500 sm:block dark:text-zinc-400">
                Understand your wallet privacy. Protect your network connection.
              </p>
            </div>
          </button>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <select
              aria-label="Select BNB Network"
              value={network}
              onChange={(e) => onNetworkChange(e.target.value as NetworkId)}
              className="hidden h-[34px] shrink-0 whitespace-nowrap rounded-xl border border-zinc-200 bg-white px-3 pr-7 text-xs font-medium text-zinc-800 shadow-xs transition-colors focus:border-zinc-400 focus:outline-none sm:block dark:border-white/[0.08] dark:bg-[#111214] dark:text-zinc-200 dark:focus:border-white/25"
            >
              <option value="bsc-mainnet">BSC Mainnet</option>
              <option value="bsc-testnet">BSC Testnet</option>
            </select>

            <button
              type="button"
              onClick={onToggleMixnet}
              className={`flex items-center gap-2 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-medium shadow-xs transition-all duration-150 active:scale-[0.98] ${
                mixnetEnabled
                  ? mixnetStatus === "connected"
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : mixnetStatus === "error"
                      ? "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                      : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                  : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-white/[0.08] dark:bg-[#111214] dark:text-zinc-300 dark:hover:bg-white/[0.06]"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  mixnetEnabled
                    ? mixnetStatus === "connected"
                      ? "animate-pulse bg-emerald-500"
                      : mixnetStatus === "error"
                        ? "bg-rose-500"
                        : "animate-pulse bg-amber-500"
                    : "bg-zinc-400 dark:bg-zinc-600"
                }`}
              />
              <span className="hidden sm:inline">
                {mixnetEnabled
                  ? mixnetStatus === "connected"
                    ? "Nym Mixnet: ON"
                    : mixnetStatus === "connecting"
                      ? "Nym: Connecting..."
                      : mixnetStatus === "error"
                        ? "Nym: Offline"
                        : "Nym: Ready"
                  : "Nym Mixnet: OFF"}
              </span>
              <span className="sm:hidden">
                {mixnetEnabled
                  ? mixnetStatus === "error"
                    ? "Nym !"
                    : mixnetStatus === "connecting"
                      ? "Nym ..."
                      : "Nym ON"
                  : "Nym OFF"}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle color theme"
              title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
              className="rounded-xl border border-zinc-200 bg-white p-2 text-zinc-700 shadow-xs transition-all hover:bg-zinc-50 active:scale-95 dark:border-white/[0.08] dark:bg-[#111214] dark:text-zinc-300 dark:hover:bg-white/[0.06]"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => onTabChange("reputation")}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-medium shadow-xs transition-all active:scale-[0.98] ${
                activeTab === "reputation"
                  ? "border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-300"
                  : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-white/[0.08] dark:bg-[#111214] dark:text-zinc-200 dark:hover:bg-white/[0.06]"
              }`}
            >
              <FlaskConical className="h-3.5 w-3.5 text-amber-500" />
              <span className="hidden sm:inline">Advanced Lab</span>
            </button>

            <button
              type="button"
              onClick={onOpenHowToUse}
              className="flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 shadow-xs transition-all hover:bg-zinc-50 active:scale-[0.98] dark:border-white/[0.08] dark:bg-[#111214] dark:text-zinc-200 dark:hover:bg-white/[0.06]"
            >
              <HelpCircle className="h-3.5 w-3.5 text-amber-500" />
              <span className="hidden sm:inline">How to Use</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Settings"
              className="rounded-xl border border-zinc-200 bg-white p-2 text-zinc-700 shadow-xs transition-all hover:bg-zinc-50 active:scale-95 dark:border-white/[0.08] dark:bg-[#111214] dark:text-zinc-300 dark:hover:bg-white/[0.06]"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Second Tier: 3-Tab Primary Workflow Nav */}
        <div className="pb-4">
          <nav className="grid grid-cols-3 gap-1.5 rounded-2xl border border-zinc-200/80 bg-zinc-100/80 p-1.5 sm:flex sm:items-center dark:border-white/[0.06] dark:bg-white/[0.03]">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTabChange(tab.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2.5 text-xs font-semibold transition-all duration-150 active:scale-[0.985] sm:flex-1 sm:px-4 sm:text-[13px] ${
                    active
                      ? "bg-white text-zinc-950 shadow-[0_1px_3px_rgba(0,0,0,0.08)] dark:bg-white/[0.11] dark:text-white dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1)]"
                      : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100"
                  }`}
                >
                  <span
                    className={`font-mono text-[10px] ${
                      active
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-zinc-500 dark:text-zinc-400"
                    }`}
                  >
                    {tab.step}
                  </span>
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}
