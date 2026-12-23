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
