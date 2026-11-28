import { describe, expect, test } from "vitest";
import { createRateLimiter } from "./rate-limit";

describe("createRateLimiter", () => {
  test("allows up to the limit within a window, then blocks", () => {
    const limiter = createRateLimiter(2, 1000);

    expect(limiter.take("ip", 0)).toBe(true);
    expect(limiter.take("ip", 10)).toBe(true);
    expect(limiter.take("ip", 20)).toBe(false);
  });

  test("resets after the window passes", () => {
    const limiter = createRateLimiter(1, 1000);
    limiter.take("ip", 0);

    expect(limiter.take("ip", 999)).toBe(false);
    expect(limiter.take("ip", 1000)).toBe(true);
  });

  test("tracks keys independently", () => {
    const limiter = createRateLimiter(1, 1000);
    limiter.take("a", 0);

    expect(limiter.take("b", 0)).toBe(true);
  });
});
