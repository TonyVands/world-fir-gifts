import { describe, expect, it } from "vitest";
import { citiesForUtc, midnightText, nextMidnight, plural, utcLabel } from "../src/ui/GreetingWave.jsx";

const CITIES = [
  { name: "Киритимати", utc: 14 },
  { name: "Анапа", utc: 3 },
  { name: "Казань", utc: 3 },
  { name: "Москва", utc: 3 },
  { name: "Сочи", utc: 3 },
  { name: "Дели", utc: 5.5 },
  { name: "Гонолулу", utc: -10 },
];

describe("Волна поздравлений", () => {
  it("подписи поясов", () => {
    expect(utcLabel(3)).toBe("UTC+3");
    expect(utcLabel(5.5)).toBe("UTC+5:30");
    expect(utcLabel(-10)).toBe("UTC−10");
    expect(utcLabel(0)).toBe("UTC");
  });

  it("столица пояса первой, остальные по алфавиту", () => {
    expect(citiesForUtc(CITIES, 3)).toEqual(["Москва", "Анапа", "Казань", "Сочи"]);
    expect(midnightText(CITIES, 3)).toBe("Новый год пришёл: Москва, Анапа, Казань и ещё 1");
    expect(midnightText(CITIES, 7)).toBe("Новый год пришёл в пояс UTC+7");
  });

  it("ближайшая полночь в пределах суток", () => {
    const at = (h) => Date.UTC(2026, 11, 31, h, 30);
    expect(nextMidnight(CITIES, 2026, at(9))).toEqual({ utc: 14, at: Date.UTC(2026, 11, 31, 10) });
    expect(nextMidnight(CITIES, 2026, at(10))).toEqual({ utc: 5.5, at: Date.UTC(2026, 11, 31, 18, 30) });
    expect(nextMidnight(CITIES, 2026, Date.UTC(2026, 11, 1))).toBeNull();
    expect(nextMidnight(CITIES, 2026, Date.UTC(2027, 0, 1, 11))).toBeNull();
  });

  it("склонения", () => {
    expect(plural(1, "город", "города", "городов")).toBe("город");
    expect(plural(3, "город", "города", "городов")).toBe("города");
    expect(plural(11, "город", "города", "городов")).toBe("городов");
    expect(plural(22, "город", "города", "городов")).toBe("города");
  });
});

import { fromCity, localTime, relTime, zoneProgress, fmtLeft } from "../src/ui/GreetingWave.jsx";

describe("Волна 2.0: помощники", () => {
  it("линия полуночи", () => {
    const before = zoneProgress(CITIES, 2026, Date.UTC(2026, 11, 31, 9));
    expect(before.done).toBe(0);
    expect(before.next).toBe(14);
    expect(before.zones.map((z) => z.utc)).toEqual([14, 5.5, 3, -10]);
    const mid = zoneProgress(CITIES, 2026, Date.UTC(2026, 11, 31, 21, 1));
    expect(mid.done).toBe(3);
    expect(mid.next).toBe(-10);
    expect(mid.zones.find((z) => z.utc === 3).city).toBe("Москва");
    const after = zoneProgress(CITIES, 2026, Date.UTC(2027, 0, 1, 11));
    expect(after.done).toBe(4);
    expect(after.next).toBeNull();
  });

  it("«из …» и местное время", () => {
    expect(fromCity("Москва")).toBe("из Москвы");
    expect(fromCity("Анапа")).toBe("из города Анапа");
    expect(localTime(3, Date.UTC(2026, 11, 1, 11, 5))).toBe("14:05");
    expect(localTime(-10, Date.UTC(2026, 11, 1, 5, 0))).toBe("19:00");
  });

  it("относительное время и остаток", () => {
    const now = Date.UTC(2026, 11, 1, 12);
    expect(relTime(new Date(now - 10000).toISOString(), now)).toBe("только что");
    expect(relTime(new Date(now - 5 * 60000).toISOString(), now)).toBe("5 мин назад");
    expect(fmtLeft(30 * 24 * 3600 * 1000)).toBe("30 дней");
    expect(fmtLeft(90 * 60000)).toBe("1 ч 30 мин");
  });
});
