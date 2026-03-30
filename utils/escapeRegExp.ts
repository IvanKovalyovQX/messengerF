export function findTriggerInText(
  triggers: string[],
  messageText: string,
): string | null {
  if (!triggers || triggers.length === 0) return null;

  const sortedTriggers = [...triggers]
    .filter((t) => t.trim().length > 0)
    .sort((a, b) => b.length - a.length);

  const pattern = sortedTriggers
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) // escape regex
    .join("|");

  const regex = new RegExp(`(${pattern})`, "iu");

  const match = messageText.match(regex);

  return match ? match[0] : null;
}
