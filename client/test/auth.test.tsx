import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthScreen } from "../src/screens/Auth";
import { useAuthStore } from "../src/store/auth";

describe("AuthScreen", () => {
  beforeEach(() => {
    useAuthStore.setState({
      token: null,
      user: null,
      status: "idle",
      error: null,
      hydrate: async () => {},
      login: vi.fn(async () => {}),
      register: vi.fn(async () => {}),
      logout: () => {},
      clearError: () => useAuthStore.setState({ error: null }),
    });
  });

  it("renders sign in form and validates password length", async () => {
    const user = userEvent.setup();
    render(<AuthScreen />);

    expect(screen.getByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    await user.type(screen.getByLabelText("Username"), "alice_1");
    await user.type(screen.getByLabelText("Password"), "short");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(screen.getByRole("status")).toHaveTextContent("Password must be at least 8 characters.");
  });

  it("switches to create account mode", async () => {
    const user = userEvent.setup();
    render(<AuthScreen />);

    await user.click(screen.getByRole("tab", { name: "Create account" }));
    expect(screen.getByRole("heading", { name: "Create your account" })).toBeInTheDocument();
    expect(screen.getByLabelText("Display name")).toBeInTheDocument();
  });
});
