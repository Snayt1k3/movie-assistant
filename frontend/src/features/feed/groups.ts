import type { FeedItem } from "../../api/types";
import { dayIn } from "../../dates";

export type EventItem = Exclude<FeedItem, { kind: "reviewed" }>;
type ReviewItem = Extract<FeedItem, { kind: "reviewed" }>;

// Рецензия стоит отдельно; остальные действия одного человека подряд — один блок
export type Block =
  { kind: "review"; item: ReviewItem } | { kind: "events"; items: [EventItem, ...EventItem[]] };

export type Day = { day: string; blocks: Block[] };

// items — новые первыми
export function groupByDay(items: FeedItem[], timeZone: string): Day[] {
  const days: Day[] = [];
  for (const item of items) {
    const day = dayIn(new Date(item.created_at), timeZone);
    let current = days.at(-1);
    if (current?.day !== day) {
      current = { day, blocks: [] };
      days.push(current);
    }
    const last = current.blocks.at(-1);
    if (item.kind === "reviewed") {
      current.blocks.push({ kind: "review", item });
    } else if (last?.kind === "events" && last.items[0].actor.id === item.actor.id) {
      last.items.push(item);
    } else {
      current.blocks.push({ kind: "events", items: [item] });
    }
  }
  return days;
}
