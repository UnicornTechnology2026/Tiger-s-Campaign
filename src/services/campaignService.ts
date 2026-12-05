import { customerSupabase as sb } from "../lib/supabase";
import type { MyStatus, OtpResult, SpinResult } from "../types";

/**
 * Customer identity = an anonymous Supabase Auth session. The server derives
 * the customer from the session JWT (auth.uid()); nothing here sends a customer
 * id or a reward.
 */
async function ensureSession(): Promise<void> {
  const { data } = await sb.auth.getSession();
  if (data.session) return;
  const { error } = await sb.auth.signInAnonymously();
  if (error) throw error;
}

const EMPTY: MyStatus = {
  status: "unregistered",
  full_name: null,
  mobile: null,
  reward: null,
  claim_id: null,
  spin_at: null,
};

export async function getMyStatus(): Promise<MyStatus> {
  const { data: s } = await sb.auth.getSession();
  if (!s.session) return EMPTY;
  const { data, error } = await sb.rpc("get_my_status");
  if (error) throw error;
  return { ...EMPTY, ...(data as Partial<MyStatus>) };
}

export async function registerCustomer(
  fullName: string,
  mobile: string,
): Promise<{ status: string }> {
  await ensureSession();
  const { data, error } = await sb.rpc("register_customer", {
    p_name: fullName,
    p_mobile: mobile,
  });
  if (error) throw error;
  return data as { status: string };
}

/**
 * OTP calls go to the serverless functions in /api. The customer's session
 * token is sent so the server knows who is asking; the mobile number is never
 * sent from the browser. Errors are thrown as the server's error code so
 * lib/errors.ts can translate them.
 */
async function callOtpApi<T>(path: string, body: object = {}): Promise<T> {
  const { data } = await sb.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("NOT_AUTHENTICATED");

  const res = await fetch(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      json.error ||
        (res.status === 404 ? "OTP_SERVICE_UNAVAILABLE" : "OTP_FAILED"),
    );
  }
  return json as T;
}

export async function sendOtp(): Promise<void> {
  await callOtpApi("/api/send-otp");
}

export async function verifyOtp(otp: string): Promise<OtpResult> {
  return callOtpApi<OtpResult>("/api/verify-otp", { code: otp });
}

export async function spinWheel(): Promise<SpinResult> {
  const { data, error } = await sb.rpc("spin_wheel");
  if (error) throw error;
  return data as SpinResult;
}
