import { X } from "lucide-react";
import type { Assignment } from "../lib/types";

export default function AssignmentDetailModal({
  assignment,
  onClose,
}: {
  assignment: Assignment;
  onClose: () => void;
}) {
  const dueDate = assignment.due_date
    ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
        new Date(assignment.due_date),
      )
    : "No due date";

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
            <dd>100</dd>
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
      </dialog>
    </div>
  );
}
