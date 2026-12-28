import { useCallback, useEffect, useState } from "react";
import { request } from "../lib/api";
import type { Lecture } from "../lib/types";
import { useAuth } from "./useAuth";

export type LessonsState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; lessons: Lecture[] };

export function useModuleLessons(moduleId: string) {
  const { token } = useAuth();
  const [state, setState] = useState<LessonsState>({ status: "loading" });

  const load = useCallback(() => {
    setState({ status: "loading" });
    request(`/modules/${moduleId}/lectures`, {}, token)
      .then((lessons: Lecture[]) => setState({ status: "ready", lessons }))
      .catch((e: unknown) =>
        setState({ status: "error", message: (e as Error).message }),
      );
  }, [moduleId, token]);

  useEffect(load, [load]);

  return { state, reload: load };
}
