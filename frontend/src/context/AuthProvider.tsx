import { useState } from "react";
import type { ReactNode } from "react";
import { AuthContext } from "./AuthContext";
import type { Session } from "./AuthContext";
import type { User } from "../lib/types";

const TOKEN_KEY = "vertexlearn.accessToken";
const USER_KEY = "vertexlearn.user";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState(
    localStorage.getItem(TOKEN_KEY) ?? "",
  );
  const [user, setUser] = useState<User | null>(
    JSON.parse(localStorage.getItem(USER_KEY) ?? "null"),
  );

  const saveSession = (session: Session) => {
    localStorage.setItem(TOKEN_KEY, session.accessToken);
    localStorage.setItem(USER_KEY, JSON.stringify(session.user));
    setToken(session.accessToken);
    setUser(session.user);
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken("");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ token, user, saveSession, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
