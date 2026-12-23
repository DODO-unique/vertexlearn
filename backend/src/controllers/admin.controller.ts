import { z } from "zod";
import * as adminRepository from "../repository/admin.repository.js";
import { courseOwner } from "../repository/course.repository.js";
import { asyncRoute } from "../utils/async-route.js";
import { scalar } from "../utils/scalar.js";

export const getInstructorCourseAnalytics = asyncRoute(async (req, res) => {
  const courseId = req.params.id;
  if (
    !req.user!.roles.includes("admin") &&
    !(await courseOwner(courseId, req.user!.id))
  )
    return res.status(403).end();

  const analytics =
    await adminRepository.getInstructorCourseAnalytics(courseId);
  res.json(scalar(analytics));
});

export const getCertificates = asyncRoute(async (req, res) => {
  const certificates = await adminRepository.listUserCertificates(
    req.user!.id,
  );
  res.json(certificates);
});

export const approveCourse = asyncRoute(async (req, res) => {
  const input = z
    .object({
      decision: z.enum(["approved", "rejected"]),
      comment: z.string().optional(),
    })
    .parse(req.body);
  const course = await adminRepository.approveCourse({
    courseId: req.params.id,
    reviewerId: req.user!.id,
    decision: input.decision,
    comment: input.comment,
  });
  res.json(scalar(course));
});

export const listUsers = asyncRoute(async (req, res) => {
  const search = String(req.query.search ?? "");
  const users = await adminRepository.searchUsers(search);
  res.json(
    users.map(({ user_roles, ...user }) => ({
      ...user,
      roles: user_roles.map(({ roles }) => roles.name),
    })),
  );
});

export const updateUserRole = asyncRoute(async (req, res) => {
  const input = z
    .object({
      role: z.enum(["student", "instructor", "admin"]),
      action: z.enum(["assign", "revoke"]),
    })
    .parse(req.body);
  await adminRepository.changeUserRole({
    userId: req.params.id,
    roleName: input.role,
    action: input.action,
  });
  res.status(204).end();
});

export const updateUserSuspension = asyncRoute(async (req, res) => {
  const input = z.object({ isActive: z.boolean() }).parse(req.body);
  await adminRepository.setUserActive(req.params.id, input.isActive);
  res.status(204).end();
});

export const getPendingCourses = asyncRoute(async (_req, res) => {
  const courses = await adminRepository.listPendingCourses();
  res.json(
    courses.map(({ instructor_name, ...course }) => ({
      ...scalar(course),
      instructor_name,
    })),
  );
});

export const getPlatformAnalytics = asyncRoute(async (_req, res) => {
  const overview = await adminRepository.getPlatformOverview();
  res.json(scalar(overview));
});

export const getFlaggedPosts = asyncRoute(async (_req, res) => {
  const posts = await adminRepository.listFlaggedDiscussionPosts();
  res.json(posts);
});
