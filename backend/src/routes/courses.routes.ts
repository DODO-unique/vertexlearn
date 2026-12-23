import { Router } from "express";
import * as controller from "../controllers/courses.controller.js";
import { auth, allow } from "../middleware/auth.js";

const router = Router();

router.get("/courses", controller.listCourses);

router.get(
  "/instructor/courses",
  auth,
  allow("instructor", "admin"),
  controller.listMyCourses,
);

router.get("/courses/:id", controller.getCourse);

router.post(
  "/courses",
  auth,
  allow("instructor", "admin"),
  controller.createCourse,
);

router.put(
  "/courses/:id",
  auth,
  allow("instructor", "admin"),
  controller.updateCourse,
);

router.post(
  "/courses/:id/modules",
  auth,
  allow("instructor", "admin"),
  controller.createModule,
);

router.post(
  "/modules/:id/lectures",
  auth,
  allow("instructor", "admin"),
  controller.createLecture,
);

export default router;
