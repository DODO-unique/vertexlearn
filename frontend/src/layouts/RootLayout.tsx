import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router";
import { useAuth } from "../hooks/useAuth";
import PremiumLock from "../components/PremiumLock";
import NotificationBell from "../components/NotificationBell";
import { paths } from "../router/paths";

export default function RootLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [premiumOpen, setPremiumOpen] = useState(false);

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
          <button onClick={() => setPremiumOpen(true)}>
            Premium Study Tools 🔒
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
