export function slugifyClubName(value: string): string {
  const slug = value
    .trim()
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "club";
}

export function buildCurrentSeasonWindow(today = new Date()) {
  const startYear = today.getMonth() >= 6 ? today.getFullYear() : today.getFullYear() - 1;
  const endYear = startYear + 1;
  return {
    name: `${startYear}/${String(endYear).slice(-2)}`,
    startsOn: new Date(Date.UTC(startYear, 7, 1)),
    endsOn: new Date(Date.UTC(endYear, 4, 31)),
  };
}
