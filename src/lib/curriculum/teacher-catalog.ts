import catalog from "./hsk-catalog.json";

type Params = Record<string, string | string[] | undefined>;
const pageSize = 30;

function normalize(text: string) {
  return text.normalize("NFKD").replace(/\p{Mark}/gu, "").toLowerCase();
}

export function findCatalogWord(serial: string) {
  if (!/^[1-9][0-9]{0,3}$/.test(serial)) return undefined;
  const entry = catalog[Number(serial) - 1];
  return entry?.serial === Number(serial) ? entry : undefined;
}

const teacherPath = "/teacher/curriculum";
export const publicCatalogPath = "/curriculum/words";

export function filterTeacherCatalog(input: Params) {
  return filterCatalog(input, teacherPath);
}

export function filterPublishedCatalog(input: Params, published: ReadonlySet<number>) {
  return filterCatalog(input, publicCatalogPath, published);
}

function filterCatalog(input: Params, path: string, published?: ReadonlySet<number>) {
  const query = typeof input.q === "string" ? input.q.trim().slice(0, 60) : "";
  const level = input.level === "1" || input.level === "2" || input.level === "3" ? input.level : "";
  const review = !published && input.review === "flagged" ? "flagged" : "";
  const pageNumber = typeof input.page === "string" && /^[1-9][0-9]{0,3}$/.test(input.page)
    ? Number(input.page) : 1;
  const normalized = normalize(query);
  const rows = catalog.filter((entry) => (
    (!published || published.has(entry.serial)) &&
    (!level || entry.level === level) &&
    (!review || entry.reviewFlags.length > 0) &&
    (!normalized || normalize(entry.word).includes(normalized)
      || normalize(entry.pinyin).includes(normalized) || String(entry.serial) === normalized)
  ));
  const lastPage = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.min(pageNumber, lastPage);
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (level) params.set("level", level);
  if (review) params.set("review", review);

  function pageLink(target: number) {
    const next = new URLSearchParams(params);
    if (target > 1) next.set("page", String(target));
    return next.size ? `${path}?${next}` : path;
  }

  return { query, level, review, rows: rows.slice((page - 1) * pageSize, page * pageSize),
    total: rows.length, page, lastPage, pageLink };
}
