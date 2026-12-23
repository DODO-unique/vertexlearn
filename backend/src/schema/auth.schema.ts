import { z } from "zod";

export const credentialsSchema = z.object({
  fullName: z.string().min(2).max(150),
  email: z.email(),
  password: z.string().min(8).max(100),
});

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});
