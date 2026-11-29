const MAX_INITIALS = 2;
const PHONE_DIGITS = 2;

/** Avatar letters: "Айгерим Нурланова" → "АН"; with no name, the last two digits of the phone. */
export function initials(name: string, phone: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return phone.slice(-PHONE_DIGITS);
  return words
    .slice(0, MAX_INITIALS)
    .map((word) => word[0].toUpperCase())
    .join("");
}
