import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "./prisma.js";

export async function listCourses(filters: {
  search: string;
  category?: string | undefined;
  difficulty?: string | undefined;
}) {
  const where: Prisma.coursesWhereInput = {
    status: "approved",
    ...(filters.category ? { category: filters.category } : {}),
    ...(filters.difficulty ? { difficulty: filters.difficulty } : {}),
    ...(filters.search
      ? {
          OR: [
            { title: { contains: filters.search, mode: "insensitive" } },
            { description: { contains: filters.search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  return prisma.courses.findMany({
    where,
    include: {
      users: { select: { full_name: true } },
      _count: { select: { enrollments: true } },
    },
    orderBy: { created_at: "desc" },
  });
}

export function findPublishedCourse(id: string) {
  return prisma.courses.findFirst({
    where: { id, status: "approved" },
    include: {
      users: { select: { full_name: true } },
      modules: {
        orderBy: { order_index: "asc" },
        include: { lectures: { orderBy: { order_index: "asc" } } },
      },
    },
  });
}

export function listInstructorCourses(instructorId: string) {
  return prisma.courses.findMany({
    where: { instructor_id: instructorId },
    orderBy: { created_at: "desc" },
  });
}

export function findCourseById(id: string) {
  return prisma.courses.findFirst({ where: { id } });
}

export function createCourse(input: {
  instructorId: string;
  title: string;
  description?: string | undefined;
  category?: string | undefined;
  difficulty?: string | undefined;
  thumbnailUrl?: string | undefined;
  price: number;
}) {
  return prisma.courses.create({
    data: {
      instructor_id: input.instructorId,
      title: input.title,
      description: input.description ?? null,
      category: input.category ?? null,
      difficulty: input.difficulty ?? null,
      thumbnail_url: input.thumbnailUrl ?? null,
      price: input.price,
      status: "pending",
    },
  });
}

export function updateCourse(
  id: string,
  data: Prisma.coursesUpdateInput,
) {
  return prisma.courses.update({ where: { id }, data });
}

export function createModule(input: {
  courseId: string;
  title: string;
  orderIndex: number;
}) {
  return prisma.modules.create({
    data: {
      course_id: input.courseId,
      title: input.title,
      order_index: input.orderIndex,
    },
  });
}

export function listModulesWithCounts(courseId: string) {
  return prisma.modules.findMany({
    where: { course_id: courseId },
    orderBy: { order_index: "asc" },
    include: { _count: { select: { lectures: true, quizzes: true } } },
  });
}

export function findModule(id: string) {
  return prisma.modules.findFirst({ where: { id } });
}

export function updateModule(id: string, data: Prisma.modulesUpdateInput) {
  return prisma.modules.update({ where: { id }, data });
}

export function setModuleOrder(courseId: string, order: string[]) {
  return prisma.$transaction(
    order.map((moduleId, index) =>
      prisma.modules.updateMany({
        where: { id: moduleId, course_id: courseId },
        data: { order_index: index },
      }),
    ),
  );
}

export function deleteModule(id: string) {
  return prisma.$transaction(async (transaction) => {
    const lectures = await transaction.lectures.findMany({
      where: { module_id: id },
      select: { id: true },
    });
    const lectureIds = lectures.map(({ id: lectureId }) => lectureId);
    const quizzes = await transaction.quizzes.findMany({
      where: {
        OR: [
          { module_id: id },
          { generated_from_lecture_id: { in: lectureIds } },
        ],
      },
      select: { id: true },
    });
    const quizIds = quizzes.map(({ id: quizId }) => quizId);

    await transaction.quiz_attempts.deleteMany({
      where: { quiz_id: { in: quizIds } },
    });
    await transaction.quizzes.deleteMany({ where: { id: { in: quizIds } } });
    await transaction.flashcards.deleteMany({ where: { module_id: id } });
    await transaction.bookmarks.deleteMany({
      where: { lecture_id: { in: lectureIds } },
    });
    await transaction.notes.deleteMany({
      where: { lecture_id: { in: lectureIds } },
    });
    await transaction.lecture_progress.deleteMany({
      where: { lecture_id: { in: lectureIds } },
    });

    return transaction.modules.delete({ where: { id } });
  });
}

export function createLecture(input: {
  moduleId: string;
  title: string;
  videoUrl?: string | undefined;
  transcript?: string | undefined;
  durationSeconds?: number | undefined;
  orderIndex: number;
  resourceUrls: string[];
}) {
  return prisma.lectures.create({
    data: {
      module_id: input.moduleId,
      title: input.title,
      video_url: input.videoUrl ?? null,
      transcript: input.transcript ?? null,
      duration_seconds: input.durationSeconds ?? null,
      order_index: input.orderIndex,
      resource_urls: input.resourceUrls,
    },
  });
}

export function listLecturesWithQuiz(moduleId: string) {
  return prisma.lectures.findMany({
    where: { module_id: moduleId },
    orderBy: { order_index: "asc" },
    include: {
      quizzes: {
        take: 1,
        include: {
          quiz_questions: {
            orderBy: { order_index: "asc" },
            include: { quiz_options: true },
          },
        },
      },
    },
  });
}

export function findLecture(id: string) {
  return prisma.lectures.findFirst({ where: { id } });
}

export function updateLecture(id: string, data: Prisma.lecturesUpdateInput) {
  return prisma.lectures.update({ where: { id }, data });
}

export function setLectureOrder(moduleId: string, order: string[]) {
  return prisma.$transaction(
    order.map((lectureId, index) =>
      prisma.lectures.updateMany({
        where: { id: lectureId, module_id: moduleId },
        data: { order_index: index },
      }),
    ),
  );
}

export function deleteLecture(id: string) {
  return prisma.$transaction(async (transaction) => {
    const quizzes = await transaction.quizzes.findMany({
      where: { generated_from_lecture_id: id },
      select: { id: true },
    });
    const quizIds = quizzes.map(({ id: quizId }) => quizId);

    await transaction.quiz_attempts.deleteMany({
      where: { quiz_id: { in: quizIds } },
    });
    await transaction.quizzes.deleteMany({ where: { id: { in: quizIds } } });
    await transaction.bookmarks.deleteMany({ where: { lecture_id: id } });
    await transaction.notes.deleteMany({ where: { lecture_id: id } });
    await transaction.lecture_progress.deleteMany({ where: { lecture_id: id } });

    return transaction.lectures.delete({ where: { id } });
  });
}
