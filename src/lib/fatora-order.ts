const PLANS = ["pro", "coins_100", "coins_500", "coins_1000"] as const;
export type FatoraPlan = (typeof PLANS)[number];

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function signature(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signed = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  let binary = "";
  for (const byte of new Uint8Array(signed)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export async function createSignedFatoraOrderId(
  plan: FatoraPlan,
  userId: string,
  timestamp: number,
  secret: string,
): Promise<string> {
  if (!PLANS.includes(plan) || !UUID_PATTERN.test(userId) || !Number.isSafeInteger(timestamp) || !secret) {
    throw new Error("invalid_payment_order");
  }
  const issuedAt = String(timestamp);
  const payload = `${plan}|${userId}|${issuedAt}`;
  return `${plan}_${userId}_${issuedAt}_${await signature(payload, secret)}`;
}

export async function verifySignedFatoraOrderId(orderId: string, secret: string): Promise<{
  plan: FatoraPlan;
  userId: string;
} | null> {
  if (!secret) return null;
  const parts = orderId.split("_");
  if (parts.length < 4) return null;
  const signaturePart = parts.at(-1);
  const timestamp = parts.at(-2);
  const userId = parts.at(-3);
  const planValue = parts.slice(0, -3).join("_");
  if (!signaturePart || !timestamp || !userId || !PLANS.includes(planValue as FatoraPlan)) return null;
  if (!/^\d{13}$/.test(timestamp) || !UUID_PATTERN.test(userId)) return null;
  const plan = planValue as FatoraPlan;
  const payload = `${plan}|${userId}|${timestamp}`;
  const expected = await signature(payload, secret);
  if (signaturePart !== expected) return null;
  return { plan, userId };
}