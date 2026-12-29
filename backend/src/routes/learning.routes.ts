import { Router } from "express";
import * as controller from "../controllers/learning.controller.js";
import { auth, allow } from "../middleware/auth.js";

const router = Router();

router.get(
  "/courses/:id/assignments",
  auth,
  allow("instructor", "admin", "student"),
  controller.listCourseAssignments,
);

router.get(
  "/courses/:id/submissions",
  auth,
  allow("instructor", "admin"),
  controller.listCourseAssignmentSubmissions,
);

router.get(
  "/courses/:id/submissions/me",
  auth,
  allow("student"),
  controller.listMyCourseAssignmentSubmissions,
);

router.post(
  "/courses/:id/enroll",
  auth,
  allow("student"),
  controller.enrollCourse,
);

router.get(
  "/enrollments/me",
  auth,
  controller.listMyEnrollments,
);

router.post(
  "/lectures/:id/progress",
  auth,
  allow("student"),
  controller.updateLectureProgress,
);

router.post(
  "/assignments",
  auth,
  allow("instructor", "admin"),
  controller.createAssignment,
);

router.post(
  "/assignments/:id/submit",
  auth,
  allow("student"),
  controller.submitAssignment,
);

router.put(
  "/submissions/:id/grade",
  auth,
  allow("instructor", "admin"),
  controller.gradeSubmission,
);

router.post(
  "/quizzes",
  auth,
  allow("instructor", "admin"),
  controller.createQuiz,
);

router.put(
  "/lectures/:id/quiz",
  auth,
  allow("instructor", "admin"),
  controller.upsertLectureQuiz,
);

router.delete(
  "/lectures/:id/quiz",
  auth,
  allow("instructor", "admin"),
  controller.deleteLectureQuiz,
);

router.get(
  "/lectures/:id/quiz",
  auth,
  allow("student"),
  controller.getLectureQuiz,
);

router.post(
  "/quizzes/:id/attempt",
  auth,
  allow("student"),
  controller.startQuizAttempt,
);

router.post(
  "/attempts/:id/submit",
  auth,
  allow("student"),
  controller.submitQuizAttempt,
);

router.get(
  "/recommendations/me",
  auth,
  controller.getRecommendations,
);

router.get(
  "/users/me/badges",
  auth,
  controller.getBadges,
);

router.get(
  "/users/me/streak",
  auth,
  controller.getStreak,
);

router.post(
  "/lectures/:id/notes",
  auth,
  allow("student"),
  controller.createLectureNote,
);

router.get(
  "/lectures/:id/notes",
  auth,
  allow("student"),
  controller.listLectureNotes,
);

router.put(
  "/lectures/:id/notes/:noteId",
  auth,
  allow("student"),
  controller.updateLectureNote,
);

router.delete(
  "/lectures/:id/notes/:noteId",
  auth,
  allow("student"),
  controller.deleteLectureNote,
);

export default router;
