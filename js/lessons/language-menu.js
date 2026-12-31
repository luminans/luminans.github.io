(function () {
  var LANGS = [
    ["en", "English", "en-US"],
    ["ko", "한국어", "ko-KR"],
    ["ja", "日本語", "ja-JP"],
    ["es", "Español", "es-ES"],
    ["zh", "中文", "zh-CN"],
    ["fr", "Français", "fr-FR"],
    ["de", "Deutsch", "de-DE"],
    ["pt", "Português", "pt-BR"],
    ["hi", "हिन्दी", "hi-IN"],
    ["ar", "العربية", "ar-SA"],
  ];

  var lang = window.HundliLocalization.getInitialLanguage();
  if (
    !LANGS.some(function (l) {
      return l[0] === lang;
    })
  )
    lang = "en";
  function norm(t) {
    return t.replace(/\s+/g, " ").trim();
  }
  var targets = [];
  document
    .querySelectorAll(
      ".lesson-bubble, h1, h2, h3, .lesson-step-label, .lesson-lead, caption",
    )
    .forEach(function (el) {
      var key = norm(el.textContent);
      var noteLink =
        el.classList.contains("lesson-bubble") && el.querySelector("a");
      if (noteLink)
        key = norm(
          el.textContent.slice(0, el.textContent.indexOf(noteLink.textContent)),
        );
      if (
        window.HundliKeywords.has(key) ||
        el.classList.contains("lesson-bubble")
      ) {
        targets.push({ el: el, key: key, html: el.innerHTML });
      }
    });
  function apply() {
    document.documentElement.lang = lang;
    targets.forEach(function (t) {
      var tr = lang !== "en" && window.HundliKeywords.get(t.key, lang);
      if (tr) {
        t.el.textContent = tr;
        var link = t.html.match(/<a [^>]*href="([^"]+)"[^>]*>/);
        if (link && t.el.classList.contains("lesson-bubble")) {
          var a = document.createElement("a");
          a.href = link[1];
          a.textContent =
            window.HundliKeywords.get("Detailed notes", lang) ||
            "Detailed notes";
          t.el.appendChild(document.createTextNode(" "));
          t.el.appendChild(a);
          t.el.appendChild(document.createTextNode("."));
        }
      } else {
        t.el.innerHTML = t.html;
      }
      if (t.el.classList.contains("lesson-bubble")) t.el.dir = "auto";
    });
    window.HundliLocalization.apply(lang);
    document.querySelectorAll(".hundli-lang-option").forEach(function (b) {
      b.setAttribute(
        "aria-checked",
        String(b.getAttribute("data-lang") === lang),
      );
    });
  }

  function setLanguage(code) {
    if (
      !LANGS.some(function (item) {
        return item[0] === code;
      })
    )
      return false;
    lang = code;
    try {
      localStorage.setItem("hundli-lang", lang);
    } catch (error) {}
    apply();
    return true;
  }
  window.HundliSettings = {
    setLanguage: setLanguage,
    languages: LANGS.map(function (item) {
      return item[0];
    }),
  };

  var wrap = document.createElement("li");
  wrap.className = "hundli-settings";
  var link = document.createElement("a");
  link.className = "hundli-settings-button";
  link.href = "pages/settings.html";
  link.textContent = window.HundliKeywords.get("Settings", lang) || "Settings";
  link.setAttribute("aria-label", link.textContent);
  wrap.appendChild(link);
  var nav = document.querySelector(".navbar-nav");
  if (nav) nav.appendChild(wrap);
  else {
    wrap.classList.add("hundli-settings-fixed");
    document.body.appendChild(wrap);
  }

  var list = document.querySelector("[data-settings-languages]");
  if (list) {
    LANGS.forEach(function (item) {
      var option = document.createElement("button");
      option.type = "button";
      option.className = "hundli-lang-option";
      option.setAttribute("role", "radio");
      option.setAttribute("data-lang", item[0]);
      option.textContent = item[1];
      option.addEventListener("click", function () {
        setLanguage(item[0]);
      });
      list.appendChild(option);
    });
  }
  apply();
  if (window.HundliVolume && typeof setLessonVolume === "function")
    setLessonVolume(window.HundliVolume.get());
  var slider = document.getElementById("speaker-volume");
  var output = document.getElementById("speaker-volume-value");
  if (slider && output) {
    function showVolume() {
      slider.value = String(Math.round(window.HundliVolume.get() * 100));
      output.textContent = slider.value + "%";
    }
    slider.addEventListener("input", function () {
      window.HundliVolume.set(Number(slider.value) / 100);
      if (typeof setLessonVolume === "function")
        setLessonVolume(window.HundliVolume.get());
      showVolume();
    });
    showVolume();
  }
})();
