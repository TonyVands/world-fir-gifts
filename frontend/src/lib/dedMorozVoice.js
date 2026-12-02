// Голос Деда Мороза: случайное поздравление из папки /voice/ded-moroz/.
// Список фраз — manifest.json. У фразы с полем file играет запись (mp3 от ElevenLabs,
// диктора и т.п.), без file — говорит синтезатор браузера, пока записей нет.
// Громкость зависит от того, насколько камера близко к Деду Морозу; браузер разрешает
// звук только после первого клика или нажатия клавиши на странице.

export const VOICE_BASE = "/voice/ded-moroz/";
const STORAGE_KEY = "wfg.dedMorozVoice";

// Громкость по расстоянию камеры до Деда Мороза: внизу у хозяев — полная, на середине ёлки — тишина
export function volumeForDistance(d) {
  if (!Number.isFinite(d)) return 0;
  const NEAR = 20;
  const FAR = 55;
  if (d <= NEAR) return 1;
  if (d >= FAR) return 0;
  const t = 1 - (d - NEAR) / (FAR - NEAR);
  return t * t;
}

// Примерная длительность речи, если в манифесте её нет: ~2,6 слова в секунду у неторопливого дедушки
export function estimateDuration(text) {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(2, words / 2.6 + 0.6);
}

export function normalizePhrases(data) {
  const list = Array.isArray(data?.phrases) ? data.phrases : [];
  return list
    .filter((p) => p && typeof p === "object" && (p.text || p.bubble))
    .map((p, i) => ({
      id: String(p.id ?? i),
      bubble: String(p.bubble || p.text).slice(0, 40),
      text: String(p.text || p.bubble),
      file: typeof p.file === "string" && /^[\w.-]+\.(mp3|ogg|m4a|wav|webm)(\?[\w=.-]*)?$/i.test(p.file) ? p.file : null,
      duration: Number(p.duration) > 0 ? Number(p.duration) : null,
      for: Array.isArray(p.for) && p.for.length ? p.for.map(String) : null,
    }));
}

// Выбор фразы: для ребёнка/робота/пожилых чаще звучат «их» фразы; недавние не повторяем
export function pickPhrase(phrases, kind, recent = [], rnd = Math.random) {
  if (!phrases.length) return null;
  const fits = phrases.filter((p) => !p.for || p.for.includes(kind));
  const own = fits.filter((p) => p.for);
  let pool = own.length && rnd() < 0.6 ? own : fits.length ? fits : phrases;
  const fresh = pool.filter((p) => !recent.includes(p.id));
  if (fresh.length) pool = fresh;
  return pool[Math.floor(rnd() * pool.length)] || pool[0];
}

function readEnabled(storage) {
  try {
    return storage?.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

function pickBrowserVoice(synth) {
  const voices = synth.getVoices?.() || [];
  const ru = voices.filter((v) => /^ru/i.test(v.lang));
  const male = ru.find((v) => /dmitr|pavel|yuri|maxim|male|муж|дмитр|павел|юрий|максим/i.test(v.name));
  return male || ru[0] || null;
}

export function createDedMorozVoice({ storage = globalThis.localStorage, fetchImpl = globalThis.fetch } = {}) {
  let phrases = [];
  const recent = [];
  let enabled = readEnabled(storage);
  let unlocked = false;
  let current = null; // HTMLAudioElement или SpeechSynthesisUtterance
  let distance = Infinity;
  const listeners = new Set();
  const emit = () => listeners.forEach((fn) => fn(enabled));

  const ready = (async () => {
    try {
      const res = await fetchImpl(`${VOICE_BASE}manifest.json`, { cache: "no-cache" });
      if (!res.ok) return;
      // без файла сервер отдаёт главную страницу — проверяем, что пришёл JSON
      const type = res.headers?.get?.("content-type") || "";
      if (type && !type.includes("json")) return;
      phrases = normalizePhrases(await res.json());
    } catch (err) {
      console.warn("[Voice] нет списка поздравлений", err);
    }
  })();

  function stop() {
    if (!current) return;
    try {
      if (current.pause) current.pause();
      else globalThis.speechSynthesis?.cancel();
    } catch {
      /* ничего */
    }
    current = null;
  }

  function audible() {
    return enabled && unlocked && !(typeof document !== "undefined" && document.hidden);
  }

  function play(p, vol) {
    stop();
    if (p.file && typeof Audio !== "undefined") {
      const a = new Audio(VOICE_BASE + p.file);
      a.volume = vol;
      a.addEventListener("ended", () => {
        if (current === a) current = null;
      });
      a.play().catch(() => {
        if (current === a) current = null;
      });
      current = a;
      return;
    }
    const synth = globalThis.speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance === "undefined") return;
    const u = new SpeechSynthesisUtterance(p.text);
    u.lang = "ru-RU";
    const v = pickBrowserVoice(synth);
    if (v) u.voice = v;
    // ниже и медленнее — по-дедушкиному
    u.pitch = 0.55;
    u.rate = 0.86;
    u.volume = vol;
    u.onend = () => {
      if (current === u) current = null;
    };
    synth.cancel();
    synth.speak(u);
    current = u;
  }

  return {
    ready,
    /** Дед Мороз здоровается с гостем: { bubble, duration } для надписи и паузы, или null */
    greet(kind) {
      const p = pickPhrase(phrases, kind, recent);
      if (!p) return null;
      recent.push(p.id);
      while (recent.length > Math.min(5, Math.max(0, phrases.length - 2))) recent.shift();
      const vol = volumeForDistance(distance);
      if (audible() && vol > 0.03) play(p, vol);
      return { bubble: p.bubble, duration: p.duration || estimateDuration(p.text) };
    },
    /** Каждый кадр: расстояние камеры до Деда Мороза (подстраивает громкость записи) */
    setDistance(d) {
      distance = d;
      if (current && current.pause) {
        const vol = volumeForDistance(d);
        current.volume = enabled ? vol : 0;
      }
    },
    /** Первое действие пользователя на странице: теперь браузер разрешит звук */
    unlock() {
      unlocked = true;
    },
    isEnabled: () => enabled,
    setEnabled(v) {
      enabled = !!v;
      try {
        storage?.setItem(STORAGE_KEY, enabled ? "on" : "off");
      } catch {
        /* приватный режим */
      }
      if (!enabled) stop();
      emit();
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    get count() {
      return phrases.length;
    },
    get recorded() {
      return phrases.filter((p) => p.file).length;
    },
    dispose() {
      stop();
      listeners.clear();
    },
  };
}
