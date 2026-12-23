import { Router } from "express";
import * as controller from "../controllers/notifications.controller.js";
import { auth, allow } from "../middleware/auth.js";

const router = Router();

router.get(
  "/notifications/me",
  auth,
  controller.getNotifications,
);

router.put(
  "/notifications/:id/read",
  auth,
  controller.markNotificationRead,
);

export default router;
