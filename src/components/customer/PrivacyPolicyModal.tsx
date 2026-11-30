import { useEffect } from "react";

interface Props {
  open: boolean;
  onClose: () => void;
}

/**
 * Draft policy text — have it reviewed by your legal team and replace the
 * brand / contact details before going live.
 */
export function PrivacyPolicyModal({ open, onClose }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-2xl bg-white text-slate-800 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2
            id="privacy-title"
            className="font-display text-xl font-extrabold"
          >
            Privacy Policy
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-1 text-2xl leading-none text-slate-500 hover:text-slate-900"
          >
            ×
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-5 py-4 text-sm leading-relaxed">
          <section>
            <h3 className="font-bold">1. What we collect</h3>
            <p>
              Your full name and mobile number, the OTP you enter to verify the
              number, and the reward you win in this campaign.
            </p>
          </section>
          <section>
            <h3 className="font-bold">2. Why we collect it</h3>
            <p>
              To verify you, allow one spin per participant, show your reward,
              and let our outlet staff confirm your claim when you redeem it.
            </p>
          </section>
          <section>
            <h3 className="font-bold">3. How we use and share it</h3>
            <p>
              Your details are used only for running this campaign. We do not
              sell your data. It is shared only with service providers who help
              us run the campaign (for example hosting and SMS delivery), and
              where the law requires.
            </p>
          </section>
          <section>
            <h3 className="font-bold">4. Age requirement</h3>
            <p>
              This campaign is only for people who have reached the legal
              drinking age in their state. By taking part you confirm that you
              meet this requirement.
            </p>
          </section>
          <section>
            <h3 className="font-bold">5. How long we keep it</h3>
            <p>
              We keep your data only as long as needed for the campaign and for
              legal or accounting purposes, then delete or anonymise it.
            </p>
          </section>
          <section>
            <h3 className="font-bold">6. Your choices</h3>
            <p>
              You can ask us to access, correct or delete your data at any time
              by contacting us at [your-email@example.com].
            </p>
          </section>
          <section>
            <h3 className="font-bold">7. Security</h3>
            <p>
              We use reasonable technical and organisational safeguards to
              protect your information.
            </p>
          </section>
        </div>

        <div className="border-t border-slate-200 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="btn-primary !py-3 !text-base"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
