import test from "node:test";
import assert from "node:assert/strict";
import { newLesson, apply, outstanding } from "../src/model.ts";
import { validate } from "../server/api.mjs";
import { reference } from "../server/normalize.mjs";
const segment = (id, n) => ({
  id,
  start: n,
  end: n + 1,
  text: id,
  status: "pending",
});
test("ordered commits, duplicate final delivery, field provenance and retained student progress", () => {
  const lesson = newLesson("Geography");
  const [first, older, newer] = ["first", "older", "newer"].map(segment);
  lesson.segments.push(first, older, newer);
  apply(lesson, first, [
    {
      kind: "assign",
      task: "Map the coast",
      requirement: "required",
      page: "17",
      due: "Monday",
    },
  ]);
  const item = lesson.items[0];
  item.done = true;
  const correction = { kind: "patch", target: item.id, page: "71" };
  apply(lesson, newer, [correction]);
  assert.equal(item.page, "17");
  apply(lesson, older, [{ ...correction, page: "70" }]);
  apply(lesson, { ...first, status: "pending" }, [
    { kind: "assign", task: "Duplicate event" },
  ]);
  apply(lesson, { ...newer, status: "pending" }, [correction]);
  assert.equal(lesson.items.length, 1);
  assert.equal(item.page, "71");
  assert.equal(item.source.page, "newer");
  assert.equal(item.due, "Monday");
  assert.equal(item.source.due, "first");
  assert.equal(item.done, true);
  assert.equal(outstanding(lesson), 0);
  assert.deepEqual(item.changes, ["older", "newer"]);
});
test("uncertain target remains a playable clarification and preserves both prior deadlines", () => {
  const l = newLesson("Art");
  const a = segment("A", 0),
    b = segment("B", 1);
  l.segments.push(a, b);
  apply(
    l,
    a,
    ["Mural", "Sketch"].map((task) => ({
      kind: "assign",
      task,
      due: "Monday",
    })),
  );
  const ops = validate(
    [{ kind: "clarify", target: null, task: "Which project is due Thursday?" }],
    l.items,
    [],
    "Actually that one is due Thursday.",
  );
  apply(l, b, ops);
  assert.deepEqual(
    l.items.map((i) => i.due),
    ["Monday", "Monday"],
  );
  assert.equal(l.notes[0].source, "B");
  assert.equal(l.items[0].concept, undefined);
});
test("validate spoken references, literal timing, ungrounded dates and unknown targets", () => {
  assert.equal(
    reference("Question 14: describe the diagram", "question"),
    "14",
  );
  assert.equal(reference("one hundred and seventy-two", "page"), "172");
  const l = newLesson("Music");
  const op = { kind: "assign", task: "Play the scale", due: "Friday" };
  assert.equal(
    validate([op], [], [], "Play the scale for homework.")[0].due,
    null,
  );
  assert.equal(
    validate(
      [{ kind: "patch", target: "unknown", due: "Friday" }],
      l.items,
      [],
      "Friday",
    )[0].kind, "clarify",
  );
});

test('an unresolvable spoken correction keeps its evidence without blocking another assignment', () => {
  const ops = validate([
    { kind: 'patch', target: 'unheard-item', due: 'Friday' },
    { kind: 'assign', task: 'Bring a workbook', requirement: 'material', due: 'next lesson' }
  ], [], [], 'That one is due Friday. Bring a workbook next lesson.');
  assert.equal(ops[0].kind, 'clarify');
  assert.equal(ops[0].target, null);
  assert.equal(ops[1].kind, 'assign');
  assert.equal(ops[1].due, 'next lesson');
});
