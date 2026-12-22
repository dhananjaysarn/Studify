import { describe, expect, it, vi } from "vitest";
import { ApiError, aiErrorMessage, withAiRetry } from "./api";

const noWait = () => Promise.resolve();

describe("withAiRetry", () => {
  it("returns the first answer without retrying", async () => {
    const run = vi.fn().mockResolvedValue("ok");
    expect(await withAiRetry(run, noWait)).toBe("ok");
    expect(run).toHaveBeenCalledTimes(1);
  });

  it.each([408, 502, 503, 504])("retries once after a quick HTTP %i and uses the second answer", async (status) => {
    const run = vi.fn().mockRejectedValueOnce(new ApiError("busy", status)).mockResolvedValue("second");
    expect(await withAiRetry(run, noWait)).toBe("second");
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("retries once when the network itself fails (server asleep)", async () => {
    const run = vi.fn().mockRejectedValueOnce(new TypeError("Failed to fetch")).mockResolvedValue("awake");
    expect(await withAiRetry(run, noWait)).toBe("awake");
  });

  it("gives up after one retry", async () => {
    const run = vi.fn().mockRejectedValue(new ApiError("down", 503));
    await expect(withAiRetry(run, noWait)).rejects.toThrow("down");
    expect(run).toHaveBeenCalledTimes(2);
  });

  it.each([400, 401, 413, 429])("never retries HTTP %i (retrying cannot help)", async (status) => {
    const run = vi.fn().mockRejectedValue(new ApiError("no", status));
    await expect(withAiRetry(run, noWait)).rejects.toThrow("no");
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("does not retry a 503 that already took a long time", async () => {
    vi.useFakeTimers();
    const run = vi.fn().mockImplementation(async () => { vi.setSystemTime(Date.now() + 40000); throw new ApiError("slow fail", 503); });
    await expect(withAiRetry(run, noWait)).rejects.toThrow("slow fail");
    expect(run).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});

describe("aiErrorMessage", () => {
  it("says what really happened", () => {
    expect(aiErrorMessage(new ApiError("x", 429))).toMatch(/too fast/);
    expect(aiErrorMessage(new ApiError("x", 408))).toMatch(/too long/);
    expect(aiErrorMessage(new ApiError("x", 401))).toMatch(/log in/i);
    expect(aiErrorMessage(new ApiError("Message is too long.", 400))).toBe("Message is too long.");
    expect(aiErrorMessage(new ApiError("x", 503))).toMatch(/busy/);
  });
});
