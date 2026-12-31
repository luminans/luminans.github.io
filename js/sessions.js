// Shared session cards and navigation. Add sessions here in teaching order.
var HundliSessions = (function () {
  "use strict";
  var entries = [
    {
      href: "sessions/hundlism.html",
      title: "Hundlism",
      icon: '<img src="images/hundlipattern.svg" height="75px" />',
      description:
        "Hundlism condenses phonetics and Hangul design into trilayered process and reality.",
    },
    {
      href: "sessions/primitive_letters/index.html",
      title: "Primitive Letters",
      icon: '<table align="center">\r\n              <tbody style="text-align: center">\r\n                <tr>\r\n                  <td>\r\n                    <img\r\n                      src="images/primitiveletters_dot.svg"\r\n                      style="margin: 3px"\r\n                      height="35px"\r\n                    />\r\n                  </td>\r\n                  <td>\r\n                    <img\r\n                      src="images/primitiveletters_horizontal_line.svg"\r\n                      style="margin: 3px"\r\n                      height="35px"\r\n                    />\r\n                  </td>\r\n                  <td>\r\n                    <img\r\n                      src="images/primitiveletters_vertical_line.svg"\r\n                      style="margin: 3px"\r\n                      height="35px"\r\n                    />\r\n                  </td>\r\n                </tr>\r\n                <tr>\r\n                  <td>\r\n                    <img\r\n                      src="images/primitiveletters_circle.svg"\r\n                      style="margin: 3px"\r\n                      height="35px"\r\n                    />\r\n                  </td>\r\n                  <td>\r\n                    <img\r\n                      src="images/primitiveletters_square.svg"\r\n                      style="margin: 3px"\r\n                      height="35px"\r\n                    />\r\n                  </td>\r\n                  <td>\r\n                    <img\r\n                      src="images/primitiveletters_triangle.svg"\r\n                      style="margin: 3px"\r\n                      height="35px"\r\n                    />\r\n                  </td>\r\n                </tr>\r\n              </tbody>\r\n            </table>',
      description:
        "The primitive letters compose primitive syllables with the dot, lines, and basic shapes.",
    },
    {
      href: "sessions/basic_vowels.html",
      title: "Basic Vowels",
      icon: '<img src="images/basicvowels.svg" height="75px" />',
      description:
        "Cooing vowel letters outline their emotional directions with a dot and line.",
    },
    {
      href: "sessions/basic_consonants.html",
      title: "Basic Consonants",
      icon: '<img src="images/basicconsonants.svg" height="75px" />',
      description:
        "Tongue consonant letters outline the tongue shapes when making their sounds.",
    },
    {
      href: "sessions/derived_vowels.html",
      title: "Derived Vowels",
      icon: '<img src="images/derivedvowels.svg" height="75px" />',
      description:
        "The derived vowels with the tongue back raised add a dot or a vertical line to their base letters.",
    },
    {
      href: "sessions/derived_consonants.html",
      title: "Derived Consonants",
      // Windows-rendered icon artwork avoids platform-dependent SVG font fallback.
      icon: '<img src="images/derivedconsonants-icon.png" height="75px" />',
      description:
        "Derivative consonants with stronger airflow add one or two strokes to thier base letters.",
    },
    {
      href: "sessions/composite_vowels.html",
      title: "Composite Vowels",
      icon: '<img src="images/compositevowels-icon.png" height="75px" />',
      description:
        "A composite vowel forms a big vowel as its sound forms a complex vowel.",
    },
    {
      href: "sessions/composite_consonants.html",
      title: "Tense Consonants",
      icon: '<img src="images/compositeconsonants.svg" height="75px" />',
      description: "All tensed consonants put their base letters side by side.",
    },
    {
      href: "sessions/hangul_wing.html",
      title: "Hangul Wing",
      icon: '<img src="images/graduateicon.svg" height="75px" />',
      description:
        "Hangul Wing cubistically organizes simple letters in vowel and consonant tables.",
    },
  ];

  // Keep word boundaries and accents in localized session titles.
  function formatMenuTitle(title, language) {
    var locale = language.split("-")[0];
    if (locale !== "en") return title;
    var smallWords = {
      en: ["of", "and", "the"],
    };
    return title
      .trim()
      .split(/\s+/u)
      .map(function (word, index) {
        var lower = word.toLocaleLowerCase(language);
        if (index && smallWords[locale].includes(lower)) return lower;
        return lower.replace(/(^|-)(\p{L})/gu, function (_, prefix, letter) {
          return prefix + letter.toLocaleUpperCase(language);
        });
      })
      .join(" ");
  }

  var sessionMenuOrder = [
    "sessions/hundlism.html",
    "sessions/primitive_letters/index.html",
    "sessions/basic_vowels.html",
    "sessions/basic_consonants.html",
    "sessions/derived_vowels.html",
    "sessions/derived_consonants.html",
    "sessions/composite_vowels.html",
    "sessions/composite_consonants.html",
    "sessions/hangul_wing.html",
  ];

  function orderSessions(list) {
    function rank(session) {
      var index = sessionMenuOrder.indexOf(session.href);
      return index < 0 ? sessionMenuOrder.length : index;
    }
    return list.slice().sort(function (a, b) {
      return rank(a) - rank(b);
    });
  }

  function renderCards(container) {
    if (!container) return;
    entries.forEach(function (session) {
      var card = document.createElement("div");
      card.className = "module-card";
      var link = document.createElement("a");
      link.href = session.href;
      link.innerHTML = session.icon;
      link.setAttribute("aria-label", session.title);
      var title = document.createElement("h4");
      title.textContent = session.title;
      var description = document.createElement("p");
      description.textContent = session.description;
      card.append(link, title, description);
      container.appendChild(card);
    });
  }

  function installMenu() {
    var link = document.querySelector('.navbar-nav a[href$="#sessions"]');
    if (!link || link.parentElement.querySelector(".sessions-toggle")) return;
    var item = link.parentElement;
    item.classList.add("sessions-nav");
    link.id = link.id || "sessions-nav-link";
    var toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "sessions-toggle";
    toggle.setAttribute("aria-labelledby", link.id);
    toggle.setAttribute("aria-controls", "sessions-menu");
    toggle.setAttribute("aria-expanded", "false");
    var arrow = document.createElement("span");
    arrow.className = "sessions-caret";
    arrow.setAttribute("aria-hidden", "true");
    toggle.appendChild(arrow);
    var menu = document.createElement("ul");
    menu.id = "sessions-menu";
    menu.className = "sessions-menu";
    menu.hidden = true;
    orderSessions(entries).forEach(function (session) {
      var row = document.createElement("li");
      var destination = document.createElement("a");
      destination.href = session.href;
      var icon = document.createElement("span");
      icon.className = "sessions-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.innerHTML = session.icon;
      var title = document.createElement("span");
      title.textContent = session.title;
      if (window.HundliLocalization) {
        window.HundliLocalization.translateText(
          title.firstChild,
          document.documentElement.lang || "en",
        );
      }
      title.className = "sessions-menu-title";
      title.firstChild.nodeValue = formatMenuTitle(
        title.firstChild.nodeValue,
        document.documentElement.lang || "en",
      );
      destination.append(icon, title);
      row.appendChild(destination);
      menu.appendChild(row);
    });
    function close() {
      menu.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
    }
    toggle.addEventListener("click", function () {
      if (!menu.hidden) close();
      else {
        menu.hidden = false;
        toggle.setAttribute("aria-expanded", "true");
      }
    });
    menu.addEventListener("click", function (event) {
      if (event.target.closest("a")) close();
    });
    link.addEventListener("click", close);
    document.addEventListener("click", function (event) {
      if (!item.contains(event.target)) close();
    });
    item.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !menu.hidden) {
        close();
        toggle.focus();
      }
    });
    link.insertAdjacentElement("afterend", toggle);
    item.appendChild(menu);
  }

  // Align the fixed bar with the bottom of the banner, preserving the gap
  // above the first session icon.
  function alignHomeSessions() {
    var hero = document.querySelector(".home-hero");
    var icon = document.querySelector(".module-grid .module-card > a");
    var bar = document.querySelector(".navbar-fixed-top");
    if (!hero || !icon || !bar) return false;
    window.scrollBy({
      top:
        hero.getBoundingClientRect().bottom -
        bar.getBoundingClientRect().bottom,
      behavior: "instant",
    });
    return true;
  }

  function installHomeSessionsNavigation() {
    var hero = document.querySelector(".home-hero");
    var link = document.querySelector('.navbar-nav a[href="#sessions"]');
    if (!hero || !link) return;
    link.addEventListener("click", function (event) {
      if (
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey ||
        event.button > 0
      )
        return;
      event.preventDefault();
      if (window.location.hash !== "#sessions")
        window.history.pushState(null, "", "#sessions");
      var panel = document.querySelector("#myNavbar");
      if (panel && window.jQuery) {
        var menu = window.jQuery(panel);
        if (panel.classList.contains("collapsing")) {
          if (panel.getAttribute("aria-expanded") === "true") {
            menu.one("shown.bs.collapse", function () {
              menu
                .one("hidden.bs.collapse", alignHomeSessions)
                .collapse("hide");
            });
          } else {
            menu.one("hidden.bs.collapse", alignHomeSessions);
          }
          return;
        }
        if (panel.classList.contains("in")) {
          menu.one("hidden.bs.collapse", alignHomeSessions).collapse("hide");
          return;
        }
      }
      alignHomeSessions();
    });
    function alignHash() {
      if (window.location.hash === "#sessions") alignHomeSessions();
    }
    window.addEventListener("hashchange", alignHash);
    window.addEventListener("load", alignHash);
    // Browser history restoration can scroll after load and pageshow.
    window.addEventListener("pageshow", function () {
      window.setTimeout(alignHash, 0);
    });
  }

  function installMobileNavigation() {
    var toggle = document.querySelector(".navbar-toggle[data-target]");
    if (!toggle || !toggle.getAttribute) return;
    var panel = document.querySelector(toggle.getAttribute("data-target"));
    if (!panel) return;
    document.addEventListener("click", function (event) {
      if (
        window.matchMedia("(max-width: 767px)").matches &&
        panel.classList.contains("in") &&
        !panel.contains(event.target) &&
        !toggle.contains(event.target)
      ) {
        toggle.click();
      }
    });
  }

  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", function () {
      installMenu();
      installMobileNavigation();
      installHomeSessionsNavigation();
    });
  }
  return {
    renderCards: renderCards,
    installMenu: installMenu,
    alignHomeSessions: alignHomeSessions,
    installHomeSessionsNavigation: installHomeSessionsNavigation,
    installMobileNavigation: installMobileNavigation,
    orderSessions: orderSessions,
    formatMenuTitle: formatMenuTitle,
  };
})();
