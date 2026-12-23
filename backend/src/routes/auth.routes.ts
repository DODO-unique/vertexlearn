import { Router } from "express";
import * as controller from "../controllers/auth.controller.js";
import { auth } from "../middleware/auth.js";

const router = Router();

router.post("/auth/register", controller.register);

router.post("/auth/login", controller.login);

router.post("/auth/refresh", controller.refresh);

router.post("/auth/logout", controller.logout);

router.get(
  "/auth/me",
  auth,
  controller.me,
);

export default router;
