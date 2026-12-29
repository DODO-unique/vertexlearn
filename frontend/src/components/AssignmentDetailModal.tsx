import { X } from "lucide-react";
import type { ReactNode } from "react";
import {
  getAssignmentTotalMarks,
  parseAssignmentRubric,
} from "../lib/assignments";
import type { Assignment } from "../lib/types";

export default function AssignmentDetailModal({
  assignment,
  onClose,
  children,
}: {
  assignment: Assignment;
  onClose: () => void;
  children?: ReactNode;
}) {
  const dueDate = assignment.due_date
    ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
        new Date(assignment.due_date),
      )
    : "No due date";
  const rubric = parseAssignmentRubric(assignment.rubric);

  return (
    <div className="modal-overlay" role="presentation" onClick={onClose}>
      <dialog
        open
        className="modal assignment-detail-modal"
        aria-labelledby="assignment-detail-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="assignment-detail-header">
          <h2 id="assignment-detail-title">
            {assignment.title ?? "Untitled assignment"}
          </h2>
          <button
            type="button"
            className="icon-button"
            aria-label="Close assignment details"
            onClick={onClose}
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <dl className="assignment-detail-meta">
          <div>
            <dt>Total marks</dt>
            <dd>{getAssignmentTotalMarks(assignment.rubric)}</dd>
          </div>
          <div>
            <dt>Due date</dt>
            <dd>{dueDate}</dd>
          </div>
        </dl>
        <section className="assignment-detail-instructions">
          <h3>Instructions</h3>
          <p>{assignment.instructions ?? ""}</p>
        </section>
        {rubric && (
          <section className="assignment-detail-rubric">
            <h3>Rubric</h3>
            <ul>
              {rubric.rubrics.map((item, index) => (
                <li key={`${item.title}-${index}`}>
                  <span>{item.title}</span>
                  <span>{item.maxPoints} marks</span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {children}
      </dialog>
    </div>
  );
}
