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

router.get(
  "/instructor/courses/:id",
  auth,
  allow("instructor", "admin"),
  controller.getMyCourse,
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

router.get(
  "/instructor/courses/:id/modules",
  auth,
  allow("instructor", "admin"),
  controller.listModules,
);

router.put(
  "/instructor/courses/:id/modules/order",
  auth,
  allow("instructor", "admin"),
  controller.reorderModules,
);

router.put(
  "/modules/:id",
  auth,
  allow("instructor", "admin"),
  controller.updateModule,
);

router.delete(
  "/modules/:id",
  auth,
  allow("instructor", "admin"),
  controller.deleteModule,
);

router.get(
  "/modules/:id/lectures",
  auth,
  allow("instructor", "admin"),
  controller.listLectures,
);

router.put(
  "/modules/:id/lectures/order",
  auth,
  allow("instructor", "admin"),
  controller.reorderLectures,
);

router.post(
  "/modules/:id/lectures",
  auth,
  allow("instructor", "admin"),
  controller.createLecture,
);

router.put(
  "/lectures/:id",
  auth,
  allow("instructor", "admin"),
  controller.updateLecture,
);

router.delete(
  "/lectures/:id",
  auth,
  allow("instructor", "admin"),
  controller.deleteLecture,
);

export default router;
