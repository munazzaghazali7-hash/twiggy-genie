export type AssistantTextBlock =
  | { type: 'restaurant'; name: string; cuisine: string; eta: string; raw: string }
  | { type: 'dish'; name: string; price: string; spice: string; raw: string }
  | { type: 'text'; text: string };

const restaurantHeader = /^(.+?) · (.+?) · ETA (\d+) min$/;
const dishRow = /^(.+?) · ₹([\d,]+(?:\.\d+)?) · spice ([1-5])\/5$/;

export function splitAssistantText(text: string, isStreaming = false): AssistantTextBlock[] {
  if (!text) return [];

  const blocks: AssistantTextBlock[] = [];
  let cursor = 0;

  while (cursor < text.length) {
    const newlineIndex = text.indexOf('\n', cursor);
    const lineEnd = newlineIndex === -1 ? text.length : newlineIndex + 1;
    const raw = text.slice(cursor, lineEnd);
    const line = raw.replace(/\r?\n$/, '');
    const isCompleteLine = newlineIndex !== -1;
    cursor = lineEnd;

    if (isStreaming && !isCompleteLine) {
      blocks.push({ type: 'text', text: raw });
      continue;
    }

    const header = restaurantHeader.exec(line);
    if (header) {
      blocks.push({ type: 'restaurant', name: header[1], cuisine: header[2], eta: header[3], raw });
      continue;
    }

    const dish = dishRow.exec(line);
    if (dish) {
      blocks.push({ type: 'dish', name: dish[1], price: dish[2], spice: dish[3], raw });
      continue;
    }

    blocks.push({ type: 'text', text: raw });
  }

  return blocks;
}
