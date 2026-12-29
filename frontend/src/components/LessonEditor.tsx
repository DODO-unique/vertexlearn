import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  Plus,
  Sparkles,
  Trash2,
  Video,
  ListChecks,
  Link as LinkIcon,
  X,
} from "lucide-react";
import { request } from "../lib/api";
import type { Lecture } from "../lib/types";
import { useAuth } from "../hooks/useAuth";
import PremiumLock from "./PremiumLock";

type OptionDraft = { optionText: string; isCorrect: boolean };
type QuestionType = "mcq" | "multi_select";
type QuestionDraft = {
  questionText: string;
  questionType: QuestionType;
  options: OptionDraft[];
};

type LessonEditorProps = {
  moduleId: string;
  lesson: Lecture | null;
  nextOrderIndex: number;
  focusQuiz?: boolean;
  onClose: () => void;
  onSaved: () => void;
};

function newQuestion(questionType: QuestionType): QuestionDraft {
  return {
    questionText: "",
    questionType,
    options: [
      { optionText: "", isCorrect: true },
      { optionText: "", isCorrect: false },
    ],
  };
}

function toQuestionDrafts(lesson: Lecture | null): QuestionDraft[] {
  if (!lesson?.quiz) return [];
  return lesson.quiz.questions.map((question) => ({
    questionText: question.question_text ?? "",
    questionType:
      question.question_type === "multi_select" ? "multi_select" : "mcq",
    options: question.quiz_options.map((option) => ({
      optionText: option.option_text ?? "",
      isCorrect: option.is_correct ?? false,
    })),
  }));
}

export default function LessonEditor({
  moduleId,
  lesson,
  nextOrderIndex,
  focusQuiz = false,
  onClose,
  onSaved,
}: LessonEditorProps) {
  const { token } = useAuth();
  const [title, setTitle] = useState(lesson?.title ?? "");
  const [videoUrl, setVideoUrl] = useState(lesson?.video_url ?? "");
  const [resourceUrls, setResourceUrls] = useState<string[]>(
    lesson?.resource_urls ?? [],
  );
  const [quizTitle, setQuizTitle] = useState(lesson?.quiz?.title ?? "");
  const [questions, setQuestions] = useState<QuestionDraft[]>(
    toQuestionDrafts(lesson),
  );
  const [newQuestionType, setNewQuestionType] =
    useState<QuestionType>("mcq");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [aiLocked, setAiLocked] = useState(false);

  const quizSection = useRef<HTMLFieldSetElement>(null);
  useEffect(() => {
    if (focusQuiz) quizSection.current?.scrollIntoView({ block: "start" });
  }, [focusQuiz]);

  function updateQuestion(index: number, questionText: string) {
    setQuestions((current) =>
      current.map((question, i) =>
        i === index ? { ...question, questionText } : question,
      ),
    );
  }

  function updateOption(
    questionIndex: number,
    optionIndex: number,
    optionText: string,
  ) {
    setQuestions((current) =>
      current.map((question, i) =>
        i === questionIndex
          ? {
              ...question,
              options: question.options.map((option, j) =>
                j === optionIndex ? { ...option, optionText } : option,
              ),
            }
          : question,
      ),
    );
  }

  function setOptionCorrect(
    questionIndex: number,
    optionIndex: number,
    isCorrect: boolean,
  ) {
    setQuestions((current) =>
      current.map((question, i) =>
        i === questionIndex
          ? {
              ...question,
              options: question.options.map((option, j) => ({
                ...option,
                isCorrect:
                  j === optionIndex
                    ? isCorrect
                    : question.questionType === "mcq"
                      ? false
                      : option.isCorrect,
              })),
            }
          : question,
      ),
    );
  }

  function addOption(questionIndex: number) {
    setQuestions((current) =>
      current.map((question, i) =>
        i === questionIndex
          ? {
              ...question,
              options: [
                ...question.options,
                { optionText: "", isCorrect: false },
              ],
            }
          : question,
      ),
    );
  }

  function removeOption(questionIndex: number, optionIndex: number) {
    setQuestions((current) =>
      current.map((question, i) => {
        if (i !== questionIndex) return question;
        const options = question.options.filter((_, j) => j !== optionIndex);
        return {
          ...question,
          options: options.some((option) => option.isCorrect)
            ? options
            : options.map((option, j) => ({ ...option, isCorrect: j === 0 })),
        };
      }),
    );
  }

  function removeQuestion(questionIndex: number) {
    setQuestions((current) => current.filter((_, i) => i !== questionIndex));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 2) {
      setError("Lesson title must be at least 2 characters.");
      return;
    }

    const cleanQuestions = questions.map((question) => ({
      questionText: question.questionText.trim(),
      questionType: question.questionType,
      options: question.options
        .map((option) => ({
          optionText: option.optionText.trim(),
          isCorrect: option.isCorrect,
        }))
        .filter((option) => option.optionText.length > 0),
    }));
    for (const [index, question] of cleanQuestions.entries()) {
      if (!question.questionText) {
        setError(`Question ${index + 1} needs question text.`);
        return;
      }
      if (question.options.length < 2) {
        setError(`Question ${index + 1} needs at least two options.`);
        return;
      }
      if (!question.options.some((option) => option.isCorrect)) {
        setError(`Question ${index + 1} needs at least one correct answer.`);
        return;
      }
    }

    setSaving(true);
    setError("");
    try {
      const cleanResources = resourceUrls
        .map((url) => url.trim())
        .filter((url) => url.length > 0);

      let lectureId = lesson?.id ?? null;
      if (lesson) {
        await request(
          `/lectures/${lesson.id}`,
          {
            method: "PUT",
            body: JSON.stringify({
              title: trimmedTitle,
              videoUrl: videoUrl.trim() || null,
              resourceUrls: cleanResources,
            }),
          },
          token,
        );
      } else {
        const created: Lecture = await request(
          `/modules/${moduleId}/lectures`,
          {
            method: "POST",
            body: JSON.stringify({
              title: trimmedTitle,
              ...(videoUrl.trim() ? { videoUrl: videoUrl.trim() } : {}),
              resourceUrls: cleanResources,
              orderIndex: nextOrderIndex,
            }),
          },
          token,
        );
        lectureId = created.id;
      }

      if (!lectureId) throw new Error("Lesson could not be saved.");

      if (cleanQuestions.length > 0) {
        await request(
          `/lectures/${lectureId}/quiz`,
          {
            method: "PUT",
            body: JSON.stringify({
              title: quizTitle.trim() || `${trimmedTitle} quiz`,
              questions: cleanQuestions,
            }),
          },
          token,
        );
      } else if (lesson?.quiz) {
        await request(
          `/lectures/${lectureId}/quiz`,
          { method: "DELETE" },
          token,
        );
      }

      onSaved();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-overlay" role="presentation" onClick={onClose}>
      <dialog
        open
        className="lesson-editor"
        aria-labelledby="lesson-editor-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="lesson-editor-head">
          <h2 id="lesson-editor-title">
            {lesson ? "Edit lesson" : "Create lesson"}
          </h2>
          <button
            type="button"
            className="icon-button"
            aria-label="Close editor"
            onClick={onClose}
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)}>
          <fieldset className="editor-section">
            <legend>
              <Video size={16} strokeWidth={2} aria-hidden="true" /> Lesson
            </legend>

            <label>
              Lesson title
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                minLength={2}
                autoFocus={!focusQuiz}
              />
            </label>

            <label>
              Video URL
              <input
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://…"
              />
            </label>

            <div className="resource-field">
              <span className="field-label">
                <LinkIcon size={14} strokeWidth={2} aria-hidden="true" /> Google
                Drive document links
              </span>
              {resourceUrls.length === 0 && (
                <p className="field-hint">No document links yet.</p>
              )}
              {resourceUrls.map((url, index) => (
                <div className="resource-row" key={index}>
                  <input
                    type="url"
                    value={url}
                    placeholder="https://drive.google.com/…"
                    aria-label={`Document link ${index + 1}`}
                    onChange={(e) =>
                      setResourceUrls((current) =>
                        current.map((item, i) =>
                          i === index ? e.target.value : item,
                        ),
                      )
                    }
                  />
                  <button
                    type="button"
                    className="icon-button icon-button-danger"
                    aria-label={`Remove document link ${index + 1}`}
                    onClick={() =>
                      setResourceUrls((current) =>
                        current.filter((_, i) => i !== index),
                      )
                    }
                  >
                    <Trash2 size={16} strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="button"
                onClick={() => setResourceUrls((current) => [...current, ""])}
              >
                <Plus size={16} strokeWidth={2} aria-hidden="true" /> Add link
              </button>
            </div>
          </fieldset>

          <fieldset className="editor-section" ref={quizSection}>
            <legend>
              <ListChecks size={16} strokeWidth={2} aria-hidden="true" />{" "}
              Post-Lesson
            </legend>

            {questions.length === 0 && (
              <p className="field-hint">
                No quiz yet. Add a question to attach a quiz to this lesson.
              </p>
            )}

            {questions.length > 0 && (
              <label>
                Quiz title
                <input
                  value={quizTitle}
                  onChange={(e) => setQuizTitle(e.target.value)}
                  placeholder="Optional — defaults to “{lesson} quiz”"
                />
              </label>
            )}

            {questions.map((question, questionIndex) => (
              <div className="question-card" key={questionIndex}>
                <div className="question-head">
                  <span className="question-index">
                    Question {questionIndex + 1}
                  </span>
                  <button
                    type="button"
                    className="icon-button icon-button-danger"
                    aria-label={`Delete question ${questionIndex + 1}`}
                    onClick={() => removeQuestion(questionIndex)}
                  >
                    <Trash2 size={16} strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>

                <label>
                  Question text
                  <input
                    value={question.questionText}
                    onChange={(e) =>
                      updateQuestion(questionIndex, e.target.value)
                    }
                  />
                </label>

                <span className="field-label">Answer options</span>
                <span className="field-hint">
                  {question.questionType === "mcq"
                    ? "Select one correct answer."
                    : "Select all correct answers."}
                </span>
                {question.options.map((option, optionIndex) => (
                  <div className="option-row" key={optionIndex}>
                    <input
                      type={
                        question.questionType === "mcq" ? "radio" : "checkbox"
                      }
                      name={`correct-${questionIndex}`}
                      checked={option.isCorrect}
                      aria-label={`Mark option ${optionIndex + 1} correct`}
                      onChange={(event) =>
                        setOptionCorrect(
                          questionIndex,
                          optionIndex,
                          event.target.checked,
                        )
                      }
                    />
                    <input
                      value={option.optionText}
                      placeholder={`Option ${optionIndex + 1}`}
                      aria-label={`Option ${optionIndex + 1} text`}
                      onChange={(e) =>
                        updateOption(
                          questionIndex,
                          optionIndex,
                          e.target.value,
                        )
                      }
                    />
                    <button
                      type="button"
                      className="icon-button icon-button-danger"
                      aria-label={`Remove option ${optionIndex + 1}`}
                      disabled={question.options.length <= 2}
                      onClick={() =>
                        removeOption(questionIndex, optionIndex)
                      }
                    >
                      <Trash2 size={16} strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="button"
                  onClick={() => addOption(questionIndex)}
                >
                  <Plus size={16} strokeWidth={2} aria-hidden="true" /> Add
                  option
                </button>
              </div>
            ))}

            <div className="add-quiz-question">
              <label>
                New question type
                <select
                  value={newQuestionType}
                  onChange={(event) =>
                    setNewQuestionType(
                      event.target.value === "multi_select"
                        ? "multi_select"
                        : "mcq",
                    )
                  }
                >
                  <option value="mcq">Multiple choice (one answer)</option>
                  <option value="multi_select">
                    Multiple select (multiple answers)
                  </option>
                </select>
              </label>
              <button
                type="button"
                className="button"
                onClick={() =>
                  setQuestions((current) => [
                    ...current,
                    newQuestion(newQuestionType),
                  ])
                }
              >
                <Plus size={16} strokeWidth={2} aria-hidden="true" /> Add
                question
              </button>
            </div>
          </fieldset>

          {error && (
            <p role="alert" className="save-error">
              {error}
            </p>
          )}

          <div className="confirm-dialog-actions">
            <button
              type="button"
              className="button"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button className="button button-primary" disabled={saving}>
              {saving ? "Saving…" : lesson ? "Save lesson" : "Create lesson"}
            </button>
          </div>
        </form>

        <button
          type="button"
          className="ai-quiz-button"
          title="AI Auto Quiz maker"
          aria-label="AI Auto Quiz maker"
          onClick={() => setAiLocked(true)}
        >
          <Sparkles size={18} strokeWidth={2} aria-hidden="true" />
        </button>
      </dialog>

      {aiLocked && (
        <PremiumLock
          title="AI Auto Quiz maker"
          message="Automatically generating quizzes from your lessons is a premium feature that is not available in this release."
          onClose={() => setAiLocked(false)}
        />
      )}
    </div>
  );
}
