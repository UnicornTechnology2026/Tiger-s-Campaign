import { useCallback, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CampaignShell } from "../../components/customer/CampaignShell";
import { Wheel } from "../../components/customer/Wheel";
import { useCampaign } from "../../context/CampaignContext";
import { spinWheel } from "../../services/campaignService";
import { celebrate } from "../../lib/confetti";
import { toMessage } from "../../lib/errors";
import { REWARD_INFO, type RewardKey } from "../../lib/wheel";
import type { SpinResult } from "../../types";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function SpinPage() {
  const navigate = useNavigate();
  const { status, applySpin } = useCampaign();

  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState<RewardKey | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);
  const resultRef = useRef<SpinResult | null>(null);

  const onSpinClick = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      const result = await spinWheel();
      if (!result?.reward || !(result.reward in REWARD_INFO)) {
        throw new Error(
          "Unexpected reward returned: " + String(result?.reward),
        );
      }
      resultRef.current = result;
      setTarget(result.reward);
    } catch (e) {
      console.error("spin failed", e);
      setError(toMessage(e));
      inFlight.current = false;
    } finally {
      setBusy(false);
    }
  }, []);

  const onFinished = useCallback(async () => {
    try {
      celebrate();
    } catch (e) {
      console.error("confetti failed", e); // never block the redirect
    }
    await sleep(1600);
    if (resultRef.current) applySpin(resultRef.current);
    navigate("/result", { replace: true });
  }, [navigate, applySpin, target]);

  return (
    <CampaignShell compact>
      <div className="flex min-h-0 flex-col items-center">
        <div className="shrink-0 text-center">
          <p className="mb-[clamp(0.15rem,1svh,0.5rem)] text-[clamp(1rem,3svh,1.5rem)] [@media(max-height:480px)]:hidden">
            Hi {status.full_name?.split(" ")[0] ?? "there"} 👋
          </p>
          <h1 className="font-display text-[clamp(1.35rem,4.2svh,1.875rem)] font-extrabold leading-tight">
            {target === null ? "Spin Your Luck!" : "Good luck… 🤞"}
          </h1>
        </div>

        {/* The wheel sizes itself to the smaller of: screen width, 26rem, 40% of screen height */}
        <div className="my-[clamp(0.5rem,2.2svh,1.5rem)] w-full shrink-0">
          <Wheel
            target={target}
            busy={busy}
            onSpinClick={() => void onSpinClick()}
            onFinished={() => void onFinished()}
          />
        </div>

        {error && (
          <div
            role="alert"
            className="w-full shrink-0 rounded-xl bg-red-500/20 px-4 py-2 text-center text-sm font-medium text-red-100"
          >
            {error}
          </div>
        )}
        <p className="mt-1 shrink-0 text-center text-[clamp(0.75rem,1.9svh,0.875rem)] text-white/60 [@media(max-height:480px)]:hidden">
          One spin per day — make it count!
        </p>
      </div>
    </CampaignShell>
  );
}
