import {
  MAX_ATTEMPTS,
  OTP_LENGTH,
  getCustomer,
  hashCode,
  isVerifiedToday,
  safeEqual,
  sb,
} from "./_lib.js";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST")
    return res.status(405).json({ error: "METHOD_NOT_ALLOWED" });

  const code = String(req.body?.code ?? "");
  if (!new RegExp(`^\\d{${OTP_LENGTH}}$`).test(code))
    return res.status(400).json({ error: "INVALID_OTP" });

  try {
    const customer = await getCustomer(req);
    if (!customer) return res.status(401).json({ error: "NOT_AUTHENTICATED" });
    const mobile = customer.mobile;

    // Already verified TODAY: nothing more to do.
    if (isVerifiedToday(customer))
      return res
        .status(200)
        .json({ verified: true, attempts_left: MAX_ATTEMPTS });

    const rowRes = await sb(`otp_codes?mobile=eq.${mobile}&select=*`);
    if (!rowRes.ok) throw new Error(await rowRes.text());
    const row = (await rowRes.json())[0];

    if (!row || Date.parse(row.expires_at) < Date.now())
      return res.status(400).json({ error: "OTP_EXPIRED" });
    if (row.attempts >= MAX_ATTEMPTS)
      return res.status(429).json({ error: "OTP_ATTEMPTS_EXCEEDED" });

    const claim = await sb(
      `otp_codes?mobile=eq.${mobile}&attempts=eq.${row.attempts}`,
      {
        method: "PATCH",
        prefer: "return=representation",
        body: JSON.stringify({ attempts: row.attempts + 1 }),
      },
    );
    if (!claim.ok) throw new Error(await claim.text());
    if ((await claim.json()).length === 0)
      return res.status(429).json({ error: "OTP_BUSY" });

    if (!safeEqual(row.code_hash, hashCode(mobile, code)))
      return res.status(200).json({
        verified: false,
        attempts_left: MAX_ATTEMPTS - (row.attempts + 1),
      });

    const mark = await sb(`customers?id=eq.${customer.id}`, {
      method: "PATCH",
      prefer: "return=minimal",
      body: JSON.stringify({
        otp_verified: true,
        otp_verified_at: new Date().toISOString(),
        otp_attempts: 0,
      }),
    });
    if (!mark.ok) throw new Error(await mark.text());

    // Log every successful verification (the customer row only keeps the latest).
    await sb("otp_verifications", {
      method: "POST",
      prefer: "return=minimal",
      body: JSON.stringify({ customer_id: customer.id }),
    }).catch((e: unknown) => console.error("otp log failed:", e));

    await sb(`otp_codes?mobile=eq.${mobile}`, { method: "DELETE" });
    return res
      .status(200)
      .json({ verified: true, attempts_left: MAX_ATTEMPTS });
  } catch (e) {
    console.error("verify-otp failed:", e);
    return res.status(500).json({ error: "OTP_VERIFY_FAILED" });
  }
}
