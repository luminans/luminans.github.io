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
    audio.volume = window.HundliVolume.get();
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
    utterance.volume = window.HundliVolume.get();
    if (matching.length) {
      const exact = matching.filter((voice) => voice.lang === locale);
      const candidates = exact.length ? exact : matching;
      utterance.voice =
        typeof preferredSpeechVoices === "function"
          ? preferredSpeechVoices(candidates)[0]
          : candidates[0];
    }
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
    const tableHeading =
      language === "ko" &&
      node.parentElement.getAttribute("data-korean-table-heading");
    const translated = tableHeading || get(key, language) || source;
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
    document.querySelectorAll("h4[data-vowel-order]").forEach((heading) => {
      const order = heading.dataset?.vowelOrder;
      const key =
        order === "after"
          ? "Vowels WITH ㅣ"
          : order === "before"
            ? "Vowels AFTER ㅣ"
            : null;
      if (!key) return;
      const letter = heading.querySelector(".inline-hangul-letter");
      if (!letter) return;
      const label = get(key, language) || key;
      const text = [...heading.childNodes].filter(
        (child) => child.nodeType === 3,
      );
      if (text.length !== 2) return;
      letter.style.display = language === "ko" ? "none" : "inline-block";
      const index = label.indexOf("ㅣ");
      text[0].nodeValue = index < 0 ? label : label.slice(0, index);
      text[1].nodeValue = index < 0 ? "" : label.slice(index + 1);
    });
    document.querySelectorAll("h4[data-closed-syllable]").forEach((heading) => {
      const consonant = heading.dataset.closedSyllable;
      const letter = heading.querySelector(".inline-hangul-letter");
      if (!letter) return;
      const text = [...heading.childNodes].filter(
        (child) => child.nodeType === 3,
      );
      if (text.length !== 2) return;
      const key = "Closed Syllables by " + consonant;
      const label = get(key, language) || key;
      const index = label.indexOf(consonant);
      if (index < 0) return;
      text[0].nodeValue = label.slice(0, index);
      text[1].nodeValue = label.slice(index + consonant.length);
    });
    document.querySelectorAll("h4[data-notes-letter]").forEach((heading) => {
      const consonant = heading.dataset.notesLetter;
      const letter = heading.querySelector(".inline-hangul-letter");
      if (!letter) return;
      const text = [...heading.childNodes].filter(
        (child) => child.nodeType === 3,
      );
      if (text.length !== 2) return;
      const key = "Notes on " + consonant + "*";
      const label = get(key, language) || key;
      const index = label.indexOf(consonant);
      if (index < 0) return;
      text[0].nodeValue = label.slice(0, index).replace(/\s$/, "\u00a0");
      text[1].nodeValue = label
        .slice(index + consonant.length)
        .replace(/^\s/, "\u00a0");
    });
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
    document
      .querySelectorAll(".module-nav-link[data-nav-title]")
      .forEach((link) => {
        const action =
          link.getAttribute("rel") === "prev" ? "Previous" : "Next";
        const title = link.getAttribute("data-nav-title");
        link.setAttribute(
          "aria-label",
          link.hasAttribute("data-nav-return")
            ? get(title, language) || title
            : (get(action, language) || action) +
                ": " +
                (get(title, language) || title),
        );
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
      const label = get("Settings", language) || "Settings";
      button.textContent = label;
      button.setAttribute("aria-label", label);
    }
  }
  function boundedVolume(value) {
    return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 1;
  }
  let volume = 1;
  try {
    const saved = localStorage.getItem("hundli-volume");
    if (saved !== null && saved.trim() !== "")
      volume = boundedVolume(Number(saved));
  } catch (error) {}
  window.HundliVolume = {
    get() {
      return volume;
    },
    set(value) {
      volume = boundedVolume(value);
      try {
        localStorage.setItem("hundli-volume", String(volume));
      } catch (error) {}
      return volume;
    },
  };
  window.HundliLocalization = {
    apply,
    getInitialLanguage,
    resolveInitialLanguage,
    translateText,
  };
})();
