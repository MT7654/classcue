const units =
  "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(
    " ",
  );
const tens = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
export function reference(value, field) {
  if (!value) return null;
  const raw = value
    .trim()
    .replace(field === "page" ? /^pages?\s+/i : /^(?:questions?|q)\s*/i, "")
    .split(/:\s/)[0];
  const match = raw.match(/^(\d+(?:[a-z]|\([a-z]\))?)(?:\s+on page.*)?$/i);
  if (match) return match[1];
  let total = 0,
    part = 0;
  for (const word of raw.toLowerCase().split(/[\s-]+/)) {
    if (units.includes(word)) part += units.indexOf(word);
    else if (tens.includes(word)) part += (tens.indexOf(word) + 2) * 10;
    else if (word === "hundred") part *= 100;
    else if (word === "thousand") {
      total += part * 1000;
      part = 0;
    } else if (word !== "and") return raw;
  }
  return String(total + part);
}
