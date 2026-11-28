export const DELIVERY_BUSINESS_DAYS = { min: 10, max: 14 } as const;

const SATURDAY = 6;
const SUNDAY = 0;

/** Adds business days (Mon–Fri), ignoring public holidays. Returns a new Date. */
export function addBusinessDays(start: Date, days: number): Date {
  const result = new Date(start.getTime());
  let added = 0;
  while (added < days) {
    result.setUTCDate(result.getUTCDate() + 1);
    const weekday = result.getUTCDay();
    if (weekday !== SATURDAY && weekday !== SUNDAY) added += 1;
  }
  return result;
}

export interface ArrivalWindow {
  from: Date;
  to: Date;
}

/** Expected arrival in Almaty, counted from the day the item was bought in Korea. */
export function estimateArrival(purchasedAt: Date): ArrivalWindow {
  return {
    from: addBusinessDays(purchasedAt, DELIVERY_BUSINESS_DAYS.min),
    to: addBusinessDays(purchasedAt, DELIVERY_BUSINESS_DAYS.max),
  };
}
