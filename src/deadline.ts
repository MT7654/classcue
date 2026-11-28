const correctionPattern =
  /^(?:actually[ ,]+)?(?:for[ ,]+)?(?:(?:page (?:32|thirty[- ]two)[ ,]+)?question (2|3|two|three)(?:[ ,]+on page (?:32|thirty[- ]two))?|(?:the )?homework) (?:is |will be |is now |will now be )?due(?: on)? (monday|tuesday|wednesday|thursday|friday|saturday|sunday)[.!?]*$/i;

export function parseDeadlineCorrection(announcement: string) {
  const match = correctionPattern.exec(announcement.trim().replace(/\s+/g, ' '));
  if (!match) return undefined;

  const [, question, day] = match;
  const questions = question
    ? [question === '2' || question.toLowerCase() === 'two' ? 2 : 3]
    : [2, 3];
  return { questions, deadline: day[0].toUpperCase() + day.slice(1).toLowerCase() };
}
