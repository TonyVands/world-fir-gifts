import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { deleteChat, fetchChat, postChat, reportChat } from "../api.js";
import { onChat } from "../lib/greetingBus.js";
import { fromCity } from "./GreetingWave.jsx";

// Всемирный чат — вкладка панели «Волна поздравлений».
// Сообщение сначала видит только автор («проверяется»), всем — после модерации.

const MAX_ITEMS = 120;
const focusRing = "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#fcd34d]/80";
// Цвет ника по метке автора: различимые оттенки на ночном фоне
const NICK_COLORS = ["#fde68a", "#a5f3fc", "#c4b5fd", "#fbcfe8", "#bbf7d0", "#fed7aa", "#bfdbfe", "#f5d0fe"];

export function nickColor(tag) {
  let h = 0;
  for (const ch of String(tag || "")) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return NICK_COLORS[h % NICK_COLORS.length];
}

export function mergeChat(prev, incoming, removed = []) {
  const gone = new Set(removed);
  const byId = new Map(prev.filter((m) => !gone.has(m.id)).map((m) => [m.id, m]));
  for (const m of incoming) if (!gone.has(m.id)) byId.set(m.id, { ...byId.get(m.id), ...m });
  return [...byId.values()].sort((a, b) => String(a.created_at).localeCompare(String(b.created_at))).slice(-MAX_ITEMS);
}

function timeOf(iso) {
  try {
    return new Date(iso).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

function Message({ m, mine, onDelete, onReport, reported }) {
  const pending = m.status === "pending";
  const hidden = m.status === "hidden";
  return (
    <li className={`wave-in flex ${mine ? "justify-end" : "justify-start"}`}>
      <div
        className={`group max-w-[88%] rounded-2xl px-3 py-2 ${
          mine ? "bg-[#fcd34d]/[0.13] rounded-br-md" : "bg-white/[0.05] rounded-bl-md"
        } ${pending ? "opacity-70" : ""}`}
      >
        <div className="flex items-baseline gap-2 text-[11.5px]">
          <span className="font-semibold truncate" style={{ color: nickColor(m.author) }}>
            {mine ? "Вы" : m.nickname}
          </span>
          <span className="text-[#b6c2dc] truncate">{m.city}</span>
          <span className="ml-auto shrink-0 text-[#b6c2dc]/70">{timeOf(m.created_at)}</span>
          {!mine && !reported && m.status === "visible" && (
            <button
              type="button"
              onClick={() => onReport(m)}
              aria-label={`Пожаловаться на сообщение: ${m.text.slice(0, 40)}`}
              title="Пожаловаться"
              className={`shrink-0 -my-1 w-6 h-6 rounded-full text-[12px] text-[#b6c2dc]/80 hover:text-[#fca5a5] hover:bg-white/[0.06] md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100 ${focusRing}`}
            >
              ⚑
            </button>
          )}
        </div>
        <p className="mt-0.5 text-[14.5px] leading-snug text-[#f4f6fd] whitespace-pre-wrap break-words">{m.text}</p>
        {(pending || hidden || mine) && (
          <div className="mt-1 flex items-center gap-3 text-[11.5px]">
            {pending && <span className="text-[#b6c2dc]">Проверяется…</span>}
            {hidden && <span className="text-[#fca5a5]">Скрыто модерацией — его видите только вы</span>}
            {mine && (
              <button type="button" onClick={() => onDelete(m)} className={`ml-auto text-[#b6c2dc] hover:text-[#f4f6fd] ${focusRing}`}>
                Удалить
              </button>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

export default function WorldChat({ active, city, onPickCity, onUnread }) {
  const [items, setItems] = useState([]);
  const [me, setMe] = useState(null);
  const [enabled, setEnabled] = useState(true);
  const [maxLen, setMaxLen] = useState(280);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [blockedUntil, setBlockedUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [reported, setReported] = useState(() => new Set());
  const [loaded, setLoaded] = useState(false);
  const [atBottom, setAtBottom] = useState(true);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const activeRef = useRef(active);
  activeRef.current = active;

  const refresh = useCallback(async () => {
    try {
      const data = await fetchChat();
      setItems((prev) => mergeChat(prev.filter((m) => m.status === "visible"), data.items || []));
      setMe(data.me || null);
      setEnabled(data.enabled !== false);
      if (data.max_len) setMaxLen(data.max_len);
      if (data.me?.wait_s) setBlockedUntil(Date.now() + data.me.wait_s * 1000);
      setLoaded(true);
    } catch {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (active && !loaded) refresh();
  }, [active, loaded, refresh]);

  useEffect(
    () =>
      onChat((payload) => {
        const incoming = payload?.items || [];
        const removed = payload?.removed || [];
        setItems((prev) => mergeChat(prev, incoming, removed));
        if (!activeRef.current && incoming.length) onUnread?.(incoming.length);
      }),
    [onUnread]
  );

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), blockedUntil > Date.now() ? 1000 : 30000);
    return () => clearInterval(t);
  }, [blockedUntil]);

  useEffect(() => {
    if (!active) return;
    const el = listRef.current;
    if (el && atBottom) el.scrollTop = el.scrollHeight;
  }, [active, items.length, atBottom]);

  // поле растёт по тексту (до ~5 строк), а не только по переводам строки
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(124, el.scrollHeight)}px`;
  }, [text]);

  const leftS = Math.max(0, Math.ceil((blockedUntil - now) / 1000));
  const muted = me?.muted_until && Date.parse(me.muted_until) > now;
  const trimmed = text.trim();
  const over = trimmed.length > maxLen;
  const canSend = enabled && !muted && city && trimmed && !over && !sending && leftS === 0;

  const send = async () => {
    if (!city) {
      onPickCity();
      return;
    }
    if (!canSend) return;
    setSending(true);
    setError("");
    try {
      const msg = await postChat({ text: trimmed, city });
      setItems((prev) => mergeChat(prev, [msg]));
      setText("");
      setAtBottom(true);
      setBlockedUntil(Date.now() + (me?.cooldown_s || 10) * 1000);
      setNow(Date.now());
      // статус «проверяется» обновится сам по WebSocket; подстрахуемся запросом
      setTimeout(refresh, 3500);
      setTimeout(refresh, 9000);
    } catch (err) {
      const msgText = err?.message || "Не получилось отправить. Проверьте связь и попробуйте ещё раз";
      setError(msgText);
      const m = /через (\d+)/.exec(msgText);
      if (err?.status === 429 && m) setBlockedUntil(Date.now() + Number(m[1]) * 1000);
      if (err?.status === 403) refresh();
    } finally {
      setSending(false);
    }
  };

  const onDelete = async (m) => {
    try {
      await deleteChat(m.id);
      setItems((prev) => prev.filter((x) => x.id !== m.id));
    } catch (err) {
      setError(err?.message || "Не получилось удалить");
    }
  };

  const onReport = async (m) => {
    setReported((s) => new Set(s).add(m.id));
    try {
      const res = await reportChat(m.id);
      setError("");
      setInfo(res.hidden ? "Спасибо: сообщение скрыто" : "Спасибо, модератор посмотрит");
    } catch (err) {
      setError(err?.message || "Не получилось отправить жалобу");
    }
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };

  let hint = "Без ссылок, контактов и грубостей. Сообщения проверяет модератор.";
  if (!enabled) hint = "Чат на паузе. Сообщения можно читать, писать — чуть позже.";
  else if (muted) hint = "Вы временно не можете писать: слишком много нарушений. Попробуйте завтра.";
  else if (leftS > 0 && me?.wait_s && !items.some((x) => x.author === me?.tag))
    hint = `Осмотритесь минутку: писать можно через ${leftS} с.`;

  return (
    <div className="flex flex-col min-h-0 flex-1">
      <div className="relative flex-1 min-h-0">
        <ul
          ref={listRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 40);
          }}
          className="h-full overflow-y-auto overscroll-contain px-3 pb-3 pt-1 space-y-2"
          aria-live="polite"
          aria-label="Сообщения чата"
        >
          {loaded && items.length === 0 && (
            <li className="px-3 py-10 text-center">
              <p className="font-serif text-[22px] text-[#f4f6fd]">Здесь пока тихо</p>
              <p className="mt-1 text-[13px] text-[#b6c2dc]">Напишите первым — сообщение увидят все, кто сейчас на Ёлке.</p>
            </li>
          )}
          {items.map((m) => (
            <Message key={m.id} m={m} mine={me && m.author === me.tag} onDelete={onDelete} onReport={onReport} reported={reported.has(m.id)} />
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
        <p className="text-[11.5px] text-[#b6c2dc] mb-1.5 px-1">
          {me ? (
            <>
              Вы — <span style={{ color: nickColor(me.tag) }}>{me.nickname}</span>
              {city ? (
                <>
                  {" "}
                  <button type="button" onClick={onPickCity} className={`underline decoration-dotted ${focusRing}`} title="Сменить город">
                    {fromCity(city)}
                  </button>
                </>
              ) : null}
              . {hint}
            </>
          ) : (
            hint
          )}
        </p>
        {error ? (
          <p className="text-[12.5px] text-[#fca5a5] mb-1.5 px-1" role="status">
            {error}
          </p>
        ) : (
          info && (
            <p className="text-[12.5px] text-[#bbf7d0] mb-1.5 px-1" role="status">
              {info}
            </p>
          )
        )}
        <div className="flex gap-2 items-end">
          <label className="flex-1 min-w-0 relative">
            <span className="sr-only">Сообщение</span>
            <textarea
              ref={inputRef}
              value={text}
              onChange={(e) => {
                setText(e.target.value.slice(0, maxLen + 40));
                if (error) setError("");
                if (info) setInfo("");
              }}
              onKeyDown={onKeyDown}
              rows={1}
              disabled={!enabled || muted}
              placeholder={city ? "Напишите всем на Ёлке…" : "Сначала выберите свой город"}
              className="w-full resize-none rounded-2xl bg-[#0f1a33] border border-white/10 px-3.5 py-3 pr-14 text-[15px] leading-snug text-[#f4f6fd] placeholder:text-[#b6c2dc]/70 focus:outline-none focus:border-[#fcd34d]/60 disabled:opacity-50"
            />
            <span className={`absolute right-3 bottom-2.5 text-[11px] ${over ? "text-[#fca5a5]" : "text-[#b6c2dc]/70"}`}>
              {trimmed.length}/{maxLen}
            </span>
          </label>
          <button
            type="button"
            onClick={send}
            disabled={!canSend && Boolean(city)}
            aria-label="Отправить сообщение"
            className={`h-12 min-w-[48px] px-3.5 rounded-2xl bg-[#fcd34d] hover:bg-[#fde68a] disabled:bg-[#fcd34d]/35 text-[#0b1020] font-semibold text-[14px] ${focusRing}`}
          >
            {sending ? "…" : leftS > 0 && trimmed ? `${leftS} с` : city ? "Отправить" : "Город"}
          </button>
        </div>
      </div>
    </div>
  );
}
