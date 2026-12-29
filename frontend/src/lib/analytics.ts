export function formatPercentage(value: number | string | null) {
  if (value === null) return "No data";
  const percentage = Number(value);
  return Number.isFinite(percentage) ? `${Math.round(percentage)}%` : "No data";
}

export function formatDuration(seconds: number | string | null) {
  if (seconds === null) return "No data";
  const duration = Number(seconds);
  if (!Number.isFinite(duration)) return "No data";

  const totalSeconds = Math.max(0, Math.round(duration));
  const minutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = totalSeconds % 60;
  return minutes > 0
    ? `${minutes}m ${remainingSeconds}s`
    : `${remainingSeconds}s`;
}
