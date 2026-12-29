import type { Prisma } from "../../generated/prisma/client.js";
import * as notificationsRepository from "./notifications.repository.js";
import { prisma } from "./prisma.js";

export async function getInstructorCourseAnalytics(courseId: string) {
  const [enrollments, quizAttempts, lectureProgress, modules, enrollmentCount] =
    await Promise.all([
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
      prisma.modules.findMany({
        where: { course_id: courseId },
        orderBy: { order_index: "asc" },
        select: {
          id: true,
          title: true,
          order_index: true,
          lectures: {
            orderBy: { order_index: "asc" },
            select: {
              id: true,
              title: true,
              order_index: true,
              quizzes: { select: { id: true } },
            },
          },
        },
      }),
      prisma.enrollments.count({ where: { course_id: courseId } }),
    ]);

  const lectureIds = modules.flatMap((module) =>
    module.lectures.map((lecture) => lecture.id),
  );
  const quizIds = modules.flatMap((module) =>
    module.lectures.flatMap((lecture) =>
      lecture.quizzes.map((quiz) => quiz.id),
    ),
  );
  const [progressByLecture, completedByLecture, attemptsByQuiz] =
    await Promise.all([
      prisma.lecture_progress.groupBy({
        by: ["lecture_id"],
        where: {
          lecture_id: { in: lectureIds },
          enrollments: { is: { course_id: courseId } },
        },
        _avg: { watched_seconds: true },
        _count: { _all: true },
      }),
      prisma.lecture_progress.groupBy({
        by: ["lecture_id"],
        where: {
          lecture_id: { in: lectureIds },
          completed: true,
          enrollments: { is: { course_id: courseId } },
        },
        _count: { _all: true },
      }),
      prisma.quiz_attempts.groupBy({
        by: ["quiz_id"],
        where: { quiz_id: { in: quizIds } },
        _avg: { score: true },
        _count: { _all: true },
      }),
    ]);

  const progressByLectureId = new Map(
    progressByLecture.flatMap((row) =>
      row.lecture_id
        ? [
            [
              row.lecture_id,
              {
                averageWatchedSeconds: row._avg.watched_seconds,
                progressCount: row._count._all,
              },
            ] as const,
          ]
        : [],
    ),
  );
  const completedByLectureId = new Map(
    completedByLecture.flatMap((row) =>
      row.lecture_id ? [[row.lecture_id, row._count._all] as const] : [],
    ),
  );
  const attemptsByQuizId = new Map(
    attemptsByQuiz.flatMap((row) =>
      row.quiz_id
        ? [
            [
              row.quiz_id,
              { averageScore: row._avg.score, attemptCount: row._count._all },
            ] as const,
          ]
        : [],
    ),
  );

  return {
    average_progress: enrollments._avg.progress_percent ?? 0,
    average_quiz_score: quizAttempts._avg.score ?? 0,
    average_time_on_task: String(lectureProgress._avg.watched_seconds ?? 0),
    modules: modules.map((module) => ({
      id: module.id,
      title: module.title,
      order_index: module.order_index,
      lessons: module.lectures.map((lecture) => {
        const progress = progressByLectureId.get(lecture.id);
        const quizAttempts = lecture.quizzes.flatMap((quiz) => {
          const attempts = attemptsByQuizId.get(quiz.id);
          return attempts ? [attempts] : [];
        });
        const totalAttempts = quizAttempts.reduce(
          (total, quiz) => total + quiz.attemptCount,
          0,
        );
        const learnerCount = progress?.progressCount ?? 0;
        const completedCount = completedByLectureId.get(lecture.id) ?? 0;
        const averageLessonQuizScore = totalAttempts
          ? quizAttempts.reduce(
              (total, quiz) =>
                total +
                Number(quiz.averageScore ?? 0) * quiz.attemptCount,
              0,
            ) / totalAttempts
          : null;

        return {
          id: lecture.id,
          title: lecture.title,
          order_index: lecture.order_index,
          learner_count: learnerCount,
          completion_rate: enrollmentCount
            ? (100 * completedCount) / enrollmentCount
            : null,
          dropoff_rate: learnerCount
            ? (100 * (learnerCount - completedCount)) / learnerCount
            : null,
          average_watched_seconds: progress?.averageWatchedSeconds ?? null,
          average_quiz_score: averageLessonQuizScore,
          quiz_attempt_count: totalAttempts,
        };
      }),
    })),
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
