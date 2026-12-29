import { z } from "zod";
import * as discussionsRepository from "../repository/discussions.repository.js";
import * as learningRepository from "../repository/learning.repository.js";
import { courseOwner } from "../repository/course.repository.js";
import { asyncRoute } from "../utils/async-route.js";

export const listDiscussions = asyncRoute(async (req, res) => {
  const threads = await discussionsRepository.listCourseDiscussions(
    req.params.id,
  );
  res.json(threads);
});

export const createDiscussion = asyncRoute(async (req, res) => {
  const input = z
    .object({ title: z.string().min(2), content: z.string().min(1) })
    .parse(req.body);
  const thread = await discussionsRepository.createDiscussionWithFirstPost({
    courseId: req.params.id,
    userId: req.user!.id,
    title: input.title,
    content: input.content,
  });
  res.status(201).json(thread);
});

export const createDiscussionPost = asyncRoute(async (req, res) => {
  const input = z.object({ content: z.string().min(1) }).parse(req.body);
  const post = await discussionsRepository.createDiscussionPost({
    threadId: req.params.id,
    userId: req.user!.id,
    content: input.content,
  });
  res.status(201).json(post);
});

export const createAnnouncement = asyncRoute(async (req, res) => {
  const input = z
    .object({ content: z.string().trim().min(1) })
    .parse(req.body);
  const courseId = z.string().uuid().parse(req.params.id);
  if (
    !req.user!.roles.includes("admin") &&
    !(await courseOwner(courseId, req.user!.id))
  )
    return res.status(403).end();

  const announcement = await discussionsRepository.createAnnouncement({
    courseId,
    userId: req.user!.id,
    content: input.content,
  });
  res.status(201).json(announcement);
});

export const listCourseAnnouncements = asyncRoute(async (req, res) => {
  const courseId = z.string().uuid().parse(req.params.id);
  const isAdmin = req.user!.roles.includes("admin");
  const isInstructorOwner =
    req.user!.roles.includes("instructor") &&
    (await courseOwner(courseId, req.user!.id));
  const isEnrolledStudent =
    req.user!.roles.includes("student") &&
    (await learningRepository.isUserEnrolledInCourse(req.user!.id, courseId));
  if (!isAdmin && !isInstructorOwner && !isEnrolledStudent)
    return res.status(403).end();

  const announcements =
    await discussionsRepository.listCourseAnnouncements(courseId);
  res.json(announcements);
});
