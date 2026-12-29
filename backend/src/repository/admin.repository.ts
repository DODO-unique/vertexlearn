import type { Prisma } from "../../generated/prisma/client.js";
import * as notificationsRepository from "./notifications.repository.js";
import { prisma } from "./prisma.js";

export async function getInstructorCourseAnalytics(courseId: string) {
  const [enrollments, quizAttempts, lectureProgress] = await Promise.all([
    prisma.enrollments.aggregate({
      where: { course_id: courseId },
      _avg: { progress_percent: true },
    }),
    prisma.quiz_attempts.aggregate({
      where: {
        quizzes: {
          is: {
            modules: { is: { course_id: courseId } },
          },
        },
      },
      _avg: { score: true },
    }),
    prisma.lecture_progress.aggregate({
      where: { enrollments: { is: { course_id: courseId } } },
      _avg: { watched_seconds: true },
    }),
  ]);

  return {
    average_progress: enrollments._avg.progress_percent ?? 0,
    average_quiz_score: quizAttempts._avg.score ?? 0,
    average_time_on_task: String(lectureProgress._avg.watched_seconds ?? 0),
  };
}

export async function listUserCertificates(userId: string) {
  const certificates = await prisma.certificates.findMany({
    where: { user_id: userId, courses: { isNot: null } },
    include: { courses: { select: { title: true } } },
  });
  return certificates.map(({ courses, ...certificate }) => ({
    ...certificate,
    course_title: courses?.title ?? null,
  }));
}

export async function approveCourse(input: {
  courseId: string;
  reviewerId: string;
  decision: string;
  comment?: string | undefined;
}) {
  const { course, notifiedUserId } = await prisma.$transaction(
    async (transaction) => {
      const course = await transaction.courses.update({
        where: { id: input.courseId },
        data: { status: input.decision },
      });
      await transaction.course_approvals.create({
        data: {
          course_id: input.courseId,
          reviewed_by: input.reviewerId,
          decision: input.decision,
          comment: input.comment ?? null,
        },
      });

      const notifiedUserId =
        input.decision === "approved" ? course.instructor_id : null;
      if (notifiedUserId) {
        await notificationsRepository.createNotification(
          {
            userId: notifiedUserId,
            title: "Course approved",
            body: `Your course "${course.title}" has been approved and is now available in the catalog.`,
          },
          transaction,
        );
      }

      return { course, notifiedUserId };
    },
  );
  if (notifiedUserId)
    await notificationsRepository.updateUnreadNotificationCounters([
      notifiedUserId,
    ]);
  return course;
}

export function searchUsers(search: string) {
  return prisma.users.findMany({
    where: {
      OR: [
        { email: { contains: search, mode: "insensitive" } },
        { full_name: { contains: search, mode: "insensitive" } },
      ],
    },
    select: {
      id: true,
      full_name: true,
      email: true,
      is_active: true,
      created_at: true,
      user_roles: {
        select: { roles: { select: { name: true } } },
      },
    },
    orderBy: { created_at: "desc" },
  });
}

export async function changeUserRole(input: {
  userId: string;
  roleName: string;
  action: "assign" | "revoke";
}, client: Pick<Prisma.TransactionClient, "roles" | "user_roles"> = prisma) {
  const role = await client.roles.findUniqueOrThrow({
    where: { name: input.roleName },
    select: { id: true },
  });
  const where = { user_id_role_id: { user_id: input.userId, role_id: role.id } };

  if (input.action === "assign") {
    await client.user_roles.upsert({
      where,
      update: {},
      create: { user_id: input.userId, role_id: role.id },
    });
    return;
  }

  await client.user_roles.deleteMany({
    where: { user_id: input.userId, role_id: role.id },
  });
}

export function setUserActive(userId: string, isActive: boolean) {
  return prisma.users.update({
    where: { id: userId },
    data: { is_active: isActive },
  });
}

export async function listPendingCourses() {
  const courses = await prisma.courses.findMany({
    where: { status: "pending", users: { isNot: null } },
    include: { users: { select: { full_name: true } } },
    orderBy: { created_at: "asc" },
  });
  return courses.map(({ users, ...course }) => ({
    ...course,
    instructor_name: users?.full_name ?? null,
  }));
}

export async function getPlatformOverview() {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [dau, enrollmentCount, enrollmentProgress, paidPayments] =
    await Promise.all([
      prisma.users.count({ where: { created_at: { gte: startOfToday } } }),
      prisma.enrollments.count(),
      prisma.enrollments.aggregate({ _avg: { progress_percent: true } }),
      prisma.payments.aggregate({
        where: { status: "paid" },
        _sum: { amount: true },
      }),
    ]);

  return {
    dau,
    enrollments: enrollmentCount,
    completion_rate: enrollmentProgress._avg.progress_percent ?? 0,
    revenue: paidPayments._sum.amount ?? 0,
  };
}

export async function listFlaggedDiscussionPosts() {
  const posts = await prisma.discussion_posts.findMany({
    where: {
      is_flagged: true,
      users: { isNot: null },
      discussion_threads: { isNot: null },
    },
    include: {
      users: { select: { full_name: true } },
      discussion_threads: { select: { title: true } },
    },
  });
  return posts.map(({ users, discussion_threads, ...post }) => ({
    ...post,
    full_name: users?.full_name ?? null,
    thread_title: discussion_threads?.title ?? null,
  }));
}
