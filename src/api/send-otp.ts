import { randomInt } from "node:crypto";
import {
  MAX_SENDS_PER_WINDOW,
  OTP_LENGTH,
  OTP_TTL_MS,
  RESEND_GAP_MS,
  SEND_WINDOW_MS,
  getCustomer,
  hashCode,
  sb,
  sendOtpSms,
} from "./_lib.js";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST")
    return res.status(405).json({ error: "METHOD_NOT_ALLOWED" });

  try {
    const customer = await getCustomer(req);
    if (!customer) return res.status(401).json({ error: "NOT_AUTHENTICATED" });
    const mobile = customer.mobile;

    // Campaign switch + "already spun" checks, so no SMS is wasted.
    const [cfgRes, spinRes] = await Promise.all([
      sb(`app_config?key=eq.campaign_active&select=value`),
      sb(`campaign_spins?customer_id=eq.${customer.id}&select=id&limit=1`),
    ]);
    const cfg = await cfgRes.json();
    if (cfg[0]?.value !== "true")
      return res.status(403).json({ error: "CAMPAIGN_INACTIVE" });
    const spins = await spinRes.json();
    if (Array.isArray(spins) && spins.length > 0)
      return res.status(409).json({ error: "ALREADY_PARTICIPATED" });

    // Per-number throttling (applies across sessions, so a number can't be spammed).
    const prevRes = await sb(`otp_codes?mobile=eq.${mobile}&select=*`);
    if (!prevRes.ok) throw new Error(await prevRes.text());
    const prev = (await prevRes.json())[0];
    const now = Date.now();

    if (prev) {
      const wait = RESEND_GAP_MS - (now - Date.parse(prev.last_sent_at));
      if (wait > 0)
        return res.status(429).json({
          error: "OTP_RESEND_WAIT",
          retry_after: Math.ceil(wait / 1000),
        });
    }

    let windowStart = prev ? Date.parse(prev.window_started_at) : now;
    let sends = prev ? prev.send_count : 0;
    if (!prev || now - windowStart > SEND_WINDOW_MS) {
      windowStart = now;
      sends = 0;
    }
    if (sends >= MAX_SENDS_PER_WINDOW)
      return res.status(429).json({ error: "OTP_LIMIT_REACHED" });

    const code = String(randomInt(10 ** (OTP_LENGTH - 1), 10 ** OTP_LENGTH));

    const save = await sb("otp_codes?on_conflict=mobile", {
      method: "POST",
      prefer: "resolution=merge-duplicates,return=minimal",
      body: JSON.stringify({
        mobile,
        code_hash: hashCode(mobile, code),
        expires_at: new Date(now + OTP_TTL_MS).toISOString(),
        last_sent_at: new Date(now).toISOString(),
        window_started_at: new Date(windowStart).toISOString(),
        send_count: sends + 1,
        attempts: 0,
      }),
    });
    if (!save.ok) throw new Error(await save.text());

    try {
      await sendOtpSms(mobile, code);
    } catch (e) {
      // SMS failed: drop the code so the customer can retry straight away.
      await sb(`otp_codes?mobile=eq.${mobile}`, { method: "DELETE" }).catch(
        () => {},
      );
      throw e;
    }

    return res
      .status(200)
      .json({ ok: true, retry_after: RESEND_GAP_MS / 1000 });
  } catch (e) {
    console.error("send-otp failed:", e);
    return res.status(502).json({ error: "OTP_SEND_FAILED" });
  }
}
