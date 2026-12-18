/**
 * Wheel geometry. Segment i spans [i*60°, (i+1)*60°] measured clockwise from
 * the top (12 o'clock), where the pointer sits. Each reward appears twice.
 */
export type RewardKey = "free_30ml" | "coupon_25" | "coupon_50";

export const REWARD_INFO: Record<
  RewardKey,
  { label: string; emoji: string; lines: [string] | [string, string] }
> = {
  free_30ml: { label: "Free 30 ML", emoji: "🥃", lines: ["FREE", "30 ML"] },
  coupon_25: { label: "₹25 Coupon", emoji: "🎟️", lines: ["₹25", "COUPON"] },
  coupon_50: { label: "₹50 Coupon", emoji: "🎟️", lines: ["₹50", "COUPON"] },
};

export const REWARD_KEYS = Object.keys(REWARD_INFO) as RewardKey[];

/** Winners recorded before the new rewards went live (shown in admin / exports only). */
const LEGACY_LABELS: Record<string, string> = {
  ml_10: "10 ML (old)",
  ml_20: "20 ML (old)",
  ml_30: "30 ML (old)",
  ml_40: "40 ML (old)",
  ml_45: "45 ML (old)",
};

export function rewardLabel(reward: string | null | undefined): string {
  if (!reward) return "";
  if (reward in REWARD_INFO) return REWARD_INFO[reward as RewardKey].label;
  return LEGACY_LABELS[reward] ?? "";
}

export function rewardEmoji(reward: string | null | undefined): string {
  return reward && reward in REWARD_INFO
    ? REWARD_INFO[reward as RewardKey].emoji
    : "🎁";
}

export type SegmentTone = "red" | "black";

/** Clockwise from the pointer: Free 30 ML, ₹25, ₹50, then the same three again. */
export const WHEEL_SEGMENTS: ReadonlyArray<{
  reward: RewardKey;
  tone: SegmentTone;
}> = [
  { reward: "free_30ml", tone: "red" },
  { reward: "coupon_25", tone: "black" },
  { reward: "coupon_50", tone: "red" },
  { reward: "free_30ml", tone: "black" },
  { reward: "coupon_25", tone: "red" },
  { reward: "coupon_50", tone: "black" },
];

export const SEGMENT_ANGLE = 360 / WHEEL_SEGMENTS.length; // 60
export const SPIN_DURATION_MS = 6000;

/** Colours used by the admin charts (one per reward). */
const CHART_COLORS: Record<RewardKey, string> = {
  free_30ml: "#E11D2E",
  coupon_25: "#FFC400",
  coupon_50: "#2F6BFF",
};

export function rewardColor(reward: string): string {
  return CHART_COLORS[reward as RewardKey] ?? "#888888";
}

export function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return { x: cx + r * Math.sin(rad), y: cy - r * Math.cos(rad) };
}

export function segmentPath(
  index: number,
  r: number,
  cx = 200,
  cy = 200,
): string {
  const a0 = index * SEGMENT_ANGLE;
  const a1 = (index + 1) * SEGMENT_ANGLE;
  const s = polar(cx, cy, r, a0);
  const e = polar(cx, cy, r, a1);
  return `M ${cx} ${cy} L ${s.x.toFixed(2)} ${s.y.toFixed(2)} A ${r} ${r} 0 0 1 ${e.x.toFixed(2)} ${e.y.toFixed(2)} Z`;
}

/**
 * Final rotation (degrees, clockwise, cumulative) that brings the middle of a
 * segment for `reward` under the pointer. If the reward appears on more than
 * one segment (every reward), one of them is picked at random.
 * The reward itself comes from the server; this only animates to it.
 */
export function computeTargetRotation(
  currentRotation: number,
  reward: RewardKey,
): number {
  const matches = WHEEL_SEGMENTS.map((s, i) =>
    s.reward === reward ? i : -1,
  ).filter((i) => i >= 0);
  if (matches.length === 0) throw new Error(`Unknown reward ${reward}`);
  const index = matches[Math.floor(Math.random() * matches.length)];
  const center = index * SEGMENT_ANGLE + SEGMENT_ANGLE / 2;
  const jitter = (Math.random() * 2 - 1) * 22; // stays inside the ±30° segment
  const base = Math.ceil(currentRotation / 360) * 360;
  const fullTurns = 360 * 6;
  return base + fullTurns + ((360 - center) % 360) + jitter;
}
