const LOCAL_DIGITS = 10;
const GROUPS = [3, 3, 2, 2];

/** Kazakhstan mobile numbers start with 7 (7xx), so a leading 7 is the country code only before another 7. */
function hasCountryCode(raw: string, digits: string): boolean {
  if (raw.trim().startsWith("+") || digits.length > LOCAL_DIGITS) return true;
  if (digits[0] === "8") return true;
  return digits[0] === "7" && (digits.length === 1 || digits[1] === "7");
}

/** Formats a Kazakhstan phone as the user types: "87011234567" → "+7 701 123 45 67". */
export function maskPhoneInput(raw: string): string {
  const all = raw.replace(/\D/g, "");
  if (all === "") return "";
  const digits = (hasCountryCode(raw, all) ? all.slice(1) : all).slice(0, LOCAL_DIGITS);

  const parts: string[] = [];
  let index = 0;
  for (const size of GROUPS) {
    const part = digits.slice(index, index + size);
    if (!part) break;
    parts.push(part);
    index += size;
  }
  return ["+7", ...parts].join(" ");
}
