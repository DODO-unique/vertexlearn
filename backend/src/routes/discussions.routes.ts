import { Router } from "express";
import * as controller from "../controllers/discussions.controller.js";
import { auth, allow } from "../middleware/auth.js";

const router = Router();

router.get(
  "/courses/:id/announcements",
  auth,
  allow("instructor", "admin", "student"),
  controller.listCourseAnnouncements,
);

router.get(
  "/courses/:id/discussions",
  auth,
  controller.listDiscussions,
);

router.post(
  "/courses/:id/discussions",
  auth,
  controller.createDiscussion,
);

router.post(
  "/discussions/:id/posts",
  auth,
  controller.createDiscussionPost,
);

router.post(
  "/courses/:id/announcements",
  auth,
  allow("instructor", "admin"),
  controller.createAnnouncement,
);

export default router;
