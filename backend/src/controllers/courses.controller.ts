import { z } from "zod";
import {
  courseOwner,
  lectureOwner,
  moduleOwner,
} from "../repository/course.repository.js";
import * as coursesRepository from "../repository/courses.repository.js";
import { asyncRoute } from "../utils/async-route.js";
import { scalar } from "../utils/scalar.js";

export const listCourses = asyncRoute(async (req, res) => {
  const {
    search = "",
    category,
    difficulty,
    minRating: _minRating,
  } = req.query as Record<string, string>;
  const courses = await coursesRepository.listCourses({
    search,
    category,
    difficulty,
  });
  res.json(
    courses.map(({ users, _count, ...course }) => ({
      ...scalar(course),
      instructor_name: users?.full_name ?? null,
      enrollment_count: _count.enrollments,
    })),
  );
});

export const listMyCourses = asyncRoute(async (req, res) => {
  const courses = await coursesRepository.listInstructorCourses(req.user!.id);
  res.json(courses.map((course) => scalar(course)));
});

export const getMyCourse = asyncRoute(async (req, res) => {
  const courseId = String(req.params.id);
  if (
    !req.user!.roles.includes("admin") &&
    !(await courseOwner(courseId, req.user!.id))
  )
    return res.status(403).json({
      error: { code: "FORBIDDEN", message: "You do not own this course" },
    });
  const course = await coursesRepository.findCourseById(courseId);
  if (!course)
    return res
      .status(404)
      .json({ error: { code: "NOT_FOUND", message: "Course not found" } });
  res.json(scalar(course));
});

export const getCourse = asyncRoute(async (req, res) => {
  const course = await coursesRepository.findPublishedCourse(req.params.id);
  if (!course)
    return res
      .status(404)
      .json({ error: { code: "NOT_FOUND", message: "Course not found" } });
  const { users, modules, ...courseFields } = course;
  res.json({
    ...scalar({ ...courseFields, instructor_name: users?.full_name ?? null }),
    modules,
  });
});

export const createCourse = asyncRoute(async (req, res) => {
  const input = z
    .object({
      title: z.string().min(3),
      description: z.string().optional(),
      category: z.string().optional(),
      difficulty: z.enum(["beginner", "intermediate", "advanced"]).optional(),
      thumbnailUrl: z.string().url().optional(),
      price: z.number().nonnegative().optional(),
    })
    .parse(req.body);
  const course = await coursesRepository.createCourse({
    instructorId: req.user!.id,
    ...input,
    price: input.price ?? 0,
  });
  res.status(201).json(scalar(course));
});

export const updateCourse = asyncRoute(async (req, res) => {
  const courseId = String(req.params.id);
  if (
    !req.user!.roles.includes("admin") &&
    !(await courseOwner(courseId, req.user!.id))
  )
    return res
      .status(403)
      .json({
        error: { code: "FORBIDDEN", message: "You do not own this course" },
      });
  const input = z
    .object({
      title: z.string().min(3).optional(),
      description: z.string().optional(),
      category: z.string().optional(),
      difficulty: z.string().optional(),
      thumbnailUrl: z.string().url().optional(),
      price: z.number().nonnegative().optional(),
    })
    .parse(req.body);
  if (!Object.keys(input).length)
    return res
      .status(400)
      .json({
        error: { code: "VALIDATION_ERROR", message: "No changes provided" },
      });
  const course = await coursesRepository.updateCourse(courseId, {
    ...(input.title !== undefined && { title: input.title }),
    ...(input.description !== undefined && { description: input.description }),
    ...(input.category !== undefined && { category: input.category }),
    ...(input.difficulty !== undefined && { difficulty: input.difficulty }),
    ...(input.thumbnailUrl !== undefined && {
      thumbnail_url: input.thumbnailUrl,
    }),
    ...(input.price !== undefined && { price: input.price }),
  });
  res.json(scalar(course));
});

export const createModule = asyncRoute(async (req, res) => {
  const courseId = String(req.params.id);
  if (
    !req.user!.roles.includes("admin") &&
    !(await courseOwner(courseId, req.user!.id))
  )
    return res.status(403).json({
      error: { code: "FORBIDDEN", message: "You do not own this course" },
    });
  const input = z
    .object({
      title: z.string().min(2),
      orderIndex: z.number().int().nonnegative(),
    })
    .parse(req.body);
  const module = await coursesRepository.createModule({
    courseId,
    title: input.title,
    orderIndex: input.orderIndex,
  });
  res.status(201).json(module);
});

export const createLecture = asyncRoute(async (req, res) => {
  const moduleId = String(req.params.id);
  if (
    !req.user!.roles.includes("admin") &&
    !(await moduleOwner(moduleId, req.user!.id))
  )
    return res.status(403).json({
      error: { code: "FORBIDDEN", message: "You do not own this module" },
    });
  const input = z
    .object({
      title: z.string().min(2),
      videoUrl: z.string().url().optional(),
      transcript: z.string().optional(),
      durationSeconds: z.number().int().positive().optional(),
      orderIndex: z.number().int(),
      resourceUrls: z.array(z.string().url()).default([]),
    })
    .parse(req.body);
  const lecture = await coursesRepository.createLecture({
    moduleId,
    ...input,
  });
  res.status(201).json(lecture);
});

export const listModules = asyncRoute(async (req, res) => {
  const courseId = String(req.params.id);
  if (
    !req.user!.roles.includes("admin") &&
    !(await courseOwner(courseId, req.user!.id))
  )
    return res.status(403).json({
      error: { code: "FORBIDDEN", message: "You do not own this course" },
    });
  const modules = await coursesRepository.listModulesWithCounts(courseId);
  res.json(
    modules.map(({ _count, ...module }) => ({
      ...scalar(module),
      lesson_count: _count.lectures,
      quiz_count: _count.quizzes,
    })),
  );
});

export const updateModule = asyncRoute(async (req, res) => {
  const moduleId = String(req.params.id);
  if (
    !req.user!.roles.includes("admin") &&
    !(await moduleOwner(moduleId, req.user!.id))
  )
    return res.status(403).json({
      error: { code: "FORBIDDEN", message: "You do not own this module" },
    });
  const input = z.object({ title: z.string().min(2) }).parse(req.body);
  const module = await coursesRepository.updateModule(moduleId, {
    title: input.title,
  });
  res.json(scalar(module));
});

export const deleteModule = asyncRoute(async (req, res) => {
  const moduleId = String(req.params.id);
  if (
    !req.user!.roles.includes("admin") &&
    !(await moduleOwner(moduleId, req.user!.id))
  )
    return res.status(403).json({
      error: { code: "FORBIDDEN", message: "You do not own this module" },
    });
  const module = await coursesRepository.findModule(moduleId);
  if (!module)
    return res
      .status(404)
      .json({ error: { code: "NOT_FOUND", message: "Module not found" } });
  await coursesRepository.deleteModule(moduleId);
  res.status(204).end();
});

export const reorderModules = asyncRoute(async (req, res) => {
  const courseId = String(req.params.id);
  if (
    !req.user!.roles.includes("admin") &&
    !(await courseOwner(courseId, req.user!.id))
  )
    return res.status(403).json({
      error: { code: "FORBIDDEN", message: "You do not own this course" },
    });
  const input = z
    .object({ order: z.array(z.string().uuid()) })
    .parse(req.body);
  await coursesRepository.setModuleOrder(courseId, input.order);
  res.status(204).end();
});

export const listLectures = asyncRoute(async (req, res) => {
  const moduleId = String(req.params.id);
  if (
    !req.user!.roles.includes("admin") &&
    !(await moduleOwner(moduleId, req.user!.id))
  )
    return res.status(403).json({
      error: { code: "FORBIDDEN", message: "You do not own this module" },
    });
  const lectures = await coursesRepository.listLecturesWithQuiz(moduleId);
  res.json(
    lectures.map(({ quizzes, ...lecture }) => {
      const quiz = quizzes[0];
      return {
        ...scalar(lecture),
        quiz: quiz
          ? {
              id: quiz.id,
              title: quiz.title,
              questions: quiz.quiz_questions,
            }
          : null,
      };
    }),
  );
});

export const updateLecture = asyncRoute(async (req, res) => {
  const lectureId = String(req.params.id);
  if (
    !req.user!.roles.includes("admin") &&
    !(await lectureOwner(lectureId, req.user!.id))
  )
    return res.status(403).json({
      error: { code: "FORBIDDEN", message: "You do not own this lesson" },
    });
  const input = z
    .object({
      title: z.string().min(2).optional(),
      videoUrl: z.string().url().nullable().optional(),
      resourceUrls: z.array(z.string().url()).optional(),
    })
    .parse(req.body);
  const lecture = await coursesRepository.updateLecture(lectureId, {
    ...(input.title !== undefined && { title: input.title }),
    ...(input.videoUrl !== undefined && { video_url: input.videoUrl }),
    ...(input.resourceUrls !== undefined && {
      resource_urls: input.resourceUrls,
    }),
  });
  res.json(scalar(lecture));
});

export const deleteLecture = asyncRoute(async (req, res) => {
  const lectureId = String(req.params.id);
  if (
    !req.user!.roles.includes("admin") &&
    !(await lectureOwner(lectureId, req.user!.id))
  )
    return res.status(403).json({
      error: { code: "FORBIDDEN", message: "You do not own this lesson" },
    });
  const lecture = await coursesRepository.findLecture(lectureId);
  if (!lecture)
    return res
      .status(404)
      .json({ error: { code: "NOT_FOUND", message: "Lesson not found" } });
  await coursesRepository.deleteLecture(lectureId);
  res.status(204).end();
});

export const reorderLectures = asyncRoute(async (req, res) => {
  const moduleId = String(req.params.id);
  if (
    !req.user!.roles.includes("admin") &&
    !(await moduleOwner(moduleId, req.user!.id))
  )
    return res.status(403).json({
      error: { code: "FORBIDDEN", message: "You do not own this module" },
    });
  const input = z
    .object({ order: z.array(z.string().uuid()) })
    .parse(req.body);
  await coursesRepository.setLectureOrder(moduleId, input.order);
  res.status(204).end();
});
