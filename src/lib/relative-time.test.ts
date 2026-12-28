import { describe, expect, it } from "vitest";
import { formatRelativeTime } from "./relative-time";

describe("formatRelativeTime", () => {
  const now = Date.parse("2026-12-28T12:00:00.000Z");

  it.each([
    ["2026-12-28T11:59:30.000Z", "agora"],
    ["2026-12-28T12:00:05.000Z", "agora"], // relógio do servidor adiantado
    ["2026-12-28T11:55:00.000Z", "há 5 minutos"],
    ["2026-12-28T10:00:00.000Z", "há 2 horas"],
    ["2026-12-27T11:00:00.000Z", "ontem"],
  ])("%s → %s", (iso, expected) => {
    expect(formatRelativeTime(iso, now)).toBe(expected);
  });
});
