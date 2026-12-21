import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key) => key }),
}));
vi.mock("./GoogleSignInSection.jsx", () => ({ GoogleSignInSection: () => null }));

import { LoginView } from "./LoginView.jsx";
import { SignUpView } from "./SignUpView.jsx";

const noop = () => {};
const loginVm = {
  tab: "email",
  switchTab: noop,
  email: "",
  setEmail: noop,
  password: "",
  setPassword: noop,
  submitEmail: noop,
  canSubmitEmail: false,
  submitting: false,
  error: "",
  info: "",
  phone: "",
  setPhone: noop,
  otp: "",
  setOtp: noop,
  otpRequested: false,
  submitPhoneRequest: noop,
  submitPhoneVerify: noop,
  canSubmitPhoneRequest: false,
  canSubmitPhoneVerify: false,
  submitPasskey: noop,
};
const signupVm = { ...loginVm, displayName: "", setDisplayName: noop };

afterEach(() => vi.unstubAllEnvs());

describe("phone sign-in is hidden unless explicitly enabled", () => {
  it("login shows email + passkey tabs but no phone tab by default", () => {
    render(<LoginView vm={loginVm} passkeySupported onGoogleToken={noop} />);
    expect(screen.getByRole("tab", { name: "auth.tabs.email" })).toBeTruthy();
    expect(screen.getByRole("tab", { name: "auth.tabs.passkey" })).toBeTruthy();
    expect(screen.queryByRole("tab", { name: "auth.tabs.phone" })).toBeNull();
    expect(screen.queryByText("auth.sendOtp")).toBeNull();
  });

  it("login never renders the phone form even if state says tab=phone", () => {
    render(<LoginView vm={{ ...loginVm, tab: "phone" }} passkeySupported onGoogleToken={noop} />);
    expect(screen.queryByText("auth.sendOtp")).toBeNull();
    expect(screen.queryByLabelText("common.phoneNumber")).toBeNull();
  });

  it("signup is email-only with no tab switcher", () => {
    render(<SignUpView vm={signupVm} onGoogleToken={noop} />);
    expect(screen.queryByRole("tablist")).toBeNull();
    expect(screen.queryByRole("tab", { name: "auth.tabs.phone" })).toBeNull();
    expect(screen.getByText("auth.createAccount")).toBeTruthy();
  });

  it("shows the phone tab once VITE_ENABLE_PHONE_LOGIN=true", () => {
    vi.stubEnv("VITE_ENABLE_PHONE_LOGIN", "true");
    render(<LoginView vm={loginVm} passkeySupported onGoogleToken={noop} />);
    expect(screen.getByRole("tab", { name: "auth.tabs.phone" })).toBeTruthy();
  });
});
