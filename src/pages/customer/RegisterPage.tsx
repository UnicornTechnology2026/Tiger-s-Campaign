import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { CampaignShell } from "../../components/customer/CampaignShell";
import { Spinner } from "../../components/common/Spinner";
import { useCampaign } from "../../context/CampaignContext";
import { registerCustomer, sendOtp } from "../../services/campaignService";
import {
  normalizeMobileInput,
  validateMobile,
  validateName,
} from "../../lib/validation";
import { toMessage, errorCode } from "../../lib/errors";
import { PrivacyPolicyModal } from "../../components/customer/PrivacyPolicyModal";

const OPEN_HOUR = 17; // 5 PM India time
const isBeforeOpening = () =>
  new Date(Date.now() + 5.5 * 60 * 60 * 1000).getUTCHours() < OPEN_HOUR;

export default function RegisterPage() {
  const navigate = useNavigate();
  const { status, refresh } = useCampaign();

  const [name, setName] = useState(status.full_name ?? "");
  const [mobile, setMobile] = useState(status.mobile ?? "");
  const [touched, setTouched] = useState({ name: false, mobile: false });
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const inFlight = useRef(false); // blocks double taps / duplicate submissions

  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [confirmedAge, setConfirmedAge] = useState(false);
  const [showPolicy, setShowPolicy] = useState(false);

  const [closed, setClosed] = useState(isBeforeOpening);
  useEffect(() => {
    const timer = setInterval(() => setClosed(isBeforeOpening()), 5000);
    return () => clearInterval(timer);
  }, []);

  const nameError = validateName(name);
  const mobileError = validateMobile(mobile);
  const consentGiven = acceptedPrivacy && confirmedAge;

  const LEGAL_AGE = 25;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched({ name: true, mobile: true });
    setServerError(null);
    if (nameError || mobileError || !consentGiven || closed || inFlight.current)
      return;

    inFlight.current = true;
    setSubmitting(true);
    try {
      const res = await registerCustomer(
        name.trim().replace(/\s+/g, " "),
        mobile,
      );
      if (res?.status === "spin") {
        await refresh();
        navigate("/result", { replace: true });
        return;
      }
      try {
        await sendOtp();
      } catch (err) {
        // Before opening time: stay on this page and show the message.
        if (errorCode(err) === "GAME_NOT_STARTED") throw err;
      }
      await refresh();
      navigate("/verify");
    } catch (err) {
      setServerError(toMessage(err));
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  };

  return (
    <CampaignShell compact>
      <form
        onSubmit={onSubmit}
        noValidate
        className="glass-card space-y-[clamp(0.5rem,1.8svh,1.25rem)] !p-[clamp(0.75rem,2svh,1rem)]"
      >
        <div className="text-center">
          <h1 className="font-display text-[clamp(1.5rem,6.2svh,1.875rem)] font-normal leading-none tracking-wider drop-shadow-[0_3px_0_rgba(0,0,0,0.35)]">
            <span className="bg-gradient-to-r from-amber-300 via-orange-400 to-brand-400 bg-clip-text text-transparent">
              Get ready to spin!
            </span>
          </h1>
        </div>

        <div>
          <label htmlFor="name" className="mb-1 block text-sm font-semibold">
            Full name
          </label>
          <input
            id="name"
            className="field-input !py-[clamp(0.5rem,1.6svh,0.875rem)]"
            placeholder="e.g. Rahul Sharma"
            autoComplete="name"
            value={name}
            maxLength={60}
            disabled={submitting}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, name: true }))}
            aria-invalid={touched.name && !!nameError}
          />
          {touched.name && nameError && (
            <p className="mt-1 text-xs font-medium text-red-300">{nameError}</p>
          )}
        </div>

        <div>
          <label htmlFor="mobile" className="mb-1 block text-sm font-semibold">
            Mobile number
          </label>
          <div className="flex overflow-hidden rounded-xl border border-white/30 bg-white/95 focus-within:border-amber-400 focus-within:ring-4 focus-within:ring-amber-400/40">
            <span className="flex items-center border-r border-slate-200 bg-slate-100 px-3 text-base font-semibold text-slate-600">
              +91
            </span>
            <input
              id="mobile"
              className="w-full bg-transparent px-4 py-[clamp(0.5rem,1.6svh,0.875rem)] text-base text-slate-900 placeholder-slate-400 outline-none"
              placeholder="10-digit mobile number"
              inputMode="numeric"
              autoComplete="tel-national"
              value={mobile}
              disabled={submitting}
              onChange={(e) => setMobile(normalizeMobileInput(e.target.value))}
              onBlur={() => setTouched((t) => ({ ...t, mobile: true }))}
              aria-invalid={touched.mobile && !!mobileError}
            />
          </div>
          {touched.mobile && mobileError && (
            <p className="mt-1 text-xs font-medium text-red-300">
              {mobileError}
            </p>
          )}
        </div>

        <div className="space-y-[clamp(0.4rem,1.4svh,0.75rem)] text-[clamp(0.75rem,1.8svh,0.875rem)] leading-snug">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              className="mt-0.5 h-5 w-5 shrink-0 accent-amber-400"
              checked={acceptedPrivacy}
              disabled={submitting}
              onChange={(e) => setAcceptedPrivacy(e.target.checked)}
            />
            <span>
              I have read and agree to the{" "}
              <button
                type="button"
                onClick={() => setShowPolicy(true)}
                className="font-semibold text-amber-300 "
              >
                Privacy Policy
              </button>
              .
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              className="mt-0.5 h-5 w-5 shrink-0 accent-amber-400"
              checked={confirmedAge}
              disabled={submitting}
              onChange={(e) => setConfirmedAge(e.target.checked)}
            />
            <span>I confirm that I am {LEGAL_AGE} years of age or older.</span>
          </label>
        </div>

        {closed && (
          <div
            role="status"
            className="rounded-xl bg-amber-300 px-3 py-2 text-center text-sm font-bold text-slate-900"
          >
            The game opens at 5 PM. Please come back then!
          </div>
        )}

        {serverError && !closed && (
          <div
            role="alert"
            className="rounded-xl bg-red-500/20 px-3 py-2 text-xs font-medium text-red-100"
          >
            {serverError}
          </div>
        )}

        <button
          type="submit"
          className="btn-primary !py-[clamp(0.6rem,1.8svh,1rem)]"
          disabled={submitting || !consentGiven || closed}
        >
          {submitting ? (
            <>
              <Spinner /> Sending OTP…
            </>
          ) : (
            "Send OTP →"
          )}
        </button>
      </form>
      <PrivacyPolicyModal
        open={showPolicy}
        onClose={() => setShowPolicy(false)}
      />
    </CampaignShell>
  );
}
