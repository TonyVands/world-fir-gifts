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
