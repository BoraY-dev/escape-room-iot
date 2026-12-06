import { test } from "node:test";
import assert from "node:assert/strict";
import { eventCursor, formatDuration, mergeEvents } from "../src/game/format.js";

test("pozdě doručená událost posouvá cursor podle createdAt, ne occurredAt", () => {
  const events = [
    { id: "1", occurredAt: "2026-12-05T12:00:00Z", createdAt: "2026-12-05T12:00:00Z" },
    { id: "2", occurredAt: "2026-12-05T11:00:00Z", createdAt: "2026-12-05T12:01:00Z" },
  ];
  assert.equal(eventCursor(events), events[1].createdAt);
  assert.deepEqual(mergeEvents([], events).map((e) => e.id), ["1", "2"]);
  assert.equal(eventCursor([], events[1].createdAt), events[1].createdAt);
});

test("opakované načtení nevytváří duplicity; uchová jen posledních 50 záznamů", () => {
  const events = Array.from({ length: 60 }, (_, i) => ({ id: String(i), occurredAt: new Date(i * 1000).toISOString() }));
  const merged = mergeEvents(events, [events[59], events[58]]);
  assert.equal(merged.length, 50);
  assert.equal(merged[0].id, "59");
  assert.equal(merged.at(-1).id, "10");
});

test("čas nepadá pod nulu a podporuje limity nad hodinu", () => {
  assert.equal(formatDuration(-1), "00:00");
  assert.equal(formatDuration(61), "01:01");
  assert.equal(formatDuration(14400), "240:00");
});
