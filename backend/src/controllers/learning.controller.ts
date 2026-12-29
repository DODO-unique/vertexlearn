import { z } from "zod";
import * as learningRepository from "../repository/learning.repository.js";
import { courseOwner, lectureOwner } from "../repository/course.repository.js";
import * as coursesRepository from "../repository/courses.repository.js";
import { asyncRoute } from "../utils/async-route.js";
import { scalar } from "../utils/scalar.js";

const assignmentRubricSchema = z
  .object({
    rubrics: z
      .array(
        z.object({
          title: z.string().trim().min(1),
          maxPoints: z
            .number()
            .int()
            .positive()
            .refine(Number.isSafeInteger),
        }),
      )
      .min(1),
    total: z.number().int().positive().refine(Number.isSafeInteger),
  })
  .refine(
    ({ rubrics, total }) =>
      rubrics.reduce((sum, item) => sum + item.maxPoints, 0) === total,
    { message: "Rubric total must equal the sum of its maximum marks." },
  );

export const enrollCourse = asyncRoute(async (req, res) => {
  const enrollment = await learningRepository.enrollUser(
    req.user!.id,
    req.params.id,
  );
  if (!enrollment)
    return res.status(409).json({
      error: {
        code: "ALREADY_ENROLLED",
        message: "Already enrolled or course unavailable",
      },
    });
  res.status(201).json(enrollment);
});

export const listMyEnrollments = asyncRoute(async (req, res) => {
  const enrollments = await learningRepository.listUserEnrollments(
    req.user!.id,
  );
  res.json(
    enrollments.map(({ courses, ...enrollment }) => ({
      ...scalar(enrollment),
      title: courses?.title,
      description: courses?.description,
      thumbnail_url: courses?.thumbnail_url,
      category: courses?.category,
      difficulty: courses?.difficulty,
    })),
  );
});

export const updateLectureProgress = asyncRoute(async (req, res) => {
  const input = z
    .object({
      watchedSeconds: z.number().int().nonnegative(),
      completed: z.boolean().optional(),
    })
    .parse(req.body);
  const enrollment = await learningRepository.findEnrollmentForLecture(
    req.user!.id,
    req.params.id,
  );
  if (!enrollment)
    return res
      .status(403)
      .json({ error: { code: "FORBIDDEN", message: "Enroll first" } });

  await learningRepository.saveLectureProgress({
    enrollmentId: enrollment.enrollmentId,
    courseId: enrollment.courseId!,
    lectureId: req.params.id,
    watchedSeconds: input.watchedSeconds,
    completed:
      input.completed ??
      input.watchedSeconds >= (enrollment.durationSeconds ?? 0),
  });
  res.status(204).end();
});
export const createAssignment = asyncRoute(async (req, res) => {
  const input = z
    .object({
      courseId: z.string().uuid(),
      title: z.string().min(2),
      instructions: z.string().min(1),
      rubric: assignmentRubricSchema.optional(),
      dueDate: z.coerce.date().optional(),
    })
    .parse(req.body);
  if (
    !req.user!.roles.includes("admin") &&
    !(await courseOwner(input.courseId, req.user!.id))
  )
    return res.status(403).end();

  const assignment = await learningRepository.createAssignment({
    courseId: input.courseId,
    title: input.title,
    instructions: input.instructions,
    rubric: input.rubric ?? {},
    dueDate: input.dueDate,
  });
  res.status(201).json(assignment);
});

export const listCourseAssignments = asyncRoute(async (req, res) => {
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

  const assignments = await learningRepository.listCourseAssignments(courseId);
  res.json(assignments);
});

export const listCourseAssignmentSubmissions = asyncRoute(async (req, res) => {
  const courseId = z.string().uuid().parse(req.params.id);
  const isAdmin = req.user!.roles.includes("admin");
  const isInstructorOwner =
    req.user!.roles.includes("instructor") &&
    (await courseOwner(courseId, req.user!.id));
  if (!isAdmin && !isInstructorOwner) return res.status(403).end();

  const submissions =
    await learningRepository.listCourseAssignmentSubmissions(courseId);
  res.json(submissions);
});

export const listMyCourseAssignmentSubmissions = asyncRoute(
  async (req, res) => {
    const courseId = z.string().uuid().parse(req.params.id);
    if (
      !(await learningRepository.isUserEnrolledInCourse(
        req.user!.id,
        courseId,
      ))
    )
      return res.status(403).end();

    const submissions =
      await learningRepository.listUserCourseAssignmentSubmissions(
        req.user!.id,
        courseId,
      );
    res.json(submissions.map((submission) => scalar(submission)));
  },
);

export const submitAssignment = asyncRoute(async (req, res) => {
  const input = z
    .object({
      fileUrl: z
        .string()
        .url()
        .refine((value) => ["http:", "https:"].includes(new URL(value).protocol)),
    })
    .parse(req.body);
  const assignmentId = z.string().uuid().parse(req.params.id);
  const courseId = await learningRepository.findAssignmentCourseId(assignmentId);
  if (
    !courseId ||
    !(await learningRepository.isUserEnrolledInCourse(req.user!.id, courseId))
  )
    return res
      .status(403)
      .json({ error: { code: "FORBIDDEN", message: "Enroll first" } });
  const submission = await learningRepository.createAssignmentSubmission({
    assignmentId,
    userId: req.user!.id,
    fileUrl: input.fileUrl,
  });
  res.status(201).json(submission);
});

export const gradeSubmission = asyncRoute(async (req, res) => {
  const input = z
    .object({
      grade: z
        .number()
        .min(0)
        .max(999.99)
        .refine(
          (grade) =>
            Math.abs(grade * 100 - Math.round(grade * 100)) < 1e-8,
          "Grade can have at most two decimal places.",
        ),
      feedback: z.string().optional(),
    })
    .parse(req.body);

  const submissionForGrading =
    await learningRepository.findAssignmentSubmissionForGrading(req.params.id);
  if (!submissionForGrading?.assignments)
    return res.status(404).json({
      error: { code: "NOT_FOUND", message: "Submission not found" },
    });

  const courseId = submissionForGrading.assignments.course_id;
  if (
    !req.user!.roles.includes("admin") &&
    (!courseId || !(await courseOwner(courseId, req.user!.id)))
  )
    return res.status(403).end();

  const rubric = assignmentRubricSchema.safeParse(
    submissionForGrading.assignments.rubric,
  );
  const maxGrade = rubric.success
    ? Math.min(rubric.data.total, 999.99)
    : 100;
  if (input.grade > maxGrade)
    return res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: `Grade cannot exceed ${maxGrade} marks.`,
      },
    });

  const gradedSubmission =
    await learningRepository.gradeAssignmentSubmission({
      id: req.params.id,
      grade: input.grade,
      feedback: input.feedback,
    });
  res.json(scalar(gradedSubmission));
});

export const createQuiz = asyncRoute(async (req, res) => {
  const input = z
    .object({
      moduleId: z.string().uuid(),
      title: z.string().min(2),
      questions: z
        .array(
          z.object({
            questionText: z.string().min(1),
            questionType: z.enum(["mcq", "multi_select", "short_answer"]),
            options: z
              .array(
                z.object({ optionText: z.string(), isCorrect: z.boolean() }),
              )
              .default([]),
          }),
        )
        .min(1),
    })
    .parse(req.body);
  const quiz = await learningRepository.createQuiz({
    moduleId: input.moduleId,
    title: input.title,
    questions: input.questions,
  });
  res.status(201).json(quiz);
});

export const upsertLectureQuiz = asyncRoute(async (req, res) => {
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
  if (!lecture.module_id)
    return res.status(400).json({
      error: { code: "VALIDATION_ERROR", message: "Lesson has no module" },
    });
  const input = z
    .object({
      title: z.string().min(1).optional(),
      questions: z
        .array(
          z.object({
            questionText: z.string().min(1),
            questionType: z.enum(["mcq", "multi_select"]).default("mcq"),
            options: z
              .array(
                z.object({
                  optionText: z.string().min(1),
                  isCorrect: z.boolean(),
                }),
              )
              .min(2),
          }),
        )
        .min(1),
    })
    .parse(req.body);
  const quiz = await learningRepository.upsertLectureQuiz({
    lectureId,
    moduleId: lecture.module_id,
    title: input.title ?? `${lecture.title} quiz`,
    questions: input.questions.map((question) => ({
      questionText: question.questionText,
      questionType: question.questionType,
      options: question.options,
    })),
  });
  res.json(scalar(quiz as unknown as Record<string, unknown>));
});

export const deleteLectureQuiz = asyncRoute(async (req, res) => {
  const lectureId = String(req.params.id);
  if (
    !req.user!.roles.includes("admin") &&
    !(await lectureOwner(lectureId, req.user!.id))
  )
    return res.status(403).json({
      error: { code: "FORBIDDEN", message: "You do not own this lesson" },
    });
  await learningRepository.deleteLectureQuiz(lectureId);
  res.status(204).end();
});

export const startQuizAttempt = asyncRoute(async (req, res) => {
  const attempt = await learningRepository.createQuizAttempt(
    req.params.id,
    req.user!.id,
  );
  res.status(201).json(attempt);
});

export const getLectureQuiz = asyncRoute(async (req, res) => {
  const enrollment = await learningRepository.findEnrollmentForLecture(
    req.user!.id,
    req.params.id,
  );
  if (!enrollment)
    return res
      .status(403)
      .json({ error: { code: "FORBIDDEN", message: "Enroll first" } });

  const quiz = await learningRepository.findLectureQuiz(req.params.id);
  if (!quiz)
    return res
      .status(404)
      .json({ error: { code: "NOT_FOUND", message: "Quiz not found" } });

  res.json({
    id: quiz.id,
    title: quiz.title,
    questions: quiz.quiz_questions.map((question) => ({
      id: question.id,
      question_text: question.question_text,
      question_type: question.question_type,
      order_index: question.order_index,
      quiz_options: question.quiz_options,
    })),
  });
});

export const submitQuizAttempt = asyncRoute(async (req, res) => {
  const input = z
    .object({
      answers: z.array(
        z.object({
          questionId: z.string().uuid(),
          selectedOptionIds: z.array(z.string().uuid()).default([]),
          textAnswer: z.string().optional(),
        }),
      ),
    })
    .parse(req.body);
  const result = await learningRepository.submitQuizAttempt({
    attemptId: req.params.id,
    userId: req.user!.id,
    answers: input.answers,
  });
  if (!result) return res.status(404).end();
  res.json(result);
});

export const getRecommendations = asyncRoute(async (req, res) => {
  const recommendations = await learningRepository.listRecommendations(
    req.user!.id,
  );
  res.json(
    recommendations.map(({ courses, ...recommendation }) =>
      scalar({
        ...recommendation,
        title: courses?.title,
        category: courses?.category,
        difficulty: courses?.difficulty,
      }),
    ),
  );
});

export const getBadges = asyncRoute(async (req, res) => {
  const badges = await learningRepository.listUserBadges(req.user!.id);
  res.json(
    badges.map(({ badges: badge, earned_at }) => ({
      ...badge,
      earned_at,
    })),
  );
});

export const getStreak = asyncRoute(async (req, res) => {
  const streak = await learningRepository.findUserStreak(req.user!.id);
  res.json(
    streak
      ? {
          current_streak: streak.current_streak,
          longest_streak: streak.longest_streak,
          last_active_date: streak.last_active_date,
        }
      : { current_streak: 0, longest_streak: 0 },
  );
});

export const createLectureNote = asyncRoute(async (req, res) => {
  const input = z
    .object({
      timestampSeconds: z.number().int().nonnegative(),
      content: z.string().trim().min(1),
    })
    .parse(req.body);
  const enrollment = await learningRepository.findEnrollmentForLecture(
    req.user!.id,
    req.params.id,
  );
  if (!enrollment)
    return res
      .status(403)
      .json({ error: { code: "FORBIDDEN", message: "Enroll first" } });

  const note = await learningRepository.createNote({
    userId: req.user!.id,
    lectureId: req.params.id,
    timestampSeconds: input.timestampSeconds,
    content: input.content,
  });
  res.status(201).json(scalar(note));
});

export const listLectureNotes = asyncRoute(async (req, res) => {
  const enrollment = await learningRepository.findEnrollmentForLecture(
    req.user!.id,
    req.params.id,
  );
  if (!enrollment)
    return res
      .status(403)
      .json({ error: { code: "FORBIDDEN", message: "Enroll first" } });

  const notes = await learningRepository.listLectureNotes(
    req.user!.id,
    req.params.id,
  );
  res.json(
    notes.map((note) => ({
      id: note.id,
      timestamp_seconds: note.timestamp_seconds ?? 0,
      content: note.content ?? "",
    })),
  );
});

export const updateLectureNote = asyncRoute(async (req, res) => {
  const input = z
    .object({ content: z.string().trim().min(1) })
    .parse(req.body);
  const enrollment = await learningRepository.findEnrollmentForLecture(
    req.user!.id,
    req.params.id,
  );
  if (!enrollment)
    return res
      .status(403)
      .json({ error: { code: "FORBIDDEN", message: "Enroll first" } });

  const result = await learningRepository.updateNote({
    userId: req.user!.id,
    lectureId: req.params.id,
    noteId: req.params.noteId!,
    content: input.content,
  });
  if (result.count === 0)
    return res
      .status(404)
      .json({ error: { code: "NOT_FOUND", message: "Note not found" } });
  res.status(204).end();
});

export const deleteLectureNote = asyncRoute(async (req, res) => {
  const enrollment = await learningRepository.findEnrollmentForLecture(
    req.user!.id,
    req.params.id,
  );
  if (!enrollment)
    return res
      .status(403)
      .json({ error: { code: "FORBIDDEN", message: "Enroll first" } });

  const result = await learningRepository.deleteNote({
    userId: req.user!.id,
    lectureId: req.params.id,
    noteId: req.params.noteId!,
  });
  if (result.count === 0)
    return res
      .status(404)
      .json({ error: { code: "NOT_FOUND", message: "Note not found" } });
  res.status(204).end();
});
