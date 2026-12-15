import { createHash, timingSafeEqual } from "node:crypto";

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const OTP_LENGTH = 6; // keep in sync with src/lib/config.ts
export const OTP_TTL_MS = 5 * 60 * 1000; // code is valid for 5 minutes
export const RESEND_GAP_MS = 45 * 1000; // min gap between two SMS to one number
export const SEND_WINDOW_MS = 60 * 60 * 1000;
export const MAX_SENDS_PER_WINDOW = 5; // SMS per number per hour
export const MAX_ATTEMPTS = 3; // wrong guesses per code

export type Customer = {
  id: string;
  mobile: string;
  otp_verified: boolean;
  otp_verified_at: string | null;
};

export const todayIST = () =>
  new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);

export const isVerifiedToday = (c: Customer) =>
  c.otp_verified &&
  !!c.otp_verified_at &&
  new Date(Date.parse(c.otp_verified_at) + 5.5 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10) === todayIST();

export const hashCode = (mobile: string, code: string) => {
  const secret = process.env.OTP_SECRET;
  if (!secret) throw new Error("OTP_SECRET env var missing");
  return createHash("sha256")
    .update(`${mobile}:${code}:${secret}`)
    .digest("hex");
};

export const safeEqual = (a: string, b: string) => {
  const A = Buffer.from(a);
  const B = Buffer.from(b);
  return A.length === B.length && timingSafeEqual(A, B);
};

/** Server-side Supabase REST call using the service-role key (never sent to the browser). */
export async function sb(
  path: string,
  init: RequestInit & { prefer?: string } = {},
) {
  if (!SUPABASE_URL || !SERVICE_KEY)
    throw new Error("Supabase server env vars missing");
  const { prefer, ...rest } = init;
  return fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...rest,
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      "Content-Type": "application/json",
      ...(prefer ? { Prefer: prefer } : {}),
    },
  });
}

/**
 * Who is calling? Validates the customer's Supabase session token and loads
 * their registration. The mobile number always comes from the database, never
 * from the request body, so nobody can ask for an OTP to an arbitrary number.
 */
export async function getCustomer(req: any): Promise<Customer | null> {
  if (!SUPABASE_URL || !SERVICE_KEY)
    throw new Error("Supabase server env vars missing");

  const header: string = req.headers?.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) {
    console.error("getCustomer: no bearer token");
    return null;
  }

  const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${token}` },
  });
  if (!userRes.ok) {
    console.error(
      "getCustomer: auth/v1/user failed",
      userRes.status,
      await userRes.text(),
    );
    return null;
  }
  const user = await userRes.json();
  if (!user?.id) return null;

  const res = await sb(
    `customers?auth_user_id=eq.${encodeURIComponent(user.id)}&select=id,mobile,otp_verified,otp_verified_at&limit=1`,
  );
  if (!res.ok) throw new Error(await res.text());
  const rows = await res.json();
  if (!rows[0]) console.error("getCustomer: no customer row for user", user.id);
  return rows[0] ?? null;
}

export async function sendOtpSms(mobile: string, code: string) {
  const url = process.env.APITXT_SEND_URL; // https://apitxt.com/api/sendOTP
  const authkey = process.env.APITXT_AUTH_KEY;
  if (!url || !authkey) throw new Error("APITxT env vars missing");

  const body = new URLSearchParams({
    authkey,
    mobile: `91${mobile}`,
    otp: code,
    channel: "sms",
  });
  if (process.env.APITXT_TEMPLATE_ID)
    body.set("template_id", process.env.APITXT_TEMPLATE_ID);

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  const text = await res.text();
  if (!res.ok) {
    console.error("APITxT error:", res.status, text);
    throw new Error(`APITxT ${res.status}: ${text}`);
  }

  try {
    const json = JSON.parse(text);
    const failed =
      json.success === false ||
      ["error", "failed", "fail", false].includes(json.status);
    if (failed) {
      console.error("APITxT rejected:", text);
      throw new Error(`APITxT rejected: ${text}`);
    }
  } catch (e) {
    if (e instanceof SyntaxError) return; // non-JSON 2xx reply = accepted
    throw e;
  }
}
