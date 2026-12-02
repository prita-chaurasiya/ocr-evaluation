/**
 * Pure presentation helper for formatting verbatim student answers into readable
 * sub-question cards and bullet points without altering any original wording.
 */

export function parseSubAnswers(rawText, parentQNum) {
  if (!rawText || !rawText.trim()) return [];

  const text = rawText.trim();
  // Match bracketed tags like [1(i)], [1(a)], [10 A] anywhere in text,
  // or line-start sub-labels like 1(i), (i), A., i)
  const tagRegex = /(?:^|\s)\[([^\]]+)\]\s+|(?:^|\n)\s*((?:\d+\s*\([a-zA-Z0-9]+\)|\([ivxIVX]+\)|[ivxIVX]+\)|[A-Z]\.))\s+/g;

  const matches = [];
  let m;
  while ((m = tagRegex.exec(text)) !== null) {
    const label = (m[1] || m[2] || '').trim();
    matches.push({
      label,
      startIndex: m.index,
      contentStart: m.index + m[0].length,
    });
  }

  if (matches.length <= 1) {
    return [
      {
        label: `Q${parentQNum}`,
        content: text,
      },
    ];
  }

  const sections = [];
  for (let i = 0; i < matches.length; i++) {
    const curr = matches[i];
    const nextStart = i + 1 < matches.length ? matches[i + 1].startIndex : text.length;
    const content = text.slice(curr.contentStart, nextStart).trim();
    if (content) {
      const displayLabel = curr.label.toLowerCase().startsWith('q')
        ? curr.label
        : `Q${curr.label}`;
      sections.push({
        label: displayLabel,
        content,
      });
    }
  }

  return sections.length > 0 ? sections : [{ label: `Q${parentQNum}`, content: text }];
}

export function splitReadableLines(content) {
  if (!content) return [];
  return content
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}
