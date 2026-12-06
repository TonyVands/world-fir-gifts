import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import {
  createDedMorozVoice,
  estimateDuration,
  normalizePhrases,
  pickPhrase,
  volumeForDistance,
} from "../src/lib/dedMorozVoice.js";

const manifest = JSON.parse(readFileSync(new URL("../public/voice/ded-moroz/manifest.json", import.meta.url), "utf8"));

const memStorage = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};
const jsonFetch = (data, type = "application/json") =>
  vi.fn(async () => ({ ok: true, headers: { get: () => type }, json: async () => data }));

describe("манифест поздравлений", () => {
  it("каждая фраза валидна, надписи влезают в облачко, id уникальны", () => {
    const list = normalizePhrases(manifest);
    expect(list.length).toBeGreaterThanOrEqual(15);
    expect(new Set(list.map((p) => p.id)).size).toBe(list.length);
    for (const p of list) {
      expect(p.bubble.length).toBeLessThanOrEqual(24);
      expect(p.text.length).toBeGreaterThan(10);
    }
    const kinds = ["man", "woman", "child", "hoodie-teen", "elderly-man", "elderly-woman", "android"];
    for (const p of list) for (const k of p.for || []) expect(kinds).toContain(k);
  });
});

describe("голос Деда Мороза", () => {
  it("громкость: рядом полная, далеко тишина, монотонно убывает", () => {
    expect(volumeForDistance(10)).toBe(1);
    expect(volumeForDistance(80)).toBe(0);
    expect(volumeForDistance(Infinity)).toBe(0);
    expect(volumeForDistance(30)).toBeGreaterThan(volumeForDistance(45));
  });

  it("длительность по числу слов", () => {
    expect(estimateDuration("С Новым годом")).toBeGreaterThanOrEqual(2);
    expect(estimateDuration("раз ".repeat(26))).toBeCloseTo(10.6, 1);
  });

  it("файлы только безопасные имена из той же папки", () => {
    const [a, b, c] = normalizePhrases({
      phrases: [
        { id: 1, text: "раз", file: "dm-01.mp3?v=ab12" },
        { id: 2, text: "два", file: "../secret.mp3" },
        { id: 3, text: "три", file: "https://evil/x.mp3" },
      ],
    });
    expect(a.file).toBe("dm-01.mp3?v=ab12");
    expect(b.file).toBeNull();
    expect(c.file).toBeNull();
  });

  it("не повторяет недавние фразы и учитывает, кто подошёл", () => {
    const list = normalizePhrases(manifest);
    const forChild = list.filter((p) => p.for?.includes("child"));
    let seq = 0;
    const rnd = () => ((seq = (seq * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 50; i++) {
      const p = pickPhrase(list, "android", [], rnd);
      expect(!p.for || p.for.includes("android")).toBe(true);
    }
    const recent = forChild.slice(0, 2).map((p) => p.id);
    for (let i = 0; i < 30; i++) expect(recent).not.toContain(pickPhrase(list, "child", recent, rnd).id);
  });

  it("без звука до клика и при выключении; надпись и пауза есть всегда", async () => {
    const play = vi.fn(() => Promise.resolve());
    const created = [];
    globalThis.Audio = class {
      constructor(src) {
        this.src = src;
        this.volume = 1;
        created.push(this);
      }
      play() {
        return play();
      }
      pause() {}
      addEventListener() {}
    };
    const voice = createDedMorozVoice({
      storage: memStorage(),
      fetchImpl: jsonFetch({ phrases: [{ id: "a", bubble: "Привет!", text: "Привет, дружок", file: "dm-a.mp3", duration: 3.2 }] }),
    });
    await voice.ready;
    voice.setDistance(15);
    expect(voice.greet("man")).toEqual({ bubble: "Привет!", duration: 3.2 });
    expect(play).not.toHaveBeenCalled(); // ещё не было клика

    voice.unlock();
    voice.greet("man");
    expect(play).toHaveBeenCalledTimes(1);
    expect(created.at(-1).src).toBe("/voice/ded-moroz/dm-a.mp3");

    voice.setDistance(200); // камера ушла наверх — тише до нуля, новая фраза не звучит
    expect(created.at(-1).volume).toBe(0);
    voice.greet("man");
    expect(play).toHaveBeenCalledTimes(1);

    voice.setDistance(15);
    voice.setEnabled(false);
    expect(voice.greet("man").bubble).toBe("Привет!");
    expect(play).toHaveBeenCalledTimes(1);
    delete globalThis.Audio;
  });

  it("выключатель запоминается", () => {
    const storage = memStorage();
    const a = createDedMorozVoice({ storage, fetchImpl: jsonFetch({ phrases: [] }) });
    const seen = [];
    a.subscribe((v) => seen.push(v));
    a.setEnabled(false);
    expect(seen).toEqual([false]);
    expect(createDedMorozVoice({ storage, fetchImpl: jsonFetch({ phrases: [] }) }).isEnabled()).toBe(false);
  });

  it("если вместо манифеста пришла страница сайта — молчит, сцена говорит своими фразами", async () => {
    const voice = createDedMorozVoice({ storage: memStorage(), fetchImpl: jsonFetch("<html>", "text/html") });
    await voice.ready;
    expect(voice.count).toBe(0);
    expect(voice.greet("man")).toBeNull();
  });
});
