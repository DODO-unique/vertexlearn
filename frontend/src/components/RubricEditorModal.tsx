import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Plus, Trash2 } from "lucide-react";
import type { AssignmentRubric } from "../lib/assignments";

type RubricDraftItem = {
  id: number;
  title: string;
  maxPoints: string;
};

export default function RubricEditorModal({
  initialRubric,
  onCancel,
  onSave,
}: {
  initialRubric: AssignmentRubric | null;
  onCancel: () => void;
  onSave: (rubric: AssignmentRubric) => void;
}) {
  const nextId = useRef(initialRubric?.rubrics.length ?? 0);
  const [items, setItems] = useState<RubricDraftItem[]>(
    initialRubric?.rubrics.map((item, index) => ({
      id: index,
      title: item.title,
      maxPoints: String(item.maxPoints),
    })) ?? [],
  );
  const [error, setError] = useState("");
  const total = items.reduce((sum, item) => {
    const points = Number(item.maxPoints);
    return Number.isSafeInteger(points) && points > 0 ? sum + points : sum;
  }, 0);

  function addItem() {
    setItems((current) => [
      ...current,
      { id: nextId.current++, title: "", maxPoints: "" },
    ]);
  }

  function updateItem(
    id: number,
    field: "title" | "maxPoints",
    value: string,
  ) {
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    );
  }

  function saveRubric() {
    if (items.length === 0) {
      setError("Add at least one rubric item.");
      return;
    }

    const parsedItems: AssignmentRubric["rubrics"] = [];
    for (const item of items) {
      const title = item.title.trim();
      const maxPoints = Number(item.maxPoints);
      if (!title || !Number.isSafeInteger(maxPoints) || maxPoints < 1) {
        setError("Each rubric item needs a title and a positive whole number of marks.");
        return;
      }
      parsedItems.push({ title, maxPoints });
    }

    const rubricTotal = parsedItems.reduce(
      (sum, item) => sum + item.maxPoints,
      0,
    );
    if (!Number.isSafeInteger(rubricTotal)) {
      setError("The total marks value is too large.");
      return;
    }

    onSave({ rubrics: parsedItems, total: rubricTotal });
  }

  return createPortal(
    <div
      className="modal-overlay rubric-modal-overlay"
      role="presentation"
      onClick={onCancel}
    >
      <dialog
        open
        className="modal rubric-editor-modal"
        aria-labelledby="rubric-editor-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="rubric-editor-title">Set rubric</h2>
        <p className="field-hint">
          Add criteria and their maximum marks. Total marks updates automatically.
        </p>
        <div className="rubric-item-list">
          {items.map((item, index) => (
            <div className="rubric-item" key={item.id}>
              <label className="assignment-form-field">
                Rubric {index + 1} title
                <input
                  value={item.title}
                  onChange={(event) =>
                    updateItem(item.id, "title", event.target.value)
                  }
                  placeholder="e.g. Research and analysis"
                  autoFocus={index === 0}
                />
              </label>
              <label className="assignment-form-field rubric-points-field">
                Max marks
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={item.maxPoints}
                  onChange={(event) =>
                    updateItem(item.id, "maxPoints", event.target.value)
                  }
                />
              </label>
              <button
                type="button"
                className="icon-button icon-button-danger rubric-remove-button"
                aria-label={`Remove rubric ${index + 1}`}
                onClick={() =>
                  setItems((current) =>
                    current.filter((entry) => entry.id !== item.id),
                  )
                }
              >
                <Trash2 size={16} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
        <button type="button" className="button rubric-add-button" onClick={addItem}>
          <Plus size={16} strokeWidth={2} aria-hidden="true" /> Add rubric item
        </button>
        <p className="rubric-total" aria-live="polite">
          Total marks: <strong>{total}</strong>
        </p>
        {error && <p role="alert">{error}</p>}
        <div className="confirm-dialog-actions">
          <button type="button" className="button" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className="button button-primary"
            onClick={saveRubric}
          >
            Save rubric
          </button>
        </div>
      </dialog>
    </div>,
    document.body,
  );
}
