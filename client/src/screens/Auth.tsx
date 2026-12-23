import { useEffect, useState } from "react";
import { useAuthStore } from "../store/auth";

type Mode = "login" | "register";

export function AuthScreen() {
  const { status, error, login, register, clearError } = useAuthStore();
  const [mode, setMode] = useState<Mode>("login");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const busy = status === "loading";

  useEffect(() => {
    setLocalError(null);
    clearError();
  }, [mode, clearError]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLocalError(null);
    clearError();

    const cleanUsername = username.trim().toLowerCase();
    if (!cleanUsername) return setLocalError("Username is required.");
    if (password.length < 8) return setLocalError("Password must be at least 8 characters.");
    if (mode === "register" && !displayName.trim()) return setLocalError("Display name is required.");

    try {
      if (mode === "login") {
        await login(cleanUsername, password);
      } else {
        await register(cleanUsername, displayName.trim(), password);
      }
    } catch {
      // Store holds the user-facing error.
    }
  }

  const message = localError || error;

  return (
    <main className="page">
      <div className="auth-layout">
        <section className="brand-panel glass" aria-label="About KONGOSA">
          <div>
            <div className="brand-mark">
              <span className="brand-dot" aria-hidden="true" />
              <span>KONGOSA</span>
            </div>
            <h2 className="brand-title">Chat that feels close.</h2>
            <p className="brand-copy">
              Private messages, groups, and calls in one installable app for phones and computers.
            </p>
          </div>
          <div className="brand-points" aria-label="Highlights">
            <div className="brand-point">Real-time messages</div>
            <div className="brand-point">Built for mobile and desktop</div>
            <div className="brand-point">Plain-text, secure by default</div>
          </div>
        </section>

        <section className="auth-card glass" aria-label="Account access">
          <div className="auth-header">
            <p className="brand-mark" style={{ fontSize: 18, marginBottom: 16 }}>
              <span className="brand-dot" aria-hidden="true" />
              <span>KONGOSA</span>
            </p>
            <h1>{mode === "login" ? "Welcome back" : "Create your account"}</h1>
            <p>
              {mode === "login"
                ? "Sign in to continue to your chats."
                : "Pick a username and start chatting."}
            </p>
          </div>

          <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
            <button
              role="tab"
              aria-selected={mode === "login"}
              className={`auth-tab ${mode === "login" ? "active" : ""}`}
              onClick={() => setMode("login")}
              type="button"
            >
              Sign in
            </button>
            <button
              role="tab"
              aria-selected={mode === "register"}
              className={`auth-tab ${mode === "register" ? "active" : ""}`}
              onClick={() => setMode("register")}
              type="button"
            >
              Create account
            </button>
          </div>

          <form className="auth-form" onSubmit={onSubmit} noValidate>
            <div className="field">
              <label htmlFor="username">Username</label>
              <input
                id="username"
                name="username"
                autoComplete="username"
                inputMode="text"
                autoCapitalize="none"
                spellCheck={false}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. ama_k"
                maxLength={24}
                required
              />
              <span className="field-hint">3-24 characters: lowercase letters, numbers, underscore.</span>
            </div>

            {mode === "register" && (
              <div className="field">
                <label htmlFor="displayName">Display name</label>
                <input
                  id="displayName"
                  name="displayName"
                  autoComplete="nickname"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="How others see you"
                  maxLength={40}
                  required
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                minLength={8}
                required
              />
            </div>

            <button className="primary-btn" type="submit" disabled={busy}>
              {busy ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"}
            </button>
          </form>

          <div className={`status-message ${message ? "error" : ""}`} role="status" aria-live="polite">
            {message || " "}
          </div>
        </section>
      </div>
    </main>
  );
}
