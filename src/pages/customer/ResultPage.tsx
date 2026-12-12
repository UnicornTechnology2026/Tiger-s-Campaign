import { useEffect, useRef } from "react";
import { CampaignShell } from "../../components/customer/CampaignShell";
import { useCampaign } from "../../context/CampaignContext";
import { celebrate } from "../../lib/confetti";
import { rewardLabel } from "../../lib/wheel";
import { getDateParts } from "../../lib/formatDate";

const CONGRATS_CSS = `
@keyframes congrats-shine{0%{background-position:0% 50%}100%{background-position:200% 50%}}
@keyframes congrats-in{from{opacity:0;transform:translateY(8px) scale(.94)}to{opacity:1;transform:none}}
.congrats-title{
  background:linear-gradient(100deg,#FFF3B0 0%,#FFD43B 25%,#FF4A3C 50%,#FFD43B 75%,#FFF3B0 100%);
  background-size:200% auto;
  -webkit-background-clip:text;background-clip:text;color:transparent;
  filter:drop-shadow(0 3px 8px rgba(0,0,0,.55));
  letter-spacing:.01em;
  animation:congrats-in .6s ease-out both,congrats-shine 3.5s linear infinite;
}
@media (prefers-reduced-motion: reduce){.congrats-title{animation:none}}
`;

export default function ResultPage() {
  const { status } = useCampaign();
  const fired = useRef(false);
  const when = getDateParts(status.spin_at);

  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    celebrate(2500);
  }, []);

  return (
    <CampaignShell compact>
      <div className="flex max-h-full min-h-0 flex-col">
        {/* Heading stays fixed; only the card below scrolls on very short screens */}
        <div className="shrink-0 text-center">
          <style>{CONGRATS_CSS}</style>
          <p className="text-[clamp(0.65rem,1.8svh,0.85rem)] font-semibold uppercase tracking-[0.3em] text-amber-300">
            ★ Winner ★
          </p>
          <h1 className="congrats-title -mt-1 font-display text-[clamp(1.4rem,min(8.2vw,5.4svh),2.75rem)] font-extrabold leading-[1.3] pb-[0.3em] whitespace-nowrap">
            Congratulations
          </h1>
          <div className="mx-auto mt-[clamp(0.15rem,0.8svh,0.5rem)] flex w-full max-w-[clamp(11rem,62vw,16rem)] items-center gap-3">
            <div className="h-px flex-1 bg-gradient-to-r from-transparent to-amber-300/80" />
            <span className="text-[clamp(0.75rem,2svh,1rem)] font-medium uppercase tracking-[0.2em] text-white/80">
              You've won
            </span>
            <div className="h-px flex-1 bg-gradient-to-l from-transparent to-amber-300/80" />
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden mt-[clamp(0.25rem,1svh,0.5rem)]">
          <div className="glass-card mt-[clamp(0.5rem,2svh,1.25rem)] animate-pop p-[clamp(0.75rem,2.2svh,1rem)] text-center">
            <p className="bg-gradient-to-r from-red-300 via-red-400 to-amber-500 bg-clip-text font-display text-[clamp(1.75rem,5.5svh,2.25rem)] font-extrabold leading-tight text-transparent drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]">
              {rewardLabel(status.reward)}
            </p>

            <dl className="mt-[clamp(0.5rem,2svh,1.5rem)] space-y-2 text-left text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="shrink-0 text-[clamp(0.9rem,2.6svh,1.125rem)] text-white/60">
                  Winner
                </dt>
                <dd className="min-w-0 break-words text-right font-display text-[clamp(0.95rem,2.5svh,1.3rem)] font-extrabold uppercase tracking-wide text-amber-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)]">
                  {status.full_name}
                </dd>
              </div>
            </dl>

            {when && (
              <div className="mt-[clamp(0.4rem,1.8svh,1.25rem)]">
                {/* WON ON divider */}
                <div className="flex items-center gap-3">
                  <div className="h-px flex-1 bg-gradient-to-r from-transparent to-amber-300/80" />
                  <span className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
                    Won on
                  </span>
                  <div className="h-px flex-1 bg-gradient-to-l from-transparent to-amber-300/80" />
                </div>

                <p className="mt-[clamp(0.35rem,1.2svh,0.75rem)] font-display text-[clamp(1.2rem,3.8svh,1.875rem)] font-semibold leading-tight text-white">
                  {when.dateText}
                </p>

                <span className="mt-[clamp(0.35rem,1.2svh,0.75rem)] inline-flex items-center gap-2 rounded-full bg-amber-300 px-4 py-1.5 font-display text-[clamp(0.95rem,2.4svh,1.125rem)] font-semibold text-ink-900">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3 2" />
                  </svg>
                  {when.time}
                </span>
              </div>
            )}
          </div>

          <p className="mt-[clamp(0.5rem,2svh,1rem)] text-center text-[clamp(0.68rem,1.7svh,0.8rem)] text-white/60">
            Today's spin has been used. Come back tomorrow for another spin!
          </p>
        </div>
      </div>
    </CampaignShell>
  );
}
