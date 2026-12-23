export const scalar = (row: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(row).map(([key, value]) => [
      key,
      typeof value === "object" && value !== null && "toString" in value
        ? String(value)
        : value,
    ]),
  );
