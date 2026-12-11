import { useEffect, useRef } from "react";
import { CampaignShell } from "../../components/customer/CampaignShell";
import { useCampaign } from "../../context/CampaignContext";
import { celebrate } from "../../lib/confetti";
import { rewardLabel } from "../../lib/wheel";
import { getDateParts } from "../../lib/formatDate";

export default function ResultPage() {
  const { status } = useCampaign();
  const fired = useRef(false);
  const when = getDateParts(status.spin_at);

  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    if (status.reward !== "better_luck") celebrate(2500);
  }, []);

  const noPrize = status.reward === "better_luck";

  return (
    <CampaignShell compact>
      <div className="text-center">
        <h1 className="font-display text-[clamp(1.35rem,4.2svh,1.875rem)] font-extrabold leading-tight">
          {noPrize
            ? `Thanks for playing, ${status.full_name?.split(" ")[0]}!`
            : `Congratulations, ${status.full_name?.split(" ")[0]}!`}
        </h1>
        <p className="text-[clamp(0.85rem,2.2svh,1rem)] text-white/80 mb-2">
          {noPrize ? "This time the wheel says" : "You've won"}
        </p>
      </div>

      <div className="glass-card mt-[clamp(0.5rem,2svh,1.25rem)] animate-pop p-[clamp(0.75rem,2.2svh,1rem)] text-center">
        <p className="bg-gradient-to-r from-red-300 via-red-400 to-amber-500 bg-clip-text font-display text-[clamp(1.75rem,5.5svh,2.25rem)] font-extrabold leading-tight text-transparent drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]">
          {rewardLabel(status.reward)}
        </p>

        <dl className="mt-[clamp(0.5rem,2svh,1.5rem)] space-y-2 text-left text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-[clamp(0.95rem,2.4svh,1.125rem)] text-white/60">
              Winner
            </dt>
            <dd className="text-[clamp(0.95rem,2.4svh,1.125rem)] font-semibold">
              {status.full_name}
            </dd>
          </div>
        </dl>

        {when && (
          <div className="mt-[clamp(0.5rem,2svh,1.25rem)]">
            {/* WON ON divider */}
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-gradient-to-r from-transparent to-amber-300/80" />
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
                Won on
              </span>
              <div className="h-px flex-1 bg-gradient-to-l from-transparent to-amber-300/80" />
            </div>

            <p className="mt-2 font-display text-[clamp(1.35rem,3.8svh,1.875rem)] font-semibold leading-tight text-white">
              {when.dateText}
            </p>

            <span className="mt-2 inline-flex items-center gap-2 rounded-full bg-amber-300 px-4 py-1.5 font-display text-[clamp(0.95rem,2.4svh,1.125rem)] font-semibold text-ink-900">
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

      <p className="mt-[clamp(0.5rem,2svh,1rem)] text-center text-xs text-white/60">
        Today's spin has been used. Come back tomorrow for another spin!
      </p>
    </CampaignShell>
  );
}
