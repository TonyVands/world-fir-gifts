import { describe, expect, it } from "vitest";
import { ESLint } from "eslint";

// Регрессия v18.2–18.6: useState после «if (!isOpen) return null» в мастерской
// ронял всё приложение (React #310) при нажатии «Создать шар».
// SSR-смоук этого не ловит (там модалки закрыты), поэтому проверяем правила хуков статически.
describe("Правила хуков React", () => {
  it("нет условных вызовов хуков и необъявленных имён", async () => {
    const eslint = new ESLint({
      useEslintrc: false,
      overrideConfig: {
        parserOptions: { ecmaVersion: 2022, sourceType: "module", ecmaFeatures: { jsx: true } },
        env: { browser: true, es2022: true },
        plugins: ["react-hooks"],
        rules: { "react-hooks/rules-of-hooks": "error", "no-undef": "error" },
      },
    });
    const results = await eslint.lintFiles(["src/**/*.js", "src/**/*.jsx"]);
    const problems = results.flatMap((r) =>
      r.messages.filter((m) => m.severity === 2).map((m) => `${r.filePath.split("/src/")[1]}:${m.line} ${m.message}`)
    );
    expect(problems).toEqual([]);
  }, 60000);
});
