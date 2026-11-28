import { BlockList, isIP } from "node:net";

/** Ranges a server-side fetch must never reach (loopback, private, link-local, metadata, etc.). */
const privateRanges = new BlockList();
const IPV4_RANGES: ReadonlyArray<readonly [string, number]> = [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["224.0.0.0", 3],
];
const IPV6_RANGES: ReadonlyArray<readonly [string, number]> = [
  ["::", 128],
  ["::1", 128],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
];
IPV4_RANGES.forEach(([network, prefix]) => privateRanges.addSubnet(network, prefix, "ipv4"));
IPV6_RANGES.forEach(([network, prefix]) => privateRanges.addSubnet(network, prefix, "ipv6"));

const MAPPED_IPV4_PREFIX = "::ffff:";
const BLOCKED_HOST_SUFFIXES = [".local", ".internal", ".localhost"];

export function isPrivateAddress(address: string): boolean {
  const lower = address.toLowerCase();
  if (lower.startsWith(MAPPED_IPV4_PREFIX) && isIP(lower.slice(MAPPED_IPV4_PREFIX.length)) === 4) {
    return isPrivateAddress(lower.slice(MAPPED_IPV4_PREFIX.length));
  }
  const family = isIP(lower);
  if (family === 4) return privateRanges.check(lower, "ipv4");
  if (family === 6) return privateRanges.check(lower, "ipv6");
  return true; // not an IP at all: refuse rather than guess
}

/**
 * Parses a user-supplied link and returns it only if it is plain http(s) without credentials
 * and does not point at an obviously internal host. DNS answers are checked separately at fetch time.
 */
export function parsePublicUrl(input: string): URL | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username || url.password) return null;

  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "localhost" || BLOCKED_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix))) {
    return null;
  }
  if (isIP(host) !== 0 && isPrivateAddress(host)) return null;
  return url;
}
