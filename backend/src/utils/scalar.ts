export const scalar = (row: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(row).map(([key, value]) => [
      key,
      typeof value === "object" &&
      value !== null &&
      !Array.isArray(value) &&
      "toString" in value
        ? String(value)
        : value,
    ]),
  );
