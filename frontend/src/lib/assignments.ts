export type AssignmentRubricItem = {
  title: string;
  maxPoints: number;
};

export type AssignmentRubric = {
  rubrics: AssignmentRubricItem[];
  total: number;
};

const defaultAssignmentRubric: AssignmentRubric = {
  rubrics: [{ title: "Overall", maxPoints: 100 }],
  total: 100,
};

export function parseAssignmentRubric(value: unknown): AssignmentRubric | null {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value) ||
    !("rubrics" in value) ||
    !("total" in value) ||
    !Array.isArray(value.rubrics) ||
    value.rubrics.length === 0 ||
    typeof value.total !== "number" ||
    !Number.isSafeInteger(value.total) ||
    value.total < 1
  ) {
    return null;
  }

  let sum = 0;
  for (const item of value.rubrics) {
    if (
      typeof item !== "object" ||
      item === null ||
      !("title" in item) ||
      typeof item.title !== "string" ||
      !item.title.trim() ||
      !("maxPoints" in item) ||
      typeof item.maxPoints !== "number" ||
      !Number.isSafeInteger(item.maxPoints) ||
      item.maxPoints < 1
    ) {
      return null;
    }
    sum += item.maxPoints;
  }

  if (sum !== value.total) return null;

  return {
    rubrics: value.rubrics.map((item) => ({
      title: item.title,
      maxPoints: item.maxPoints,
    })),
    total: value.total,
  };
}

export function getAssignmentRubric(value: unknown): AssignmentRubric {
  return parseAssignmentRubric(value) ?? defaultAssignmentRubric;
}

export function getAssignmentTotalMarks(value: unknown) {
  return getAssignmentRubric(value).total;
}
