import type { ReactNode } from "react";
import { config } from "../../lib/config";
// import logo from "../../assest/logo.png";
import logoText from "../../assest/logo-text.webp";
import logo from "../../assest/logo.png";

/** Mobile-first backdrop (public/bg_print.webp) shared by all customer pages. */
export function CampaignShell({
  children,
  fill = false,
  compact = false,
}: {
  children: ReactNode;
  /** Stretch <main> to the full screen height so a page can pin content to the bottom. */
  fill?: boolean;
  /** Fit everything inside one screen (no scrolling): smaller logo and spacing. */
  compact?: boolean;
}) {
  return (
    <div
      className={`campaign-bg relative text-white ${compact ? "h-[100svh] overflow-hidden" : ""}`}
    >
      <div
        className={`relative mx-auto flex w-full max-w-md flex-col px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] ${compact ? "h-full" : "min-h-full"}`}
      >
        {/* Logo + page content start near the top, so the gap between them stays small */}
        <div
          className={`flex flex-1 flex-col justify-start ${compact ? "min-h-0 pt-1" : "pt-6"}`}
        >
          <header
            className={`tc-logo-in flex justify-center ${compact ? "mb-2" : "mb-8"}`}
          >
            <img
              src={logoText}
              alt={config.campaignName}
              width={562}
              height={720}
              className={`tc-logo-float w-auto object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.45)] ${compact ? "h-[clamp(4rem,14svh,8rem)]" : "h-[clamp(6.5rem,16svh,12rem)]"}`}
            />
          </header>
          <img
            src={logo}
            alt={config.campaignName}
            width={562}
            height={720}
            className={`tc-logo-float w-auto object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.45)] ${compact ? "h-[clamp(4rem,18svh,8rem)]" : "h-[clamp(6.5rem,20svh,12rem)]"}`}
          />

          <main
            className={`campaign-stagger flex flex-col ${fill ? "flex-1" : ""} ${compact ? "min-h-0 flex-1 overflow-y-auto [justify-content:safe_center] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" : ""}`}
          >
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
