export type Role = "student" | "instructor" | "admin";

export type AuthRequest = import("express").Request<{
  id: string;
  noteId?: string;
}> & {
  user?: { id: string; roles: Role[] };
};
