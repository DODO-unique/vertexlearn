import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router";
import { Moon, Sparkles, Sun } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import PremiumLock from "../components/PremiumLock";
import NotificationBell from "../components/NotificationBell";
import { paths } from "../router/paths";

export default function RootLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [premiumOpen, setPremiumOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">(
    () => (document.documentElement.dataset.theme as "light" | "dark" | undefined) ?? "light",
  );

  const toggleTheme = () => {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
    localStorage.setItem("vertexlearn.theme", nextTheme);
  };

  const handleLogout = () => {
    logout();
    navigate(paths.catalog);
  };

  return (
    <main>
      <header>
        <h1>VertexLearn</h1>
        <nav>
          <NavLink to={paths.catalog} end>
            Catalog
          </NavLink>
          {user && <NavLink to={paths.myLearning}>My learning</NavLink>}
          {user?.roles.includes("instructor") && (
            <NavLink to={paths.instructor.courses}>Teach</NavLink>
          )}
          {user?.roles.includes("admin") && (
            <NavLink to={paths.admin}>Admin</NavLink>
          )}
          {user && <NotificationBell />}
          <button
            type="button"
            className="theme-toggle"
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            aria-pressed={theme === "dark"}
            onClick={toggleTheme}
          >
            {theme === "light" ? (
              <Moon size={20} strokeWidth={2} aria-hidden="true" />
            ) : (
              <Sun size={20} strokeWidth={2} aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            className="premium-cta"
            onClick={() => setPremiumOpen(true)}
          >
            <Sparkles size={16} aria-hidden="true" />
            <span>Premium Study Tools</span>
          </button>
          {user ? (
            <button onClick={handleLogout}>Log out</button>
          ) : (
            <NavLink to={paths.login}>Log in</NavLink>
          )}
        </nav>
      </header>
      <Outlet />
      {premiumOpen && <PremiumLock onClose={() => setPremiumOpen(false)} />}
    </main>
  );
}
