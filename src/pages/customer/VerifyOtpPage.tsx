import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CampaignShell } from "../../components/customer/CampaignShell";
import { OtpInput } from "../../components/customer/OtpInput";
import { Spinner } from "../../components/common/Spinner";
import { useCampaign } from "../../context/CampaignContext";
import { sendOtp, verifyOtp } from "../../services/campaignService";
import { config } from "../../lib/config";
import { maskMobile } from "../../lib/validation";
import { errorCode, toMessage } from "../../lib/errors";

export default function VerifyOtpPage() {
  const navigate = useNavigate();
  const { status, refresh } = useCampaign();

  const [otp, setOtp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // The OTP was just sent from the register page, so start the resend timer.
  const [cooldown, setCooldown] = useState(config.otpResendSeconds);
  const inFlight = useRef(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const resend = async () => {
    if (resending || cooldown > 0) return;
    setResending(true);
    setError(null);
    setNotice(null);
    try {
      await sendOtp();
      setOtp("");
      setNotice("A new OTP has been sent.");
      setCooldown(config.otpResendSeconds);
    } catch (e) {
      if (errorCode(e) === "OTP_RESEND_WAIT")
        setCooldown(config.otpResendSeconds);
      setError(toMessage(e));
    } finally {
      setResending(false);
    }
  };

  const submit = async () => {
    if (otp.length !== config.otpLength) {
      setError(`Please enter the ${config.otpLength}-digit OTP.`);
      return;
    }
    if (inFlight.current) return;
    inFlight.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const res = await verifyOtp(otp);
      if (res.verified) {
        await refresh();
        navigate("/spin", { replace: true });
      } else {
        setOtp("");
        const left = res.attempts_left;
        setError(
          typeof left === "number" && left <= 0
            ? "Too many incorrect attempts. Please tap Resend OTP to get a new code."
            : typeof left === "number"
              ? `Incorrect OTP. ${left} attempt${left === 1 ? "" : "s"} left.`
              : "Incorrect OTP. Please try again.",
        );
      }
    } catch (e) {
      setOtp("");
      setError(toMessage(e));
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  };

  return (
    <CampaignShell>
      <div className="space-y-5 glass-card">
        <div className="text-center">
          <h1 className="font-display text-2xl font-extrabold">
            Verify your number
          </h1>
          <p className="mt-1 text-sm text-white/70">
            Enter the {config.otpLength}-digit OTP sent by SMS to{" "}
            <span className="font-semibold text-white">
              {maskMobile(status.mobile)}
            </span>
          </p>
        </div>

        <OtpInput
          value={otp}
          length={config.otpLength}
          onChange={(v) => {
            setOtp(v);
            if (error) setError(null);
            if (notice) setNotice(null);
          }}
          disabled={submitting}
          hasError={!!error}
        />

        {notice && !error && (
          <p
            role="status"
            className="text-center text-sm font-semibold text-amber-300"
          >
            {notice}
          </p>
        )}

        {error && (
          <div
            role="alert"
            className="animate-pop rounded-xl bg-red-950/70 px-4 py-3 text-center text-sm font-semibold text-white ring-1 ring-red-300/60"
          >
            ⚠️ {error}
          </div>
        )}

        <button
          type="button"
          className="btn-primary"
          onClick={() => void submit()}
          disabled={submitting || otp.length !== config.otpLength}
        >
          {submitting ? (
            <>
              <Spinner /> Verifying…
            </>
          ) : (
            "Verify & Continue →"
          )}
        </button>

        <div className="flex items-center justify-between text-sm text-white">
          <Link to="/register" className="">
            Change number
          </Link>
          <button
            type="button"
            className="disabled:opacity-60"
            disabled={resending || cooldown > 0}
            onClick={() => void resend()}
          >
            {resending
              ? "Sending…"
              : cooldown > 0
                ? `Resend OTP in ${cooldown}s`
                : "Resend OTP"}
          </button>
        </div>
      </div>
    </CampaignShell>
  );
}
