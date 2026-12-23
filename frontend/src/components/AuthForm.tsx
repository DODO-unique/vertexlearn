import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { request } from "../lib/api";
import type { User } from "../lib/types";
import { useAuth } from "../hooks/useAuth";
import { paths } from "../router/paths";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { saveSession } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const registering = mode === "register";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const payload = registering
        ? {
            fullName: form.get("fullName"),
            email: form.get("email"),
            password: form.get("password"),
          }
        : { email: form.get("email"), password: form.get("password") };
      const session = (await request(
        `/auth/${registering ? "register" : "login"}`,
        { method: "POST", body: JSON.stringify(payload) },
      )) as { accessToken: string; user: User };
      saveSession(session);
      navigate(paths.myLearning);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <section>
      <h2>{registering ? "Create student account" : "Log in"}</h2>
      <form onSubmit={(event) => void submit(event)}>
        {registering && (
          <label>
            Name <input name="fullName" required minLength={2} />
          </label>
        )}
        <label>
          Email <input name="email" type="email" required />
        </label>
        <label>
          Password{" "}
          <input name="password" type="password" required minLength={8} />
        </label>
        <button>{registering ? "Register" : "Log in"}</button>
      </form>
      <Link to={registering ? paths.login : paths.register}>
        {registering ? "I already have an account" : "Create an account"}
      </Link>
      {registering && (
        <p className="auth-hint">
          Are you an instructor? You can register here and apply for instructor
          privileges after signing in.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
