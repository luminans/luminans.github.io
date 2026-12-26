/* Interface, lesson and narration localization. */
(function () {
  const entries = window.HundliTranslationData;
  const index = new Map();
  const normalize = (key) => key.replace(/\s+/g, " ").trim().toLowerCase();
  for (const [key, value] of Object.entries(entries)) {
    const normalized = normalize(key);
    const previous = index.get(normalized);
    if (!previous || Object.keys(value).length > Object.keys(previous).length)
      index.set(normalized, value);
  }
  const aliases = { "primitive letters module": "primitive letters" };
  function entry(key) {
    const normalized = normalize(key);
    return index.get(aliases[normalized] || normalized);
  }
  function get(key, language) {
    const value = entry(key);
    return value && value[language];
  }
  function missing(keys, languages) {
    return keys.flatMap((key) =>
      languages
        .filter((language) => language !== "en" && !get(key, language))
        .map((language) => ({ key, language })),
    );
  }
  window.HundliKeywords = { get, has: (key) => !!entry(key), missing };
  const speechLocales = Object.fromEntries(
    Object.entries(HundliResources.languages).map(([code, language]) => [
      code,
      language.locale,
    ]),
  );

  const narrationLabels = Object.fromEntries(
    Object.keys(speechLocales).map((language) => [
      language,
      [get("Listen", language), get("Stop", language)],
    ]),
  );
  let activeLanguage = "en";
  let narration = null;
  const buttonArtwork = new WeakMap();
  function setNarrationState(button, playing) {
    const labels = narrationLabels[activeLanguage];
    const svg = button.querySelector("svg");
    if (svg) {
      if (!buttonArtwork.has(button)) buttonArtwork.set(button, svg.innerHTML);
      svg.innerHTML = playing
        ? '<path d="M7 5v14M17 5v14" />'
        : buttonArtwork.get(button);
    } else {
      button.textContent = labels[playing ? 1 : 0];
    }
    button.classList.toggle("is-playing", playing);
    button.setAttribute("aria-label", labels[playing ? 1 : 0]);
  }
  function stopNarration() {
    if (!narration) return;
    const current = narration;
    narration = null;
    if (current.audio) current.audio.pause();
    else window.speechSynthesis.cancel();
    setNarrationState(current.button, false);
  }
  function playHomeRecording(button, note) {
    const key = { "hero-intro": "home-intro", "note-sejong": "home-sejong" }[
      note.id
    ];
    if (
      activeLanguage !== "en" ||
      !key ||
      !window.navigator ||
      !/Android/i.test(window.navigator.userAgent) ||
      typeof Audio !== "function"
    )
      return false;
    const audio = new Audio(HundliResources.sounds[key]);
    const current = { button, audio };
    narration = current;
    audio.onended = function () {
      if (narration !== current) return;
      narration = null;
      setNarrationState(button, false);
    };
    audio.onerror = function () {
      if (narration !== current) return;
      narration = null;
      setNarrationState(button, false);
      note.hidden = false;
    };
    setNarrationState(button, true);
    try {
      const playback = audio.play();
      if (playback) playback.catch(audio.onerror);
    } catch {
      audio.onerror();
    }
    return true;
  }
  function handleLessonClick(event) {
    const read = event.target.closest(".lesson-read");
    if (read) {
      const note = document.getElementById(read.getAttribute("data-note"));
      if (note) {
        note.hidden = !note.hidden;
        read.setAttribute("aria-expanded", String(!note.hidden));
      }
      return;
    }
    const button = event.target.closest(".lesson-listen");
    if (!button) return;
    const note = document.getElementById(button.getAttribute("data-note"));
    if (!note) return;
    event.stopPropagation();
    if (narration && narration.button === button) {
      stopNarration();
      return;
    }
    stopNarration();
    if (playHomeRecording(button, note)) return;
    const synth = window.speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance !== "function") {
      note.hidden = false;
      return;
    }
    const locale = speechLocales[activeLanguage];
    const voices = synth.getVoices();
    const matching = voices.filter(
      (voice) =>
        voice.lang.toLowerCase().replace("_", "-").split("-")[0] ===
        activeLanguage,
    );
    if (voices.length && !matching.length) {
      note.hidden = false;
      return;
    }
    const utterance = new SpeechSynthesisUtterance(note.textContent.trim());
    utterance.lang = locale;
    if (matching.length)
      utterance.voice =
        matching.find((voice) => voice.lang === locale) || matching[0];
    const current = { button, utterance };
    narration = current;
    utterance.onend = function () {
      if (narration !== current) return;
      narration = null;
      setNarrationState(button, false);
    };
    utterance.onerror = function () {
      if (narration !== current) return;
      narration = null;
      setNarrationState(button, false);
      note.hidden = false;
    };
    setNarrationState(button, true);
    synth.speak(utterance);
  }
  document.addEventListener("click", handleLessonClick);
  const originals = new WeakMap();

  const attributes = new WeakMap();
  const names = Object.fromEntries(
    Object.entries(HundliResources.languages).map(([code, language]) => [
      code,
      language.name,
    ]),
  );
  function resolveInitialLanguage(
    preferredLanguages,
    browserLanguage,
    savedLanguage,
  ) {
    if (savedLanguage && Object.hasOwn(names, savedLanguage))
      return savedLanguage;
    const candidates = [
      ...(Array.isArray(preferredLanguages) ? preferredLanguages : []),
      browserLanguage,
    ];
    for (const candidate of candidates) {
      if (typeof candidate !== "string") continue;
      const normalized = candidate.trim().replace(/_/g, "-").toLowerCase();
      if (!normalized) continue;
      if (Object.hasOwn(names, normalized)) return normalized;
      const base = normalized.split("-")[0];
      if (Object.hasOwn(names, base)) return base;
    }
    return "en";
  }
  function getInitialLanguage() {
    let savedLanguage, preferredLanguages, browserLanguage;
    try {
      savedLanguage = localStorage.getItem("hundli-lang");
    } catch (error) {}
    try {
      preferredLanguages = navigator.languages;
      browserLanguage = navigator.language;
    } catch (error) {}
    return resolveInitialLanguage(
      preferredLanguages,
      browserLanguage,
      savedLanguage,
    );
  }
  const menuKeys = new Set([
    "sessions",
    "about",
    "contact",
    "basic vowels",
    "basic consonants",
    "primitive letters module",
    "hangul lessons",
  ]);
  const languageLabels = Object.fromEntries(
    Object.keys(speechLocales).map((language) => [
      language,
      get("Language", language),
    ]),
  );
  const menuOriginals = new WeakMap();
  function translateMenu(language) {
    document
      .querySelectorAll(".navbar-nav > li > a, .navbar-brand")
      .forEach((link) => {
        if (!menuOriginals.has(link)) menuOriginals.set(link, link.textContent);
        const source = menuOriginals.get(link);
        if (!menuKeys.has(source.trim().toLowerCase())) return;
        link.textContent = get(source, language) || source;
      });
  }
  const ignored =
    "script, style, svg, math, code, pre, textarea, .hundli-settings";
  let originalTitle;
  function translateText(node, language) {
    if (!originals.has(node)) originals.set(node, node.nodeValue);
    const source = originals.get(node);
    const key = source.replace(/\s+/g, " ").trim();
    const translated = get(key, language) || source;
    node.nodeValue =
      translated === source
        ? source
        : source.match(/^\s*/)[0] + translated + source.match(/\s*$/)[0];
  }
  function translateLanguageOptions(language) {
    const locale = Object.hasOwn(names, language) ? language : "en";
    const displayNames =
      typeof Intl.DisplayNames === "function"
        ? new Intl.DisplayNames([locale], { type: "language" })
        : null;
    document.querySelectorAll(".hundli-lang-option").forEach((option) => {
      const code = option.getAttribute("data-lang");
      option.textContent = displayNames ? displayNames.of(code) : names[code];
    });
  }
  function apply(language) {
    if (language !== activeLanguage) stopNarration();
    activeLanguage = Object.hasOwn(speechLocales, language) ? language : "en";
    document.documentElement.lang = language;
    translateMenu(language);
    translateLanguageOptions(language);
    if (originalTitle === undefined) originalTitle = document.title;
    const titleKey =
      originalTitle ===
      "Primitive Letters: Detailed Notes | Hangul Acquisition System"
        ? "Primitive Letters: Detailed Notes"
        : originalTitle;
    document.title =
      get(titleKey, language) ||
      originalTitle
        .split(" | ")
        .map((part) => get(part, language) || part)
        .join(" | ");
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          return node.parentElement && !node.parentElement.closest(ignored)
            ? NodeFilter.FILTER_ACCEPT
            : NodeFilter.FILTER_REJECT;
        },
      },
    );
    let node;
    while ((node = walker.nextNode())) translateText(node, language);
    if (window.HundliSessions) {
      document
        .querySelectorAll(".sessions-menu-title, .module-card h4")
        .forEach((title) => {
          title.firstChild.nodeValue = window.HundliSessions.formatMenuTitle(
            title.firstChild.nodeValue,
            language,
          );
        });
    }
    document
      .querySelectorAll("[aria-label], [title], [alt], [placeholder]")
      .forEach((el) => {
        if (el.closest(ignored)) return;
        let saved = attributes.get(el);
        if (!saved) {
          saved = new Map();
          attributes.set(el, saved);
        }
        for (const name of ["aria-label", "title", "alt", "placeholder"]) {
          if (!el.hasAttribute(name)) continue;
          if (!saved.has(name) && !get(el.getAttribute(name), language))
            continue;
          if (!saved.has(name)) saved.set(name, el.getAttribute(name));
          const source = saved.get(name);
          el.setAttribute(name, get(source, language) || source);
        }
      });
    if (window.HundliSessions) {
      document.querySelectorAll(".module-card").forEach((card) => {
        const title = card.querySelector("h4");
        const link = card.querySelector("a");
        if (title && link) link.setAttribute("aria-label", title.textContent);
      });
    }
    document.querySelectorAll(".lesson-listen").forEach((button) => {
      const labels = narrationLabels[activeLanguage];
      button.setAttribute("aria-label", labels[0]);
      if (button.classList.contains("note-narrate"))
        button.textContent = labels[0];
    });
    const button = document.querySelector(".hundli-settings-button");
    if (button) {
      const name = names[language] || names.en;
      button.textContent = name + " ▾";
      button.setAttribute(
        "aria-label",
        (languageLabels[language] || languageLabels.en) + ": " + name,
      );
    }
    const heading = document.querySelector(".hundli-settings-heading");
    if (heading)
      heading.textContent = languageLabels[language] || languageLabels.en;
  }
  window.HundliLocalization = {
    apply,
    getInitialLanguage,
    resolveInitialLanguage,
    translateText,
  };
  // The detailed notes page has no lesson picker of its own.
  document.addEventListener("DOMContentLoaded", function () {
    if (document.querySelector(".hundli-settings-button")) return;
    const wrap = document.createElement("li");
    wrap.className = "hundli-settings hundli-settings-fixed";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "hundli-settings-button";
    button.setAttribute("aria-expanded", "false");
    const panel = document.createElement("div");
    panel.className = "hundli-settings-panel";
    panel.hidden = true;
    const heading = document.createElement("p");
    heading.className = "hundli-settings-heading";
    panel.appendChild(heading);
    const language = getInitialLanguage();
    for (const code of Object.keys(names)) {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "hundli-lang-option";
      option.textContent = names[code];
      option.setAttribute("role", "radio");
      option.setAttribute("data-lang", code);
      option.setAttribute("aria-checked", String(code === language));
      option.addEventListener("click", function () {
        try {
          localStorage.setItem("hundli-lang", code);
        } catch (error) {}
        panel.querySelectorAll("[role=radio]").forEach((item) => {
          item.setAttribute("aria-checked", String(item === option));
        });
        apply(code);
        panel.hidden = true;
        button.setAttribute("aria-expanded", "false");
      });
      panel.appendChild(option);
    }
    button.addEventListener("click", function () {
      panel.hidden = !panel.hidden;
      button.setAttribute("aria-expanded", String(!panel.hidden));
    });
    document.addEventListener("click", function (event) {
      if (!wrap.contains(event.target)) {
        panel.hidden = true;
        button.setAttribute("aria-expanded", "false");
      }
    });
    wrap.append(button, panel);
    document.body.appendChild(wrap);
    apply(language);
  });
})();
