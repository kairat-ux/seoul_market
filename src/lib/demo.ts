/**
 * Demo mode for showing the site before an SMS gateway is connected: login codes are shown on
 * screen and a banner says so. Never enable it for real customers.
 */
export function isDemoMode(value: string | undefined = process.env.NEXT_PUBLIC_DEMO_MODE): boolean {
  return value === "1" || value === "true";
}
