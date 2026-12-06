import { describe, expect, it } from "vitest";
import { mergeChat, nickColor } from "../src/ui/WorldChat.jsx";

const m = (id, t, extra = {}) => ({ id, created_at: `2026-12-02T10:0${t}:00Z`, status: "visible", ...extra });

describe("Всемирный чат", () => {
  it("склеивает по id, сортирует по времени и убирает удалённые", () => {
    const prev = [m("a", 1), m("b", 2, { status: "pending" })];
    const next = mergeChat(prev, [m("b", 2), m("c", 3)], ["a"]);
    expect(next.map((x) => x.id)).toEqual(["b", "c"]);
    expect(next[0].status).toBe("visible"); // «проверяется» → опубликовано
  });

  it("цвет ника устойчив для одного автора", () => {
    expect(nickColor("abc")).toBe(nickColor("abc"));
    expect(nickColor("abc")).toMatch(/^#[0-9a-f]{6}$/);
  });
});
