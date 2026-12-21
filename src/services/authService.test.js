import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  request: vi.fn(),
  getStoredAuthUser: vi.fn(),
  getStoredUserId: vi.fn(),
}));

vi.mock("./apiClient.js", () => ({ request: mocks.request }));
vi.mock("./storage.js", () => ({
  clearStoredAuthUser: vi.fn(),
  clearStoredAccessToken: vi.fn(),
  clearStoredUserId: vi.fn(),
  getStoredAuthUser: mocks.getStoredAuthUser,
  getStoredUserId: mocks.getStoredUserId,
  setStoredAccessToken: vi.fn(),
  setStoredAuthUser: vi.fn(),
  setStoredUserId: vi.fn(),
}));

import { logInWithEmail, signInWithGoogle, signUpWithEmail } from "./authService.js";

describe("authService anonymous-account claims", () => {
  beforeEach(() => {
    mocks.request.mockReset().mockResolvedValue({ user_id: "u-1" });
    mocks.getStoredAuthUser.mockReset().mockReturnValue(null);
    mocks.getStoredUserId.mockReset().mockReturnValue(null);
  });

  it("does not send a bearer token or anonymous id for a plain signup", async () => {
    await signUpWithEmail({ email: "a@example.com", password: "hunter22!" });
    const [, opts] = mocks.request.mock.calls[0];
    expect(opts.json).not.toHaveProperty("anonymous_user_id");
    expect(opts.auth).toBe(false);
  });

  it("sends the token alongside anonymous_user_id so the server can verify ownership", async () => {
    mocks.getStoredUserId.mockReturnValue("anon-1");
    await signUpWithEmail({ email: "a@example.com", password: "hunter22!" });
    const [, opts] = mocks.request.mock.calls[0];
    expect(opts.json.anonymous_user_id).toBe("anon-1");
    expect(opts.auth).toBe(true);
  });

  it("does the same for Google sign-in", async () => {
    mocks.getStoredUserId.mockReturnValue("anon-1");
    await signInWithGoogle({ idToken: "tok" });
    const [path, opts] = mocks.request.mock.calls[0];
    expect(path).toBe("/auth/google");
    expect(opts.auth).toBe(true);
  });

  it("email login never attaches an anonymous id or token", async () => {
    mocks.getStoredUserId.mockReturnValue("anon-1");
    await logInWithEmail({ email: "a@example.com", password: "pw" });
    const [, opts] = mocks.request.mock.calls[0];
    expect(opts.json).toEqual({ email: "a@example.com", password: "pw" });
    expect(opts.auth).toBe(false);
  });
});
