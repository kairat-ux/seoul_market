import { isDemoMode } from "./demo";

const MOBIZON_ENDPOINT = "https://api.mobizon.kz/service/message/sendSmsMessage";
const SEND_TIMEOUT_MS = 10_000;

export type SmsResult = { ok: true } | { ok: false; error: string };

export interface SmsSender {
  kind: "mobizon" | "dev";
  /** phone in +7XXXXXXXXXX form */
  send(phone: string, text: string): Promise<SmsResult>;
}

interface MobizonOptions {
  apiKey: string;
  from?: string;
  fetchImpl?: typeof fetch;
}

interface MobizonResponse {
  code?: number;
  message?: string;
}

/** Mobizon (mobizon.kz) SMS gateway. Errors are returned, never thrown. */
export function createMobizonSender({ apiKey, from, fetchImpl = fetch }: MobizonOptions): SmsSender {
  return {
    kind: "mobizon",
    async send(phone, text) {
      const url = `${MOBIZON_ENDPOINT}?output=json&api=v1&apiKey=${encodeURIComponent(apiKey)}`;
      const body = new URLSearchParams({ recipient: phone.replace(/\D/g, ""), text });
      if (from) body.set("from", from);
      try {
        const response = await fetchImpl(url, {
          method: "POST",
          headers: { "content-type": "application/x-www-form-urlencoded" },
          body: body.toString(),
          signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
        });
        const result = (await response.json()) as MobizonResponse;
        return result.code === 0
          ? { ok: true }
          : { ok: false, error: `mobizon code ${result.code}: ${result.message ?? ""}`.trim() };
      } catch (error: unknown) {
        return { ok: false, error: error instanceof Error ? error.message : String(error) };
      }
    },
  };
}

/** Development and demo only: prints messages to the server log instead of sending them. */
function createDevSender(): SmsSender {
  return {
    kind: "dev",
    async send(phone, text) {
      console.info(`[dev-sms] to ${phone}: ${text}`);
      return { ok: true };
    },
  };
}

interface SmsEnv {
  MOBIZON_API_KEY?: string;
  SMS_SENDER_NAME?: string;
  NODE_ENV?: string;
  NEXT_PUBLIC_DEMO_MODE?: string;
}

/**
 * Picks the SMS channel from the environment; null means SMS is not configured. A real key always
 * wins; without one, production fakes codes only in explicit demo mode.
 */
export function resolveSmsSender(env: SmsEnv = process.env): SmsSender | null {
  if (env.MOBIZON_API_KEY) {
    return createMobizonSender({ apiKey: env.MOBIZON_API_KEY, from: env.SMS_SENDER_NAME || undefined });
  }
  const canFake = env.NODE_ENV !== "production" || isDemoMode(env.NEXT_PUBLIC_DEMO_MODE);
  return canFake ? createDevSender() : null;
}
