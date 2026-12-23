import { useEffect } from "react";
import { useAuthStore } from "./store/auth";
import { AuthScreen } from "./screens/Auth";

function SessionScreen() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  if (!user) return null;

  return (
    <main className="page">
      <section className="session-panel glass" aria-label="Signed in">
        <p className="brand-mark" style={{ fontSize: 18, marginBottom: 16 }}>
          <span className="brand-dot" aria-hidden="true" />
          <span>KONGOSA</span>
        </p>
        <h1>You’re signed in</h1>
        <p>Phase 1 foundation is ready. Chat screens come next in Phase 2.</p>
        <div className="session-card">
          <div className="session-row">
            <span className="session-label">Display name</span>
            <span className="session-value">{user.displayName}</span>
          </div>
          <div className="session-row">
            <span className="session-label">Username</span>
            <span className="session-value">@{user.username}</span>
          </div>
        </div>
        <button className="secondary-btn" type="button" onClick={logout}>
          Log out
        </button>
      </section>
    </main>
  );
}

export function App() {
  const hydrate = useAuthStore((s) => s.hydrate);
  const user = useAuthStore((s) => s.user);
  const status = useAuthStore((s) => s.status);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  return (
    <div className="app-shell">
      <div className="backdrop" aria-hidden="true">
        <div className="orb orb-teal" />
        <div className="orb orb-sapphire" />
        <div className="orb orb-violet" />
        <div className="orb orb-amber" />
      </div>
      {status === "loading" && !user ? (
        <main className="page">
          <div className="session-panel glass" role="status" aria-live="polite">
            <p className="brand-mark" style={{ fontSize: 18, marginBottom: 16 }}>
              <span className="brand-dot" aria-hidden="true" />
              <span>KONGOSA</span>
            </p>
            <h1>Loading</h1>
            <p>Checking your session…</p>
          </div>
        </main>
      ) : user ? (
        <SessionScreen />
      ) : (
        <AuthScreen />
      )}
    </div>
  );
}
