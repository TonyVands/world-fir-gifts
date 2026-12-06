import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchGreetingCatalog, fetchGreetings, sendGreeting } from "../api.js";
import { onChat, onGreetings } from "../lib/greetingBus.js";
import WorldChat from "./WorldChat.jsx";

// «Волна поздравлений» 2.0
// Лента открыток со всего мира + «линия полуночи» по часовым поясам.
// Только готовые фразы: свободного текста нет, модерировать нечего.

const MAX_ITEMS = 60;
const LS_CITY = "wfg_wave_city";
const LS_LANG = "wfg_wave_lang";
const LS_LAST = "wfg_wave_last";

// Город по умолчанию для часового пояса (и «лицо» пояса на линии полуночи)
const CITY_BY_UTC = {
  14: "Киритимати", 13: "Окленд", 12: "Петропавловск-Камчатский", 11: "Магадан", 10: "Владивосток",
  9: "Якутск", 8: "Иркутск", 7: "Новосибирск", 6: "Омск", 5: "Екатеринбург", 5.5: "Дели", 4: "Самара",
  3: "Москва", 2: "Калининград", 1: "Берлин", 0: "Лондон", "-3": "Буэнос-Айрес", "-5": "Нью-Йорк",
  "-6": "Чикаго", "-8": "Лос-Анджелес", "-9": "Анкоридж", "-10": "Гонолулу",
};

// Падежи для «из …» по самым частым городам; остальные — «из города Х»
const FROM_FORMS = {
  Москва: "Москвы", "Санкт-Петербург": "Санкт-Петербурга", Казань: "Казани", Новосибирск: "Новосибирска",
  Екатеринбург: "Екатеринбурга", Владивосток: "Владивостока", Самара: "Самары", Омск: "Омска",
  Красноярск: "Красноярска", Иркутск: "Иркутска", Якутск: "Якутска", Калининград: "Калининграда",
  Сочи: "Сочи", Уфа: "Уфы", Пермь: "Перми", Тюмень: "Тюмени", Хабаровск: "Хабаровска", Минск: "Минска",
  "Нижний Новгород": "Нижнего Новгорода", "Ростов-на-Дону": "Ростова-на-Дону", Краснодар: "Краснодара",
  Воронеж: "Воронежа", Челябинск: "Челябинска", Магадан: "Магадана", Ярославль: "Ярославля",
};

const readLS = (key) => {
  try {
    return localStorage.getItem(key) || "";
  } catch {
    return "";
  }
};
const writeLS = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* приватный режим */
  }
};

// ---------- чистые помощники (покрыты тестами) ----------
export function utcLabel(utc) {
  if (utc === 0) return "UTC";
  const sign = utc > 0 ? "+" : "−";
  const abs = Math.abs(utc);
  const h = Math.floor(abs);
  const m = Math.round((abs - h) * 60);
  return `UTC${sign}${h}${m ? `:${String(m).padStart(2, "0")}` : ""}`;
}

export function citiesForUtc(cities, utc) {
  const lead = CITY_BY_UTC[utc] ?? CITY_BY_UTC[String(utc)];
  const names = cities.filter((c) => c.utc === utc).map((c) => c.name);
  return names.sort((a, b) => (a === lead ? -1 : b === lead ? 1 : a.localeCompare(b, "ru")));
}

export function midnightText(cities, utc) {
  const names = citiesForUtc(cities, utc);
  if (!names.length) return `Новый год пришёл в пояс ${utcLabel(utc)}`;
  const rest = names.length - 3;
  return `Новый год пришёл: ${names.slice(0, 3).join(", ")}${rest > 0 ? ` и ещё ${rest}` : ""}`;
}

export function midnightAt(seasonYear, utc) {
  return Date.UTC(seasonYear + 1, 0, 1) - utc * 3600 * 1000;
}

export function nextMidnight(cities, seasonYear, nowMs = Date.now()) {
  if (!cities?.length || !seasonYear) return null;
  const offsets = [...new Set(cities.map((c) => c.utc))].sort((a, b) => b - a);
  for (const utc of offsets) {
    const at = midnightAt(seasonYear, utc);
    if (at > nowMs && at - nowMs < 24 * 3600 * 1000) return { utc, at };
  }
  return null;
}

// Линия полуночи: пояса по ходу Нового года, какие уже встретили, какой следующий
export function zoneProgress(cities, seasonYear, nowMs = Date.now()) {
  if (!cities?.length || !seasonYear) return { zones: [], done: 0, next: null };
  const offsets = [...new Set(cities.map((c) => c.utc))].sort((a, b) => b - a);
  let next = null;
  const zones = offsets.map((utc) => {
    const at = midnightAt(seasonYear, utc);
    const passed = nowMs >= at;
    if (!passed && next === null) next = utc;
    return { utc, at, passed, city: citiesForUtc(cities, utc)[0] || utcLabel(utc) };
  });
  return { zones, done: zones.filter((z) => z.passed).length, next };
}

export function plural(n, one, few, many) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

export function fromCity(city) {
  if (!city) return "";
  return FROM_FORMS[city] ? `из ${FROM_FORMS[city]}` : `из города ${city}`;
}

export function localTime(utc, nowMs = Date.now()) {
  const d = new Date(nowMs + utc * 3600 * 1000);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
}

export function relTime(iso, nowMs = Date.now()) {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "";
  const diff = Math.round((nowMs - t) / 1000);
  if (diff < 45) return "только что";
  if (diff < 3600) return `${Math.max(1, Math.round(diff / 60))} мин назад`;
  return new Date(t).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
}

export function fmtLeft(ms) {
  const min = Math.max(1, Math.round(ms / 60000));
  if (min < 60) return `${min} мин`;
  const h = Math.floor(min / 60);
  if (h < 48) return `${h} ч ${min % 60} мин`;
  const d = Math.floor(h / 24);
  return `${d} ${plural(d, "день", "дня", "дней")}`;
}

function mergeItems(prev, incoming) {
  const seen = new Set(prev.map((i) => i.id));
  const next = [...prev];
  for (const it of incoming) if (!seen.has(it.id)) next.push(it);
  next.sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
  return next.slice(-MAX_ITEMS);
}

const phraseOf = (catalog, id, lang) => catalog?.phrases?.[id]?.[lang] || "";

// ---------- маленькие части ----------
const focusRing = "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#fcd34d]/80";

function IconButton({ label, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`w-10 h-10 shrink-0 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-[#e8eefc] flex items-center justify-center ${focusRing}`}
    >
      {children}
    </button>
  );
}

function MidnightLine({ progress, now }) {
  const { zones, done, next } = progress;
  if (!zones.length) return null;
  const nextZone = zones.find((z) => z.utc === next);
  const moscow = zones.find((z) => z.utc === 3);
  let caption = "";
  if (done === zones.length) caption = "Новый год встретила вся планета";
  else if (nextZone && nextZone.at - now < 24 * 3600 * 1000)
    caption = done
      ? `Встретили ${done} из ${zones.length} поясов. Дальше ${nextZone.city} — через ${fmtLeft(nextZone.at - now)}`
      : `Первым Новый год встретит ${nextZone.city} — через ${fmtLeft(nextZone.at - now)}`;
  else if (moscow) caption = `До полуночи в Москве ${fmtLeft(moscow.at - now)}`;
  return (
    <div className="px-4 pb-3">
      <div className="flex items-center gap-[3px]" role="img" aria-label={`Линия полуночи. ${caption}`}>
        {zones.map((z) => (
          <span
            key={z.utc}
            title={`${z.city} (${utcLabel(z.utc)})`}
            className={`h-1.5 flex-1 rounded-full ${
              z.passed
                ? "bg-[#fcd34d] shadow-[0_0_8px_rgba(252,211,77,0.65)]"
                : z.utc === next
                  ? "bg-[#fcd34d]/50 motion-safe:animate-pulse"
                  : "bg-white/[0.12]"
            }`}
          />
        ))}
      </div>
      <div className="flex justify-between mt-1 text-[10.5px] text-[#b6c2dc]/75">
        <span>Киритимати</span>
        <span>Гонолулу</span>
      </div>
      {caption && <p className="mt-1.5 text-[12.5px] text-[#e8eefc]/90 leading-snug">{caption}</p>}
    </div>
  );
}

function Postcard({ item, catalog, now, onPickUp, canPickUp }) {
  if (item.kind === "midnight") {
    return (
      <li className="wave-in rounded-2xl px-3.5 py-3 bg-gradient-to-br from-[#fcd34d]/[0.14] to-transparent border border-[#fcd34d]/25">
        <p className="font-serif text-[19px] leading-tight text-[#fde68a]">
          🕛 {catalog ? midnightText(catalog.cities, item.utc) : `Новый год пришёл в пояс ${utcLabel(item.utc)}`}
        </p>
        <p className="mt-1 text-[11.5px] text-[#b6c2dc]">
          Полночь в поясе {utcLabel(item.utc)}, {relTime(item.created_at, now)}
        </p>
      </li>
    );
  }
  const text = phraseOf(catalog, item.phrase, item.lang);
  const ru = item.lang !== "ru" ? phraseOf(catalog, item.phrase, "ru") : "";
  return (
    <li className="wave-in group flex gap-3 rounded-2xl px-3 py-2.5 bg-white/[0.035] hover:bg-white/[0.06]">
      <span
        className="w-10 h-10 shrink-0 rounded-full bg-[#0f1a33] ring-1 ring-white/10 flex items-center justify-center text-[20px]"
        aria-hidden="true"
      >
        {item.emoji}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <p className="flex-1 min-w-0 font-serif text-[19px] leading-[1.15] text-[#f4f6fd] break-words" lang={item.lang}>
            {text || "…"}
            {item.count > 1 && (
              <span className="ml-2 align-middle font-sans text-[11px] font-semibold text-[#0b1020] bg-[#fcd34d] rounded-full px-1.5 py-0.5">
                ×{item.count}
              </span>
            )}
          </p>
          <span className="shrink-0 pt-1 text-[11px] text-[#b6c2dc]/80">{relTime(item.created_at, now)}</span>
        </div>
        {ru && <p className="text-[12px] text-[#b6c2dc] leading-snug mt-0.5">{ru}</p>}
        <div className="mt-1.5 flex items-center gap-2 text-[12px] text-[#b6c2dc]">
          <span className="flex-1 min-w-0 truncate">
            {item.city} → {item.to_city || "всему миру"}
          </span>
          {canPickUp && (
            <button
              type="button"
              onClick={() => onPickUp(item)}
              aria-label={`Подхватить: ${ru || text}`}
              title="Подхватить волну — отправить это же поздравление от себя"
              className={`shrink-0 h-7 px-2.5 rounded-full text-[12px] text-[#fcd34d] bg-[#fcd34d]/10 hover:bg-[#fcd34d]/20 ${focusRing}`}
            >
              Подхватить
            </button>
          )}
        </div>
      </div>
    </li>
  );
}

function CityPicker({ title, cities, value, allowWorld, onPick, onBack, now }) {
  const [q, setQ] = useState("");
  const inputRef = useRef(null);
  useEffect(() => {
    inputRef.current?.focus();
  }, []);
  const guessUtc = -new Date().getTimezoneOffset() / 60;
  const guess = CITY_BY_UTC[guessUtc] ?? CITY_BY_UTC[String(guessUtc)];
  const groups = useMemo(() => {
    const norm = (s) => s.toLowerCase().replace(/ё/g, "е");
    const nq = norm(q.trim());
    const map = new Map();
    for (const c of cities) {
      if (nq && !norm(c.name).includes(nq)) continue;
      if (!map.has(c.utc)) map.set(c.utc, []);
      map.get(c.utc).push(c.name);
    }
    return [...map.entries()];
  }, [cities, q]);
  const row = (name, label, sub) => (
    <button
      key={name || "world"}
      type="button"
      onClick={() => onPick(name)}
      aria-pressed={value === name}
      className={`w-full min-h-[44px] px-3 rounded-xl flex items-center gap-3 text-left text-[15px] ${
        value === name ? "bg-[#fcd34d]/15 text-[#fde68a]" : "text-[#e8eefc] hover:bg-white/[0.06]"
      } ${focusRing}`}
    >
      <span className="flex-1 truncate">{label}</span>
      {sub && <span className="text-[12px] text-[#b6c2dc]">{sub}</span>}
      {value === name && <span aria-hidden="true">✓</span>}
    </button>
  );
  return (
    <div className="flex flex-col min-h-0 flex-1">
      <div className="flex items-center gap-2 px-3 pt-1 pb-2">
        <IconButton label="Назад" onClick={onBack}>
          ←
        </IconButton>
        <h3 className="font-serif text-[22px] text-[#f4f6fd]">{title}</h3>
      </div>
      <div className="px-3 pb-2">
        <input
          ref={inputRef}
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Найти город"
          aria-label="Найти город"
          className="w-full h-11 rounded-xl bg-[#0f1a33] border border-white/10 px-3.5 text-[15px] text-[#f4f6fd] placeholder:text-[#b6c2dc]/70 focus:outline-none focus:border-[#fcd34d]/60"
        />
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-2 pb-3">
        {!q && allowWorld && row("", "🌍 Весь мир")}
        {!q && guess && guess !== value && cities.some((c) => c.name === guess) && (
          <div className="pt-1">
            <p className="px-3 pt-2 pb-1 text-[12px] text-[#b6c2dc]">По вашему часовому поясу</p>
            {row(guess, guess, localTime(guessUtc, now))}
          </div>
        )}
        {groups.map(([utc, names]) => (
          <div key={utc} className="pt-1">
            <p className="sticky top-0 z-10 bg-[#081022] px-3 pt-2 pb-1 text-[12px] text-[#b6c2dc]">
              {utcLabel(utc)}, сейчас {localTime(utc, now)}
            </p>
            {names.map((n) => row(n, n))}
          </div>
        ))}
        {groups.length === 0 && (
          <p className="px-3 py-6 text-center text-[14px] text-[#b6c2dc]">
            Такого города нет в списке. Выберите ближайший крупный — главное, часовой пояс.
          </p>
        )}
      </div>
    </div>
  );
}

function SendButton({ onClick, leftS, sending, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={sending || leftS > 0}
      className={`w-full h-12 rounded-2xl bg-[#fcd34d] hover:bg-[#fde68a] disabled:bg-[#fcd34d]/35 text-[#0b1020] font-semibold text-[15px] ${focusRing}`}
    >
      {sending ? "Отправляем…" : leftS > 0 ? `Следующая открытка через ${leftS} с` : label}
    </button>
  );
}

// ---------- главный компонент ----------
export default function GreetingWave({ raised = false }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState("feed"); // feed | compose | pick-from | pick-to
  const [tab, setTab] = useState("cards"); // cards | chat
  const [pickReturn, setPickReturn] = useState("compose");
  const [chatUnread, setChatUnread] = useState(0);
  const [catalog, setCatalog] = useState(null);
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [online, setOnline] = useState(null);
  const [seasonYear, setSeasonYear] = useState(null);
  const [unread, setUnread] = useState(0);
  const [draft, setDraft] = useState(() => {
    let last = {};
    try {
      last = JSON.parse(readLS(LS_LAST) || "{}");
    } catch {
      last = {};
    }
    return {
      phrase: last.phrase || "happy_ny",
      emoji: last.emoji || "🎄",
      lang: readLS(LS_LANG) || "ru",
      city: readLS(LS_CITY),
      to_city: last.to_city || "",
    };
  });
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState(null); // {kind: ok|err, text}
  const [atBottom, setAtBottom] = useState(true);
  const listRef = useRef(null);
  const openRef = useRef(open);
  openRef.current = open;
  const knownCitiesRef = useRef(new Set());

  const patch = (p) => setDraft((d) => ({ ...d, ...p }));

  const refresh = useCallback(async () => {
    try {
      const feed = await fetchGreetings();
      setItems((prev) => mergeItems(prev, feed.items || []));
      knownCitiesRef.current = new Set((feed.items || []).filter((i) => i.kind === "user").map((i) => i.city));
      setStats(feed.stats || null);
      if (feed.stats && typeof feed.stats.online === "number") setOnline(feed.stats.online);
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
        setDraft((d) => {
          const next = { ...d };
          if (!readLS(LS_LANG)) {
            const nav = (typeof navigator !== "undefined" && navigator.language ? navigator.language : "ru").slice(0, 2);
            if (langs.has(nav)) next.lang = nav;
          }
          if (!next.city) {
            const utc = -new Date().getTimezoneOffset() / 60;
            const guess = CITY_BY_UTC[utc] ?? CITY_BY_UTC[String(utc)];
            if (guess && c.cities.some((x) => x.name === guess)) next.city = guess;
          }
          return next;
        });
      })
      .catch(() => {});
    return onGreetings((payload) => {
      const incoming = payload?.items || [];
      if (typeof payload?.online === "number") setOnline(payload.online);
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

  const chatVisibleRef = useRef(false);
  chatVisibleRef.current = open && tab === "chat" && view === "feed";
  useEffect(
    () =>
      onChat((payload) => {
        const n = (payload?.items || []).length;
        if (n && !chatVisibleRef.current) setChatUnread((u) => u + n);
      }),
    []
  );
  useEffect(() => {
    if (open && tab === "chat") setChatUnread(0);
  }, [open, tab]);

  useEffect(() => {
    const fast = cooldownUntil > Date.now();
    const t = setInterval(() => setNow(Date.now()), fast ? 1000 : 20000);
    return () => clearInterval(t);
  }, [cooldownUntil]);

  // при открытии и новых открытках — вниз, если человек не листает историю
  useEffect(() => {
    if (!open || view !== "feed" || tab !== "cards") return;
    setUnread(0);
    const el = listRef.current;
    if (el && atBottom) el.scrollTop = el.scrollHeight;
  }, [open, view, tab, items.length, atBottom]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (view === "pick-from" || view === "pick-to") setView("compose");
      else if (view === "compose") setView("feed");
      else setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, view]);

  const leftS = Math.max(0, Math.ceil((cooldownUntil - now) / 1000));
  const paused = stats && stats.enabled === false;
  const progress = useMemo(() => zoneProgress(catalog?.cities, seasonYear, now), [catalog, seasonYear, now]);
  const latest = items[items.length - 1];

  const send = async (msg) => {
    if (!catalog || sending || paused) return;
    if (!msg.city) {
      setPickReturn("compose");
      setView("pick-from");
      return;
    }
    if (leftS > 0) {
      setNote({ kind: "err", text: `Следующая открытка — через ${leftS} с` });
      return;
    }
    setSending(true);
    setNote(null);
    try {
      const res = await sendGreeting({
        phrase: msg.phrase,
        lang: msg.lang,
        emoji: msg.emoji,
        city: msg.city,
        to_city: msg.to_city && msg.to_city !== msg.city ? msg.to_city : null,
      });
      writeLS(LS_CITY, msg.city);
      writeLS(LS_LANG, msg.lang);
      writeLS(LS_LAST, JSON.stringify({ phrase: msg.phrase, emoji: msg.emoji, to_city: msg.to_city || "" }));
      setCooldownUntil(Date.now() + (res.next_in_s || 20) * 1000);
      setNow(Date.now());
      setNote({ kind: "ok", text: "Отправлено. Через пару секунд открытка появится в ленте" });
      setView("feed");
      setAtBottom(true);
      setTimeout(refresh, 3500); // если WebSocket не подключён — подтянем ленту сами
    } catch (err) {
      const msgText = err?.message || "Не получилось отправить. Проверьте связь и попробуйте ещё раз";
      const m = /через (\d+)/.exec(msgText);
      if (err?.status === 429 && m) setCooldownUntil(Date.now() + Number(m[1]) * 1000);
      setNote({ kind: "err", text: msgText });
    } finally {
      setSending(false);
    }
  };

  const pickUp = (item) => {
    const msg = { phrase: item.phrase, lang: item.lang, emoji: item.emoji, city: draft.city, to_city: item.to_city || "" };
    patch({ phrase: item.phrase, lang: item.lang, emoji: item.emoji, to_city: item.to_city || "" });
    send(msg);
  };

  const onScroll = (e) => {
    const el = e.currentTarget;
    setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 40);
  };

  // ---------- свёрнутое состояние ----------
  const tickerText = latest
    ? latest.kind === "midnight"
      ? catalog
        ? midnightText(catalog.cities, latest.utc)
        : "Новый год идёт по планете"
      : `${latest.emoji} ${phraseOf(catalog, latest.phrase, latest.lang) || "…"} — ${latest.city}`
    : "Поздравьте мир с Новым годом";
  const bottom = raised ? "bottom-[178px] md:bottom-4" : "bottom-3 md:bottom-4";
  const totalUnread = unread + chatUnread;
  const badge = totalUnread > 0 && (
    <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#fcd34d] text-[#0b1020] text-[11px] font-bold flex items-center justify-center">
      {totalUnread > 99 ? "99+" : totalUnread}
    </span>
  );

  if (!open) {
    return (
      <div className={`fixed z-30 left-3 md:left-4 ${bottom} transition-[bottom] duration-300`}>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Волна поздравлений"
          className={`md:hidden relative w-12 h-12 rounded-full bg-[#070d1c]/85 backdrop-blur-xl border border-[#fcd34d]/30 shadow-[0_8px_30px_rgba(0,0,0,0.45)] flex items-center justify-center text-[22px] ${focusRing}`}
        >
          🌊
          {totalUnread > 0 && <span className="absolute -top-1 -right-1">{badge}</span>}
        </button>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Волна поздравлений"
          className={`hidden md:flex items-center gap-3 w-[360px] rounded-[22px] px-3.5 py-2.5 text-left bg-[#070d1c]/85 backdrop-blur-xl border border-white/10 hover:border-[#fcd34d]/40 shadow-[0_10px_40px_rgba(0,0,0,0.45)] ${focusRing}`}
        >
          <span className="w-10 h-10 shrink-0 rounded-full bg-[#fcd34d]/[0.12] flex items-center justify-center text-[20px]" aria-hidden="true">
            🌊
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2 text-[13px] font-semibold text-[#f4f6fd]">
              Волна поздравлений
              {online ? (
                <span className="flex items-center gap-1 font-normal text-[12px] text-[#b6c2dc]">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  {online} на Ёлке
                </span>
              ) : null}
            </span>
            <span key={latest?.id || "empty"} className="wave-in block font-serif text-[16px] text-[#e8eefc] truncate">
              {tickerText}
            </span>
          </span>
          {badge}
        </button>
      </div>
    );
  }

  // ---------- развёрнутое состояние ----------
  const quickText = phraseOf(catalog, draft.phrase, draft.lang);
  const cityUtc = catalog?.cities?.find((c) => c.name === draft.city)?.utc;
  const toUtc = catalog?.cities?.find((c) => c.name === draft.to_city)?.utc;

  const header = (
    <div className="flex items-start gap-3 px-4 pt-4 pb-2">
      <div className="min-w-0 flex-1">
        <h2 className="font-serif text-[26px] leading-none text-[#f4f6fd]">Волна поздравлений</h2>
        <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[12px] text-[#b6c2dc]">
          {online ? (
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              {online} на Ёлке
            </span>
          ) : null}
          {stats && (
            <span>
              {stats.day_total} {plural(stats.day_total, "открытка", "открытки", "открыток")} за сутки
            </span>
          )}
          {stats && stats.day_cities > 0 && (
            <span>
              {stats.day_cities} {plural(stats.day_cities, "город", "города", "городов")}
            </span>
          )}
        </p>
      </div>
      <IconButton label="Свернуть" onClick={() => setOpen(false)}>
        ✕
      </IconButton>
    </div>
  );
  const tabs = view === "feed" && (
    <div className="px-4 pb-2.5" role="tablist" aria-label="Разделы">
      <div className="grid grid-cols-2 p-1 rounded-2xl bg-white/[0.05]">
        {[
          ["cards", "Открытки", unread],
          ["chat", "Чат", chatUnread],
        ].map(([id, label, n]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`h-9 rounded-xl text-[14px] flex items-center justify-center gap-1.5 ${
              tab === id ? "bg-[#fcd34d] text-[#0b1020] font-semibold" : "text-[#e8eefc] hover:bg-white/[0.06]"
            } ${focusRing}`}
          >
            {label}
            {n > 0 && tab !== id && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#fcd34d] text-[#0b1020] text-[10.5px] font-bold flex items-center justify-center">
                {n > 99 ? "99+" : n}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );

  let body;
  if (view === "pick-from" || view === "pick-to") {
    const isFrom = view === "pick-from";
    body = (
      <CityPicker
        title={isFrom ? "Откуда вы?" : "Кого поздравить?"}
        cities={(catalog?.cities || []).filter((c) => isFrom || c.name !== draft.city)}
        value={isFrom ? draft.city : draft.to_city}
        allowWorld={!isFrom}
        now={now}
        onBack={() => setView(isFrom && pickReturn === "chat" ? "feed" : "compose")}
        onPick={(name) => {
          if (isFrom) {
            patch({ city: name, to_city: draft.to_city === name ? "" : draft.to_city });
            writeLS(LS_CITY, name);
          } else patch({ to_city: name });
          setView(isFrom && pickReturn === "chat" ? "feed" : "compose");
        }}
      />
    );
  } else if (view === "compose") {
    body = (
      <div className="flex flex-col min-h-0 flex-1">
        <div className="flex items-center gap-2 px-3 pt-1 pb-1">
          <IconButton label="Назад к ленте" onClick={() => setView("feed")}>
            ←
          </IconButton>
          <h3 className="font-serif text-[22px] text-[#f4f6fd]">Ваша открытка</h3>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pb-3 space-y-4">
          <fieldset>
            <legend className="text-[13px] text-[#b6c2dc] mb-2">Поздравление</legend>
            <div className="grid grid-cols-2 gap-2">
              {catalog &&
                Object.keys(catalog.phrases).map((id) => {
                  const on = draft.phrase === id;
                  const t = phraseOf(catalog, id, draft.lang);
                  const ru = phraseOf(catalog, id, "ru");
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => patch({ phrase: id })}
                      className={`min-h-[64px] rounded-2xl px-3 py-2 text-left border transition-colors ${
                        on
                          ? "bg-[#fcd34d] border-[#fcd34d] text-[#0b1020]"
                          : "bg-white/[0.04] border-white/10 text-[#f4f6fd] hover:bg-white/[0.08]"
                      } ${focusRing}`}
                    >
                      <span className="block font-serif text-[17px] leading-[1.15]" lang={draft.lang}>
                        {t}
                      </span>
                      {draft.lang !== "ru" && (
                        <span className={`block text-[11px] mt-0.5 ${on ? "text-[#0b1020]/70" : "text-[#b6c2dc]"}`}>{ru}</span>
                      )}
                    </button>
                  );
                })}
            </div>
          </fieldset>
          <fieldset>
            <legend className="text-[13px] text-[#b6c2dc] mb-2">Язык открытки</legend>
            <div className="flex flex-wrap gap-1.5">
              {(catalog?.langs || []).map((l) => (
                <button
                  key={l.id}
                  type="button"
                  aria-pressed={draft.lang === l.id}
                  onClick={() => patch({ lang: l.id })}
                  className={`h-9 px-3 rounded-full text-[13px] border ${
                    draft.lang === l.id
                      ? "bg-[#fcd34d]/15 border-[#fcd34d]/70 text-[#fde68a]"
                      : "border-white/10 text-[#e8eefc] hover:bg-white/[0.06]"
                  } ${focusRing}`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="text-[13px] text-[#b6c2dc] mb-2">Значок</legend>
            <div className="grid grid-cols-5 gap-1.5">
              {(catalog?.emojis || []).map((e) => (
                <button
                  key={e}
                  type="button"
                  aria-pressed={draft.emoji === e}
                  aria-label={`Значок ${e}`}
                  onClick={() => patch({ emoji: e })}
                  className={`h-11 rounded-xl text-[22px] flex items-center justify-center ${
                    draft.emoji === e ? "bg-[#fcd34d]/20 ring-2 ring-[#fcd34d]/80" : "bg-white/[0.04] hover:bg-white/[0.08]"
                  } ${focusRing}`}
                >
                  {e}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="grid grid-cols-2 gap-2">
            {[
              ["pick-from", "Откуда", draft.city || "Выбрать город", cityUtc],
              ["pick-to", "Кому", draft.to_city || "🌍 Весь мир", toUtc],
            ].map(([v, label, val, utc]) => (
              <button
                key={v}
                type="button"
                onClick={() => {
                  setPickReturn("compose");
                  setView(v);
                }}
                className={`rounded-2xl px-3 py-2.5 text-left bg-[#0f1a33] border border-white/10 hover:border-[#fcd34d]/50 ${focusRing}`}
              >
                <span className="block text-[12px] text-[#b6c2dc]">{label}</span>
                <span className="block text-[15px] text-[#f4f6fd] truncate">{val}</span>
                {utc !== undefined && <span className="block text-[11.5px] text-[#b6c2dc]">сейчас {localTime(utc, now)}</span>}
              </button>
            ))}
          </div>
        </div>
        <div className="px-4 pt-3 pb-4 border-t border-white/[0.06] bg-[#070d1c]">
          <div className="flex gap-3 items-center mb-3">
            <span
              className="w-10 h-10 shrink-0 rounded-full bg-[#0f1a33] ring-1 ring-white/10 flex items-center justify-center text-[20px]"
              aria-hidden="true"
            >
              {draft.emoji}
            </span>
            <div className="min-w-0">
              <p className="font-serif text-[19px] leading-tight text-[#f4f6fd] truncate" lang={draft.lang}>
                {quickText}
              </p>
              <p className="text-[12px] text-[#b6c2dc] truncate">
                {draft.city || "Ваш город"} → {draft.to_city || "всему миру"}
              </p>
            </div>
          </div>
          {note?.kind === "err" && <p className="text-[12.5px] text-[#fca5a5] mb-2">{note.text}</p>}
          <SendButton onClick={() => send(draft)} leftS={leftS} sending={sending} label={draft.city ? "Отправить" : "Выбрать город"} />
        </div>
      </div>
    );
  } else if (tab === "chat") {
    body = (
      <WorldChat
        active
        city={draft.city}
        onPickCity={() => {
          setPickReturn("chat");
          setView("pick-from");
        }}
      />
    );
  } else {
    body = (
      <div className="flex flex-col min-h-0 flex-1">
        <MidnightLine progress={progress} now={now} />
        <div className="relative flex-1 min-h-0">
          <ul
            ref={listRef}
            onScroll={onScroll}
            className="h-full overflow-y-auto overscroll-contain px-3 pb-3 space-y-2"
            aria-live="polite"
            aria-label="Лента поздравлений"
          >
            {items.length === 0 && (
              <li className="px-3 py-10 text-center">
                <p className="font-serif text-[22px] text-[#f4f6fd]">Здесь пока тихо</p>
                <p className="mt-1 text-[13px] text-[#b6c2dc]">Отправьте первую открытку — её увидят все, кто сейчас на Ёлке.</p>
              </li>
            )}
            {items.map((it) => (
              <Postcard key={it.id} item={it} catalog={catalog} now={now} onPickUp={pickUp} canPickUp={!paused && it.kind === "user"} />
            ))}
          </ul>
          {!atBottom && (
            <button
              type="button"
              onClick={() => {
                setAtBottom(true);
                const el = listRef.current;
                if (el) el.scrollTop = el.scrollHeight;
              }}
              className={`absolute left-1/2 -translate-x-1/2 bottom-3 h-8 px-3 rounded-full bg-[#fcd34d] text-[#0b1020] text-[12.5px] font-semibold shadow-lg ${focusRing}`}
            >
              К новым ↓
            </button>
          )}
        </div>
        <div className="px-3 pt-2.5 pb-3 border-t border-white/[0.06] bg-[#070d1c]">
          {paused ? (
            <p className="text-[13.5px] text-[#fde68a] text-center py-2">
              Отправка на паузе. Лента продолжает идти — загляните через пару минут.
            </p>
          ) : (
            <>
              {note && (
                <p className={`text-[12.5px] mb-2 px-1 ${note.kind === "ok" ? "text-[#bbf7d0]" : "text-[#fca5a5]"}`} role="status">
                  {note.text}
                </p>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => send(draft)}
                  disabled={sending || leftS > 0 || !catalog}
                  aria-label="Отправить открытку"
                  className={`flex-1 min-w-0 h-12 rounded-2xl bg-[#fcd34d] hover:bg-[#fde68a] disabled:bg-[#fcd34d]/35 text-[#0b1020] px-3 flex items-center gap-2.5 text-left ${focusRing}`}
                >
                  <span className="text-[20px]" aria-hidden="true">
                    {draft.emoji}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-[14px] leading-tight truncate">
                      {sending
                        ? "Отправляем…"
                        : leftS > 0
                          ? `Ещё через ${leftS} с`
                          : quickText || "С Новым годом!"}
                    </span>
                    <span className="block text-[11.5px] leading-tight text-[#0b1020]/70 truncate">
                      {draft.city ? `${fromCity(draft.city)} → ${draft.to_city || "всему миру"}` : "сначала выберите город"}
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNote(null);
                    setView("compose");
                  }}
                  className={`h-12 px-4 rounded-2xl bg-white/[0.07] hover:bg-white/[0.12] text-[#f4f6fd] text-[14px] ${focusRing}`}
                >
                  Изменить
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="fixed inset-0 z-[44] md:hidden bg-[#02040b]/55" onClick={() => setOpen(false)} aria-hidden="true" />
      <section
        role="dialog"
        aria-label="Волна поздравлений"
        className="fixed z-[45] inset-x-0 bottom-0 h-[88dvh] rounded-t-[28px] md:inset-x-auto md:left-4 md:bottom-4 md:w-[400px] md:h-[min(680px,calc(100vh-130px))] md:rounded-[28px] bg-[#070d1c]/95 backdrop-blur-2xl border border-white/10 shadow-[0_20px_60px_rgba(0,0,0,0.55)] flex flex-col overflow-hidden"
      >
        <div className="md:hidden flex justify-center pt-2" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-white/20" />
        </div>
        {header}
        {tabs}
        {body}
      </section>
    </>
  );
}
