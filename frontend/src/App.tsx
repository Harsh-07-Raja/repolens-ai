import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { ApiError, api } from "./lib/api";
import { DashboardPage } from "./pages/DashboardPage";
import { LoginPage } from "./pages/LoginPage";
import type { AuthUser } from "./types";

export function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .getMe()
      .then(({ user: currentUser }) => {
        if (active) setUser(currentUser);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) {
          setUser(null);
        } else {
          setAuthError("Unable to reach RepoLens API. Make sure the backend is running on port 4000.");
        }
      })
      .finally(() => {
        if (active) setCheckingAuth(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-zinc-400">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-indigo-400" />
        <span className="text-sm">Checking session...</span>
      </div>
    );
  }

  if (!user) {
    return <LoginPage error={authError} />;
  }

  return <DashboardPage user={user} onLogout={() => setUser(null)} />;
}
