import type { Prisma } from "../../generated/prisma/client.js";
import { scalar } from "../utils/scalar.js";
import * as notificationsRepository from "./notifications.repository.js";
import { prisma } from "./prisma.js";

export async function enrollUser(userId: string, courseId: string) {
  const course = await prisma.courses.findFirst({
    where: { id: courseId, status: "approved" },
    select: { id: true },
  });
  if (!course) return null;

  try {
    return await prisma.enrollments.create({
      data: { user_id: userId, course_id: course.id },
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    )
      return null;
    throw error;
  }
}

export function listUserEnrollments(userId: string) {
  return prisma.enrollments.findMany({
    where: { user_id: userId, courses: { isNot: null } },
    include: {
      courses: {
        select: {
          title: true,
          description: true,
          category: true,
          difficulty: true,
          thumbnail_url: true,
        },
      },
    },
    orderBy: { enrolled_at: "desc" },
  });
}

export async function findEnrollmentForLecture(
  userId: string,
  lectureId: string,
) {
  const lecture = await prisma.lectures.findUnique({
    where: { id: lectureId },
    select: { duration_seconds: true, modules: { select: { course_id: true } } },
  });
  if (!lecture?.modules?.course_id) return null;

  const enrollment = await prisma.enrollments.findFirst({
    where: { user_id: userId, course_id: lecture.modules.course_id },
    select: { id: true, course_id: true },
  });
  if (!enrollment) return null;
  return {
    enrollmentId: enrollment.id,
    courseId: lecture.modules.course_id,
    durationSeconds: lecture.duration_seconds,
  };
}

export function saveLectureProgress(input: {
  enrollmentId: string;
  courseId: string;
  lectureId: string;
  watchedSeconds: number;
  completed: boolean;
}) {
  return prisma.$transaction(async (transaction) => {
    await transaction.lecture_progress.upsert({
      where: {
        enrollment_id_lecture_id: {
          enrollment_id: input.enrollmentId,
          lecture_id: input.lectureId,
        },
      },
      create: {
        enrollment_id: input.enrollmentId,
        lecture_id: input.lectureId,
        watched_seconds: input.watchedSeconds,
        completed: input.completed,
        last_watched_at: new Date(),
      },
      update: {
        watched_seconds: input.watchedSeconds,
        completed: input.completed,
        last_watched_at: new Date(),
      },
    });

    const lectures = await transaction.lectures.findMany({
      where: { modules: { is: { course_id: input.courseId } } },
      select: {
        lecture_progress: {
          where: { enrollment_id: input.enrollmentId },
          select: { completed: true },
        },
      },
    });
    const completedCount = lectures.filter((lecture) =>
      lecture.lecture_progress.some((progress) => progress.completed),
    ).length;
    const progressPercent =
      lectures.length === 0 ? null : (100 * completedCount) / lectures.length;

    await transaction.enrollments.update({
      where: { id: input.enrollmentId },
      data: { progress_percent: progressPercent },
    });
  });
}

export function createNote(input: {
  userId: string;
  lectureId: string;
  timestampSeconds: number;
  content: string;
}) {
  return prisma.notes.create({
    data: {
      user_id: input.userId,
      lecture_id: input.lectureId,
      timestamp_seconds: input.timestampSeconds,
      content: input.content,
    },
  });
}

export function listLectureNotes(userId: string, lectureId: string) {
  return prisma.notes.findMany({
    where: {
      user_id: userId,
      lecture_id: lectureId,
      timestamp_seconds: { not: null },
      content: { not: null },
    },
    orderBy: [{ timestamp_seconds: "asc" }, { created_at: "asc" }],
  });
}

export function updateNote(input: {
  userId: string;
  lectureId: string;
  noteId: string;
  content: string;
}) {
  return prisma.notes.updateMany({
    where: {
      id: input.noteId,
      user_id: input.userId,
      lecture_id: input.lectureId,
    },
    data: { content: input.content },
  });
}

export function deleteNote(input: {
  userId: string;
  lectureId: string;
  noteId: string;
}) {
  return prisma.notes.deleteMany({
    where: {
      id: input.noteId,
      user_id: input.userId,
      lecture_id: input.lectureId,
    },
  });
}

export function createAssignment(input: {
  courseId: string;
  title: string;
  instructions: string;
  rubric: Prisma.InputJsonValue;
  dueDate?: Date | undefined;
}) {
  return prisma.assignments.create({
    data: {
      course_id: input.courseId,
      title: input.title,
      instructions: input.instructions,
      rubric: input.rubric,
      due_date: input.dueDate ?? null,
    },
  });
}

export function listCourseAssignments(courseId: string) {
  return prisma.assignments.findMany({
    where: { course_id: courseId },
    orderBy: [{ due_date: "asc" }, { title: "asc" }],
  });
}

export function listCourseAssignmentSubmissions(courseId: string) {
  return prisma.assignment_submissions
    .findMany({
      where: { assignments: { is: { course_id: courseId } } },
      include: {
        assignments: { select: { title: true, rubric: true } },
        users: { select: { full_name: true } },
      },
      orderBy: { submitted_at: "desc" },
    })
    .then((submissions) =>
      submissions.map(({ assignments, users, ...submission }) => ({
        ...scalar(submission),
        assignment_title: assignments?.title ?? "Untitled assignment",
        rubric: assignments?.rubric ?? null,
        candidate_name: users?.full_name ?? "Unknown learner",
      })),
    );
}

export function listUserCourseAssignmentSubmissions(
  userId: string,
  courseId: string,
) {
  return prisma.assignment_submissions.findMany({
    where: { user_id: userId, assignments: { is: { course_id: courseId } } },
    select: {
      id: true,
      assignment_id: true,
      file_url: true,
      submitted_at: true,
      grade: true,
      feedback: true,
    },
    orderBy: { submitted_at: "desc" },
  });
}

export function findAssignmentSubmissionForGrading(id: string) {
  return prisma.assignment_submissions.findUnique({
    where: { id },
    select: {
      id: true,
      assignments: { select: { course_id: true, rubric: true } },
    },
  });
}

export async function isUserEnrolledInCourse(userId: string, courseId: string) {
  const enrollment = await prisma.enrollments.findFirst({
    where: { user_id: userId, course_id: courseId },
    select: { id: true },
  });
  return enrollment !== null;
}

export async function findAssignmentCourseId(assignmentId: string) {
  const assignment = await prisma.assignments.findUnique({
    where: { id: assignmentId },
    select: { course_id: true },
  });
  return assignment?.course_id ?? null;
}

export function createAssignmentSubmission(input: {
  assignmentId: string;
  userId: string;
  fileUrl: string;
}) {
  return prisma.assignment_submissions.create({
    data: {
      assignment_id: input.assignmentId,
      user_id: input.userId,
      file_url: input.fileUrl,
    },
  });
}

export function gradeAssignmentSubmission(input: {
  id: string;
  grade: number;
  feedback?: string | undefined;
}) {
  return prisma
    .$transaction(async (transaction) => {
      const current = await transaction.assignment_submissions.findUniqueOrThrow({
        where: { id: input.id },
        select: {
          user_id: true,
          assignments: { select: { title: true } },
        },
      });
      const submission = await transaction.assignment_submissions.update({
        where: { id: input.id },
        data: { grade: input.grade, feedback: input.feedback ?? null },
      });

      if (current.user_id)
        await notificationsRepository.createNotification(
          {
            userId: current.user_id,
            title: "Assignment evaluated",
            body: `Your submission for "${current.assignments?.title ?? "assignment"}" was evaluated. You received ${input.grade} marks.`,
          },
          transaction,
        );

      return { submission, userId: current.user_id };
    })
    .then(async ({ submission, userId }) => {
      if (userId)
        await notificationsRepository.updateUnreadNotificationCounters([userId]);
      return submission;
    });
}

export function createQuiz(input: {
  moduleId: string;
  title: string;
  questions: Array<{
    questionText: string;
    questionType: string;
    options: Array<{ optionText: string; isCorrect: boolean }>;
  }>;
}) {
  return prisma.quizzes.create({
    data: {
      module_id: input.moduleId,
      title: input.title,
      quiz_questions: {
        create: input.questions.map((question, order_index) => ({
          question_text: question.questionText,
          question_type: question.questionType,
          order_index,
          quiz_options: {
            create: question.options.map((option) => ({
              option_text: option.optionText,
              is_correct: option.isCorrect,
            })),
          },
        })),
      },
    },
  });
}

export function upsertLectureQuiz(input: {
  lectureId: string;
  moduleId: string;
  title: string;
  questions: Array<{
    questionText: string;
    questionType: string;
    options: Array<{ optionText: string; isCorrect: boolean }>;
  }>;
}) {
  return prisma.$transaction(async (transaction) => {
    const questions = input.questions.map((question, order_index) => ({
      question_text: question.questionText,
      question_type: question.questionType,
      order_index,
      quiz_options: {
        create: question.options.map((option) => ({
          option_text: option.optionText,
          is_correct: option.isCorrect,
        })),
      },
    }));
    const include = {
      quiz_questions: { include: { quiz_options: true } },
    } as const;
    const existing = await transaction.quizzes.findFirst({
      where: { generated_from_lecture_id: input.lectureId },
      select: { id: true },
    });

    if (!existing)
      return transaction.quizzes.create({
        data: {
          module_id: input.moduleId,
          generated_from_lecture_id: input.lectureId,
          title: input.title,
          quiz_questions: { create: questions },
        },
        include,
      });

    await transaction.quiz_attempts.deleteMany({
      where: { quiz_id: existing.id },
    });
    await transaction.quiz_questions.deleteMany({
      where: { quiz_id: existing.id },
    });
    return transaction.quizzes.update({
      where: { id: existing.id },
      data: {
        module_id: input.moduleId,
        title: input.title,
        quiz_questions: { create: questions },
      },
      include,
    });
  });
}

export function deleteLectureQuiz(lectureId: string) {
  return prisma.$transaction(async (transaction) => {
    const quizzes = await transaction.quizzes.findMany({
      where: { generated_from_lecture_id: lectureId },
      select: { id: true },
    });
    const quizIds = quizzes.map(({ id }) => id);
    await transaction.quiz_attempts.deleteMany({
      where: { quiz_id: { in: quizIds } },
    });
    await transaction.quizzes.deleteMany({ where: { id: { in: quizIds } } });
  });
}

export function createQuizAttempt(quizId: string, userId: string) {
  return prisma.quiz_attempts.create({
    data: { quiz_id: quizId, user_id: userId },
  });
}

export function findLectureQuiz(lectureId: string) {
  return prisma.quizzes.findFirst({
    where: { generated_from_lecture_id: lectureId },
    include: {
      quiz_questions: {
        orderBy: { order_index: "asc" },
        include: {
          quiz_options: {
            select: { id: true, option_text: true },
          },
        },
      },
    },
  });
}

export async function submitQuizAttempt(input: {
  attemptId: string;
  userId: string;
  answers: Array<{
    questionId: string;
    selectedOptionIds: string[];
    textAnswer?: string | undefined;
  }>;
}) {
  return prisma.$transaction(async (transaction) => {
    const attempt = await transaction.quiz_attempts.findFirst({
      where: { id: input.attemptId, user_id: input.userId },
      select: { id: true, quiz_id: true },
    });
    if (!attempt) return null;

    let graded = 0;
    let total = 0;
    const questionResults: Array<{
      questionId: string;
      selectedOptionIds: string[];
      correctOptionIds: string[];
      isCorrect: boolean | null;
    }> = [];
    for (const answer of input.answers) {
      const question = await transaction.quiz_questions.findFirst({
        where: { id: answer.questionId, quiz_id: attempt.quiz_id },
        select: {
          question_type: true,
          quiz_options: {
            where: { is_correct: true },
            select: { id: true },
          },
        },
      });
      if (!question) continue;

      let isCorrect: boolean | null = null;
      let correctOptionIds: string[] = [];
      if (question.question_type !== "short_answer") {
        correctOptionIds = question.quiz_options
          .map(({ id }) => id)
          .sort();
        const selectedIds = [...answer.selectedOptionIds].sort();
        isCorrect = correctOptionIds.join() === selectedIds.join();
        total++;
        if (isCorrect) graded++;
      }

      questionResults.push({
        questionId: answer.questionId,
        selectedOptionIds: answer.selectedOptionIds,
        correctOptionIds,
        isCorrect,
      });

      await transaction.quiz_answers.create({
        data: {
          attempt_id: input.attemptId,
          question_id: answer.questionId,
          selected_option_ids: answer.selectedOptionIds,
          text_answer: answer.textAnswer ?? null,
          is_correct: isCorrect,
        },
      });
    }

    const score = total ? (100 * graded) / total : 0;
    await transaction.quiz_attempts.update({
      where: { id: input.attemptId },
      data: { score, submitted_at: new Date() },
    });
    return { score, graded, total, questionResults };
  });
}

export function listRecommendations(userId: string) {
  return prisma.recommendations.findMany({
    where: { user_id: userId, courses: { isNot: null } },
    include: {
      courses: { select: { title: true, category: true, difficulty: true } },
    },
    orderBy: { score: "desc" },
  });
}

export function listUserBadges(userId: string) {
  return prisma.user_badges.findMany({
    where: { user_id: userId },
    include: { badges: true },
  });
}

export function findUserStreak(userId: string) {
  return prisma.streaks.findUnique({ where: { user_id: userId } });
}
