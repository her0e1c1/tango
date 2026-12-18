// Read-only check: lists production studySession documents that the studySession update Rules would reject.
// It reads through the Firestore REST API with the caller's gcloud access token and never writes.

type Value = {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  timestampValue?: string;
  nullValue?: null;
  arrayValue?: { values?: Value[] };
};
type Fields = Record<string, Value | undefined>;
type Page = { documents?: { name: string; fields?: Fields }[]; nextPageToken?: string };

const projectId = process.argv[2] ?? "tango-ts";
const token = process.env.ACCESS_TOKEN;
if (!token) throw new Error("Set ACCESS_TOKEN, for example through `mise run check-study-sessions`");
const base = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/studySession`;
const fields = [
  "uid",
  "deckId",
  "cardOrderIds",
  "currentIndex",
  "startedAt",
  "lastStudiedAt",
  "endedAt",
  "endReason",
  "createdAt",
  "updatedAt",
];

const isNull = (value: Value | undefined) => value !== undefined && "nullValue" in value;
const orderSize = (data: Fields) => data.cardOrderIds?.arrayValue?.values?.length ?? 0;

// Mirrors validSession() in firestore.rules. The request's own updatedAt is checked separately by the Rules.
const checks: [string, (data: Fields) => boolean][] = [
  ["deckId is a non-empty string", (data) => Boolean(data.deckId?.stringValue)],
  ["cardOrderIds is a non-empty list", (data) => orderSize(data) > 0],
  [
    "currentIndex is an integer inside cardOrderIds",
    (data) => {
      const index = Number(data.currentIndex?.integerValue ?? Number.NaN);
      return index >= 0 && index < orderSize(data);
    },
  ],
  ["startedAt is a timestamp", (data) => data.startedAt?.timestampValue !== undefined],
  ["createdAt is a timestamp", (data) => data.createdAt?.timestampValue !== undefined],
  [
    "lastStudiedAt is a number",
    (data) => data.lastStudiedAt?.integerValue !== undefined || data.lastStudiedAt?.doubleValue !== undefined,
  ],
  [
    "endReason and endedAt are both null or both set",
    (data) =>
      (isNull(data.endReason) && isNull(data.endedAt)) ||
      (["completed", "abandoned"].includes(data.endReason?.stringValue ?? "") &&
        data.endedAt?.timestampValue !== undefined),
  ],
];

function problems(data: Fields): string[] {
  return [
    ...fields.filter((field) => !(field in data)).map((field) => `missing ${field}`),
    ...Object.keys(data)
      .filter((field) => !fields.includes(field))
      .map((field) => `extra ${field}`),
    ...checks.filter(([, check]) => !check(data)).map(([name]) => `not: ${name}`),
  ];
}

async function readPage(pageToken: string): Promise<Page> {
  const url = `${base}?pageSize=300${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ""}`;
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!response.ok) throw new Error(`${response.status} ${await response.text()}`);
  return (await response.json()) as Page;
}

async function readAll(pageToken = ""): Promise<NonNullable<Page["documents"]>> {
  const page = await readPage(pageToken);
  const rest = page.nextPageToken ? await readAll(page.nextPageToken) : [];
  return [...(page.documents ?? []), ...rest];
}

const documents = await readAll();
const rejected = documents
  .map((document) => ({ document, found: problems(document.fields ?? {}) }))
  .filter(({ found }) => found.length > 0);
const counts = new Map<string, number>();
const lines = rejected.map(({ document, found }) => {
  for (const problem of found) counts.set(problem, (counts.get(problem) ?? 0) + 1);
  const updatedAt = document.fields?.updatedAt?.timestampValue ?? "-";
  return `${document.name.split("/").at(-1)}\t${updatedAt}\t${found.join(", ")}`;
});
const active = rejected.filter(({ document }) => isNull(document.fields?.endReason)).length;
process.stdout.write(
  [
    ...lines,
    "",
    `${projectId}: ${documents.length} sessions, ${rejected.length} would be rejected on update (${active} active)`,
    ...[...counts].map(([problem, count]) => `  ${count}\t${problem}`),
    "",
  ].join("\n")
);

// Top-level await needs a module.
export {};
