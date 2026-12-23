import { Router } from "express";
import * as controller from "../controllers/instructor-request.controller.js";
import { allow, auth } from "../middleware/auth.js";

const router = Router();

router.get(
  "/instructor-requests/me",
  auth,
  allow("student"),
  controller.getMyInstructorRequest,
);
router.post(
  "/instructor-requests",
  auth,
  allow("student"),
  controller.submitInstructorRequest,
);
router.get(
  "/admin/instructor-requests/pending",
  auth,
  allow("admin"),
  controller.listPendingInstructorRequests,
);
router.post(
  "/admin/instructor-requests/:id/review",
  auth,
  allow("admin"),
  controller.reviewInstructorRequest,
);

export default router;
