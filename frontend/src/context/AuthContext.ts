import { createContext } from "react";
import type { User } from "../lib/types";

export type Session = { accessToken: string; user: User };

export type AuthContextValue = {
  token: string;
  user: User | null;
  saveSession: (session: Session) => void;
  logout: () => void;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
