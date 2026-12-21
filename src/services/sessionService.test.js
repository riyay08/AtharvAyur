import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getStoredAccessToken: vi.fn(),
  request: vi.fn(),
}));

vi.mock("./storage.js", () => ({ getStoredAccessToken: mocks.getStoredAccessToken }));
vi.mock("./apiClient.js", () => ({ request: mocks.request }));

import { ensureSession, SIGNED_OUT_MESSAGE } from "./sessionService.js";

describe("ensureSession", () => {
  beforeEach(() => {
    mocks.getStoredAccessToken.mockReset();
    mocks.request.mockReset();
  });

  it("resolves without any network call when a token is stored", async () => {
    mocks.getStoredAccessToken.mockReturnValue("jwt");
    await expect(ensureSession()).resolves.toBeUndefined();
    expect(mocks.request).not.toHaveBeenCalled();
  });

  it("never mints an anonymous account: rejects with a 401 when signed out", async () => {
    mocks.getStoredAccessToken.mockReturnValue(null);
    await expect(ensureSession()).rejects.toMatchObject({
      status: 401,
      message: SIGNED_OUT_MESSAGE,
    });
    expect(mocks.request).not.toHaveBeenCalled();
  });
});
