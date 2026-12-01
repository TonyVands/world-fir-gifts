import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchGreetingCatalog, fetchGreetings, sendGreeting } from "../api.js";
import { onGreetings } from "../lib/greetingBus.js";
import { glassPanel } from "./styles.js";

// «Волна поздравлений»: готовые фразы на 10 языках из городов мира + полуночная
// волна по часовым поясам. Свободного текста нет — модерировать нечего.

const MAX_ITEMS = 60;
const LS_CITY = "wfg_wave_city";
const LS_LANG = "wfg_wave_lang";

// Город по умолчанию для часового пояса браузера (дальше — выбор человека)
const CITY_BY_UTC = {
  14: "Киритимати", 13: "Окленд", 12: "Петропавловск-Камчатский", 11: "Магадан", 10: "Владивосток",
  9: "Якутск", 8: "Иркутск", 7: "Новосибирск", 6: "Омск", 5: "Екатеринбург", 5.5: "Дели", 4: "Самара",
  3: "Москва", 2: "Калининград", 1: "Берлин", 0: "Лондон", "-3": "Буэнос-Айрес", "-5": "Нью-Йорк",
  "-6": "Чикаго", "-8": "Лос-Анджелес", "-9": "Анкоридж", "-10": "Гонолулу",
};

function readLS(key) {
  try {
    return localStorage.getItem(key) || "";
  } catch {
    return "";
  }
}

function writeLS(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* приватный режим */
  }
}

export function utcLabel(utc) {
  if (utc === 0) return "UTC";
  const sign = utc > 0 ? "+" : "−";
  const abs = Math.abs(utc);
  const h = Math.floor(abs);
  const m = Math.round((abs - h) * 60);
  return `UTC${sign}${h}${m ? `:${String(m).padStart(2, "0")}` : ""}`;
}

// Города пояса: сначала «столица» пояса, потом по алфавиту
export function citiesForUtc(cities, utc) {
  const lead = CITY_BY_UTC[utc] ?? CITY_BY_UTC[String(utc)];
  const names = cities.filter((c) => c.utc === utc).map((c) => c.name);
  return names.sort((a, b) => (a === lead ? -1 : b === lead ? 1 : a.localeCompare(b, "ru")));
}

export function midnightText(cities, utc) {
  const names = citiesForUtc(cities, utc);
  if (!names.length) return `Новый год пришёл в пояс ${utcLabel(utc)}`;
  const head = names.slice(0, 3).join(", ");
  const rest = names.length - 3;
  return `Новый год пришёл: ${head}${rest > 0 ? ` и ещё ${rest}` : ""}`;
}

// Ближайшая полночь в ближайшие 24 часа (для строки «следующая полночь…»)
export function nextMidnight(cities, seasonYear, nowMs = Date.now()) {
  if (!cities?.length || !seasonYear) return null;
  const newYearUtc = Date.UTC(seasonYear + 1, 0, 1);
  const offsets = [...new Set(cities.map((c) => c.utc))].sort((a, b) => b - a);
  for (const utc of offsets) {
    const at = newYearUtc - utc * 3600 * 1000;
    if (at > nowMs && at - nowMs < 24 * 3600 * 1000) return { utc, at };
  }
  return null;
}

function mergeItems(prev, incoming) {
  const seen = new Set(prev.map((i) => i.id));
  const next = [...prev];
  for (const it of incoming) if (!seen.has(it.id)) next.push(it);
  next.sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
  return next.slice(-MAX_ITEMS);
}

function timeOf(iso) {
  try {
    return new Date(iso).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export function plural(n, one, few, many) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

function fmtLeft(ms) {
  const min = Math.max(1, Math.round(ms / 60000));
  if (min < 60) return `${min} мин`;
  const h = Math.floor(min / 60);
  return `${h} ч ${min % 60} мин`;
}

function phraseText(catalog, item, lang) {
  return catalog?.phrases?.[item.phrase]?.[lang || item.lang] || "";
}

function FeedItem({ item, catalog }) {
  if (item.kind === "midnight") {
    return (
      <li className="rounded-2xl px-3 py-2 bg-amber-300/10 border border-amber-300/25">
        <div className="text-amber-100 text-[13px] leading-snug">
          <span className="mr-1.5">🕛</span>
          {catalog ? midnightText(catalog.cities, item.utc) : `Новый год пришёл в пояс ${utcLabel(item.utc)}`}
        </div>
        <div className="text-[11px] text-amber-200/60 mt-0.5">
          {utcLabel(item.utc)} · {timeOf(item.created_at)}
        </div>
      </li>
    );
  }
  const text = phraseText(catalog, item);
  const ru = item.lang !== "ru" ? phraseText(catalog, item, "ru") : "";
  return (
    <li className="flex gap-2.5 items-start px-1">
      <span className="text-xl leading-none mt-0.5" aria-hidden="true">
        {item.emoji}
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-slate-50 text-[14px] leading-snug break-words" lang={item.lang}>
          {text || "…"}
          {item.count > 1 && <span className="ml-1.5 text-amber-300 text-xs font-semibold">×{item.count}</span>}
        </div>
        {ru && <div className="text-[11px] text-slate-400 leading-snug">{ru}</div>}
        <div className="text-[11px] text-slate-400/80 mt-0.5 truncate">
          {item.city} → {item.to_city || "всему миру 🌍"} · {timeOf(item.created_at)}
        </div>
      </div>
    </li>
  );
}

function CitySelect({ id, value, onChange, cities, includeWorld, label }) {
  const groups = useMemo(() => {
    const map = new Map();
    for (const c of cities || []) {
      if (!map.has(c.utc)) map.set(c.utc, []);
      map.get(c.utc).push(c.name);
    }
    return [...map.entries()];
  }, [cities]);
  return (
    <label className="flex flex-col gap-0.5 min-w-0" htmlFor={id}>
      <span className="text-[10px] uppercase tracking-wide text-slate-400">{label}</span>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl bg-white/5 border border-white/10 text-slate-100 text-[12px] px-1.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-amber-300/50"
      >
        {includeWorld ? <option value="">🌍 Всему миру</option> : <option value="">Город…</option>}
        {groups.map(([utc, names]) => (
          <optgroup key={utc} label={utcLabel(utc)}>
            {names.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}

export default function GreetingWave({ raised = false }) {
  const [open, setOpen] = useState(false);
  const [catalog, setCatalog] = useState(null);
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [seasonYear, setSeasonYear] = useState(null);
  const [unread, setUnread] = useState(0);
  const [phrase, setPhrase] = useState("happy_ny");
  const [lang, setLang] = useState(() => readLS(LS_LANG) || "ru");
  const [emoji, setEmoji] = useState("🎄");
  const [city, setCity] = useState(() => readLS(LS_CITY));
  const [toCity, setToCity] = useState("");
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState("");
  const listRef = useRef(null);
  const openRef = useRef(open);
  openRef.current = open;
  // города, уже учтённые в счётчике «N городов» (живые пакеты добавляют новые)
  const knownCitiesRef = useRef(new Set());

  const refresh = useCallback(async () => {
    try {
      const feed = await fetchGreetings();
      setItems((prev) => mergeItems(prev, feed.items || []));
      knownCitiesRef.current = new Set((feed.items || []).filter((i) => i.kind === "user").map((i) => i.city));
      setStats(feed.stats || null);
      setSeasonYear(feed.season_year || null);
    } catch {
      /* лента не критична: Ёлка работает и без неё */
    }
  }, []);

  useEffect(() => {
    refresh();
    fetchGreetingCatalog()
      .then((c) => {
        setCatalog(c);
        const langs = new Set(c.langs.map((l) => l.id));
        if (!readLS(LS_LANG)) {
          const nav = (typeof navigator !== "undefined" && navigator.language ? navigator.language : "ru").slice(0, 2);
          if (langs.has(nav)) setLang(nav);
        }
        if (!readLS(LS_CITY)) {
          const utc = -new Date().getTimezoneOffset() / 60;
          const guess = CITY_BY_UTC[utc] ?? CITY_BY_UTC[String(utc)];
          if (guess && c.cities.some((x) => x.name === guess)) setCity(guess);
        }
      })
      .catch(() => {});
    return onGreetings((payload) => {
      const incoming = payload?.items || [];
      if (!incoming.length) return;
      const userItems = incoming.filter((i) => i.kind === "user");
      const added = userItems.reduce((s, i) => s + (i.count || 1), 0) + (payload.more || 0);
      const known = knownCitiesRef.current;
      const fresh = [...new Set(userItems.map((i) => i.city))].filter((c) => !known.has(c));
      fresh.forEach((c) => known.add(c));
      setItems((prev) => mergeItems(prev, incoming));
      setStats((st) => (st ? { ...st, day_total: st.day_total + added, day_cities: st.day_cities + fresh.length } : st));
      if (!openRef.current) setUnread((u) => u + incoming.length);
    });
  }, [refresh]);

  // часы для кулдауна и «следующей полуночи»
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), cooldownUntil > Date.now() ? 1000 : 30000);
    return () => clearInterval(t);
  }, [cooldownUntil]);

  useEffect(() => {
    if (!open) return;
    setUnread(0);
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [open, items.length]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const leftS = Math.max(0, Math.ceil((cooldownUntil - now) / 1000));
  const paused = stats && stats.enabled === false;
  const canSend = Boolean(catalog && city && !sending && leftS === 0 && !paused);
  const latest = [...items].reverse().find(Boolean);
  const upcoming = useMemo(() => nextMidnight(catalog?.cities, seasonYear, now), [catalog, seasonYear, now]);

  const submit = async () => {
    if (!canSend) {
      if (!city) setNote("Выберите свой город");
      return;
    }
    setSending(true);
    setNote("");
    try {
      const res = await sendGreeting({ phrase, lang, emoji, city, to_city: toCity || null });
      writeLS(LS_CITY, city);
      writeLS(LS_LANG, lang);
      setCooldownUntil(Date.now() + (res.next_in_s || 20) * 1000);
      setNow(Date.now());
      setNote("Поздравление улетело 🌊 — через пару секунд оно появится в ленте");
      setTimeout(refresh, 3500); // если WebSocket не подключён — подтянем ленту сами
    } catch (err) {
      const msg = err?.message || "Не получилось отправить";
      const m = /через (\d+)/.exec(msg);
      if (err?.status === 429 && m) setCooldownUntil(Date.now() + Number(m[1]) * 1000);
      setNote(msg);
    } finally {
      setSending(false);
    }
  };

  const tickerText = latest
    ? latest.kind === "midnight"
      ? catalog
        ? midnightText(catalog.cities, latest.utc)
        : "Новый год идёт по планете"
      : `${latest.emoji} ${phraseText(catalog, latest) || "…"} — ${latest.city}`
    : "Поздравьте мир с Новым годом!";

  const bottom = raised ? "bottom-[178px] md:bottom-4" : "bottom-3 md:bottom-4";

  if (!open) {
    return (
      <div className={`fixed z-30 left-3 md:left-4 ${bottom} transition-[bottom] duration-300`}>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Волна поздравлений"
          className={`${glassPanel} relative md:hidden w-12 h-12 rounded-full flex items-center justify-center text-xl`}
        >
          🌊
          {unread > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-amber-300 text-slate-900 text-[11px] font-bold flex items-center justify-center">
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Волна поздравлений"
          className={`${glassPanel} hidden md:flex items-center gap-3 w-[340px] rounded-2xl px-3.5 py-2.5 text-left hover:bg-[#0b1428]/90`}
        >
          <span className="text-2xl" aria-hidden="true">
            🌊
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-semibold text-amber-100">
              Волна поздравлений
              {stats?.day_total ? <span className="ml-1.5 text-slate-400 font-normal">· {stats.day_total} за сутки</span> : null}
            </span>
            <span className="block text-[12px] text-slate-300 truncate">{tickerText}</span>
          </span>
          {unread > 0 && (
            <span className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-amber-300 text-slate-900 text-[11px] font-bold flex items-center justify-center">
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </button>
      </div>
    );
  }

  const chosenText = catalog?.phrases?.[phrase]?.[lang] || "";

  return (
    <>
      <div className="fixed inset-0 z-[44] md:hidden bg-slate-950/40" onClick={() => setOpen(false)} aria-hidden="true" />
      <section
        role="dialog"
        aria-label="Волна поздравлений"
        className={`${glassPanel} fixed z-[45] inset-x-2 bottom-2 max-h-[80vh] md:inset-x-auto md:left-4 md:bottom-4 md:w-[380px] md:max-h-[min(620px,calc(100vh-150px))] rounded-3xl flex flex-col overflow-hidden`}
      >
        <header className="flex items-start gap-2 px-4 pt-3.5 pb-2 border-b border-white/5">
          <div className="min-w-0 flex-1">
            <h2 className="font-serif text-lg text-amber-50 leading-tight">🌊 Волна поздравлений</h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {stats
                ? `${stats.day_total} ${plural(stats.day_total, "поздравление", "поздравления", "поздравлений")} за сутки · ${stats.day_cities} ${plural(stats.day_cities, "город", "города", "городов")}`
                : "Поздравления со всего мира"}
              {upcoming && (
                <>
                  {" · "}
                  <span className="text-amber-200/80">
                    полночь в {citiesForUtc(catalog.cities, upcoming.utc)[0] || utcLabel(upcoming.utc)} через {fmtLeft(upcoming.at - now)}
                  </span>
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Свернуть ленту"
            className="w-9 h-9 shrink-0 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 flex items-center justify-center"
          >
            ✕
          </button>
        </header>

        <ul ref={listRef} className="flex-1 min-h-[160px] overflow-y-auto px-3 py-3 space-y-3 overscroll-contain" aria-live="polite">
          {items.length === 0 && (
            <li className="text-center text-[13px] text-slate-400 py-6">
              Пока тихо. Станьте первым, кто поздравит мир! ✨
            </li>
          )}
          {items.map((it) => (
            <FeedItem key={it.id} item={it} catalog={catalog} />
          ))}
        </ul>

        <div className="border-t border-white/5 px-3 pt-2.5 pb-3 space-y-2 bg-black/10 shrink-0">
          {paused ? (
            <p className="text-[13px] text-amber-100 text-center py-2">Лента на минутку на паузе — загляните чуть позже 🎄</p>
          ) : (
            <>
              <div className="flex gap-1.5 overflow-x-auto pb-0.5 -mx-1 px-1 scrollbar-none" role="radiogroup" aria-label="Поздравление">
                {catalog &&
                  Object.entries(catalog.phrases).map(([id, texts]) => (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={phrase === id}
                      onClick={() => setPhrase(id)}
                      className={`shrink-0 whitespace-nowrap px-2.5 py-1.5 rounded-xl text-[12px] leading-tight border ${
                        phrase === id
                          ? "bg-amber-300 text-slate-900 border-amber-300"
                          : "bg-white/5 text-slate-200 border-white/10 hover:bg-white/10"
                      }`}
                    >
                      {texts.ru}
                    </button>
                  ))}
              </div>
              <div className="flex gap-1 overflow-x-auto -mx-1 px-1 scrollbar-none" role="radiogroup" aria-label="Значок">
                {(catalog?.emojis || []).map((e) => (
                  <button
                    key={e}
                    type="button"
                    role="radio"
                    aria-checked={emoji === e}
                    aria-label={`Значок ${e}`}
                    onClick={() => setEmoji(e)}
                    className={`w-8 h-8 shrink-0 rounded-lg text-base flex items-center justify-center ${
                      emoji === e ? "bg-amber-300/25 ring-2 ring-amber-300/70" : "bg-white/5 hover:bg-white/10"
                    }`}
                  >
                    {e}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-[0.8fr_1fr_1fr] gap-1.5">
                <label className="flex flex-col gap-0.5 min-w-0" htmlFor="wave-lang">
                  <span className="text-[10px] uppercase tracking-wide text-slate-400">Язык</span>
                  <select
                    id="wave-lang"
                    value={lang}
                    onChange={(e) => setLang(e.target.value)}
                    className="w-full rounded-xl bg-white/5 border border-white/10 text-slate-100 text-[12px] px-1.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-amber-300/50"
                  >
                    {(catalog?.langs || [{ id: "ru", label: "Русский" }]).map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </label>
                <CitySelect id="wave-city" label="Откуда" value={city} onChange={setCity} cities={catalog?.cities} />
                <CitySelect
                  id="wave-to"
                  label="Кому"
                  value={toCity}
                  onChange={setToCity}
                  cities={(catalog?.cities || []).filter((c) => c.name !== city)}
                  includeWorld
                />
              </div>
              <div className="text-[12px] text-slate-200 truncate" aria-label="Предпросмотр">
                <span className="mr-1">{emoji}</span>
                <span lang={lang}>{chosenText}</span>
                <span className="text-slate-400"> · {city || "ваш город"} → {toCity || "всему миру"}</span>
              </div>
              <button
                type="button"
                onClick={submit}
                disabled={!canSend && Boolean(city)}
                className="w-full h-11 rounded-2xl bg-amber-300 text-slate-900 font-semibold text-[15px] disabled:opacity-50 disabled:cursor-not-allowed hover:bg-amber-200"
              >
                {sending ? "Отправляем…" : leftS > 0 ? `Следующее — через ${leftS} с` : "Отправить волну 🌊"}
              </button>
              {note && <p className="text-[11px] text-amber-100/90 leading-snug text-center">{note}</p>}
            </>
          )}
        </div>
      </section>
    </>
  );
}
