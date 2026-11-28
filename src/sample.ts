import type { Lesson, Op } from "./model";
export const words = [
  "Think of the puddle after the rain. Water at the surface changes into water vapour. That’s evaporation.",
  "Try question one with your partner now. You have two minutes.",
  "For homework, do questions two and three on page thirty-two. For question three explain why the puddle disappears.",
  "One change. Question two is optional. Only question three is due Friday.",
  "Bring a ruler next lesson.",
];
export function sampleOps(n: number, l: Lesson): Op[][] {
  return [
    [
      {
        kind: "teach",
        task: "Evaporation",
        concept: "Water at the surface of a puddle changes into water vapour.",
      },
    ],
    [],
    [
      {
        kind: "assign",
        task: "Do question 2",
        question: "2",
        page: "32",
        requirement: "required",
      },
      {
        kind: "assign",
        task: "Explain why the puddle disappears",
        question: "3",
        page: "32",
        requirement: "required",
        concept: l.concepts[0]?.id,
      },
    ],
    [
      { kind: "patch", target: l.items[0]?.id, requirement: "optional" },
      { kind: "patch", target: l.items[1]?.id, due: "Friday" },
    ],
    [
      {
        kind: "assign",
        task: "Bring a ruler",
        requirement: "material",
        due: "next lesson",
      },
    ],
  ].slice(n, n + 1) as Op[][];
}
