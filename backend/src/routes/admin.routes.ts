import { Router } from "express";
import * as controller from "../controllers/admin.controller.js";
import { auth, allow } from "../middleware/auth.js";

const router = Router();

router.get(
  "/instructor/courses/:id/analytics",
  auth,
  allow("instructor", "admin"),
  controller.getInstructorCourseAnalytics,
);

router.get(
  "/certificates/me",
  auth,
  controller.getCertificates,
);

router.post(
  "/courses/:id/approve",
  auth,
  allow("admin"),
  controller.approveCourse,
);

router.get(
  "/admin/users",
  auth,
  allow("admin"),
  controller.listUsers,
);

router.put(
  "/admin/users/:id/role",
  auth,
  allow("admin"),
  controller.updateUserRole,
);

router.put(
  "/admin/users/:id/suspend",
  auth,
  allow("admin"),
  controller.updateUserSuspension,
);

router.get(
  "/admin/courses/pending",
  auth,
  allow("admin"),
  controller.getPendingCourses,
);

router.get(
  "/admin/analytics/overview",
  auth,
  allow("admin"),
  controller.getPlatformAnalytics,
);

router.get(
  "/admin/moderation/flagged-posts",
  auth,
  allow("admin"),
  controller.getFlaggedPosts,
);

export default router;
