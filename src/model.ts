export type Fields =
  | "task"
  | "page"
  | "question"
  | "requirement"
  | "due"
  | "concept";
export interface Op extends Partial<Record<Fields, string | null>> {
  kind: "teach" | "assign" | "patch" | "clarify";
  target?: string | null;
}
export interface Item extends Partial<Record<Fields, string | null>> {
  id: string;
  instruction: string;
  done: boolean;
  source: Partial<Record<Fields, string>>;
  changes: string[];
  manual: string[];
}
export interface Segment {
  id: string;
  start: number;
  end: number;
  text: string;
  status: "pending" | "done" | "failed";
  error?: string;
  readyOps?: Op[];
}
export interface Concept {
  id: string;
  title: string;
  explanation: string;
  segment: string;
}
export interface Lesson {
  id: string;
  subject: string;
  started: number;
  sample: boolean;
  state: "live" | "saved" | "interrupted";
  segments: Segment[];
  items: Item[];
  concepts: Concept[];
  notes: { message: string; source: string }[];
  history: {
    id: string;
    field: string;
    old: string | null;
    value: string | null;
    source: string;
  }[];
  gaps: { time: number; reason: string }[];
  opened?: string;
}
export function newLesson(subject: string, sample = false): Lesson {
  return {
    id: crypto.randomUUID(),
    subject: subject.trim() || "Untitled lesson",
    started: Date.now(),
    sample,
    state: "live",
    segments: [],
    items: [],
    concepts: [],
    notes: [],
    history: [],
    gaps: [],
  };
}
const fields: Fields[] = [
  "task",
  "page",
  "question",
  "requirement",
  "due",
  "concept",
];
export function apply(lesson: Lesson, s: Segment, ops: Op[]) {
  const canonical = lesson.segments.find((segment) => segment.id === s.id);
  if (!canonical || canonical.status === "done") return;
  canonical.readyOps = ops;
  // Commit only the contiguous prefix so network order cannot overwrite spoken order.
  for (const pending of lesson.segments) {
    if (pending.status === "done") continue;
    if (!pending.readyOps) break;
    applyInOrder(lesson, pending, pending.readyOps);
    delete pending.readyOps;
  }
}
function applyInOrder(lesson: Lesson, s: Segment, ops: Op[]) {
  for (const [index, o] of ops.entries()) {
    if (o.kind === "teach") {
      lesson.concepts.push({
        id: s.id + "-c" + index,
        title: o.task!,
        explanation: o.concept ?? "",
        segment: s.id,
      });
      continue;
    }
    if (o.kind === "clarify") {
      lesson.notes.push({
        message: o.task || "Check with teacher",
        source: s.id,
      });
      continue;
    }
    let item = lesson.items.find((i) => i.id === o.target);
    if (o.kind === "assign") {
      item = lesson.items.find((i) =>
        o.question
          ? i.question === o.question && i.page === o.page
          : i.task?.toLowerCase() === o.task?.toLowerCase() &&
            i.page === o.page,
      );
      if (item) continue;
      item = {
        id: s.id + "-i" + index,
        done: false,
        instruction: s.id,
        source: {},
        manual: [],
        changes: [],
        requirement: "required",
      };
      lesson.items.push(item);
    }
    if (!item) continue;
    for (const f of fields) {
      if (o[f] == null || (item[f] === o[f] && item.source[f])) continue;
      lesson.history.push({
        id: item.id,
        field: f,
        old: item[f] ?? null,
        value: o[f]!,
        source: s.id,
      });
      item[f] = o[f];
      item.source[f] = s.id;
      if (o.kind === "patch" && !item.changes.includes(s.id))
        item.changes.push(s.id);
    }
  }
  s.status = "done";
  delete s.error;
}
export const outstanding = (l: Lesson) =>
  l.items.filter((i) => i.requirement === "required" && !i.done).length;
