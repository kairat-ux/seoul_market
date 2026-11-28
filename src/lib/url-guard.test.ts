import { describe, expect, test } from "vitest";
import { isPrivateAddress, parsePublicUrl } from "./url-guard";

describe("parsePublicUrl", () => {
  test("accepts public https and http links", () => {
    expect(parsePublicUrl("https://www.musinsa.com/products/123")?.hostname).toBe("www.musinsa.com");
    expect(parsePublicUrl("http://example.co.kr/a")).not.toBeNull();
  });

  test.each([
    "ftp://example.com/file",
    "javascript:alert(1)",
    "file:///etc/passwd",
    "https://user:pass@example.com/",
    "http://localhost:3000/",
    "http://127.0.0.1/",
    "http://10.0.0.5/admin",
    "http://[::1]/",
    "http://169.254.169.254/latest/meta-data",
    "http://internal.local/",
    "not a url",
  ])("rejects %s", (input) => {
    expect(parsePublicUrl(input)).toBeNull();
  });
});

describe("isPrivateAddress", () => {
  test.each([
    "127.0.0.1",
    "10.1.2.3",
    "172.16.0.1",
    "172.31.255.255",
    "192.168.1.1",
    "169.254.169.254",
    "0.0.0.0",
    "100.64.0.1",
    "::1",
    "::",
    "fc00::1",
    "fe80::1",
    "::ffff:127.0.0.1",
  ])("treats %s as private", (address) => {
    expect(isPrivateAddress(address)).toBe(true);
  });

  test.each(["8.8.8.8", "172.32.0.1", "211.115.106.1", "2606:4700::1111"])(
    "treats %s as public",
    (address) => {
      expect(isPrivateAddress(address)).toBe(false);
    },
  );
});
