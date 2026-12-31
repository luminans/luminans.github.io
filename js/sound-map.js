/*global char2syllable, makeSVGPaths, originalLetterPaths*/
// Primitive consonants meet the open throat at the gesture boundary.
function primitiveBoundaryFrames(stage, opening, lasting, closing) {
  if ((stage !== "opening" || !opening) && (stage !== "closing" || !closing))
    return null;
  var timeline = speechStageTimeline(
    opening,
    lasting,
    closing,
    SPEECH_ANIMATION_INTERVAL,
  );
  if (stage === "opening") {
    var onset = timeline.opening;
    return [
      [onset.start, homorganicSound(opening)],
      [onset.start + onset.duration, 0x80],
    ];
  }
  var end = timeline.closing;
  return [
    [end.start, 0x80],
    [
      end.start + end.duration * 0.35,
      homorganicSound(identicalClosing(closing)),
    ],
  ];
}
(function () {
  "use strict";

  var maps = HangulHtmlConstants.lessonMaps;

  var primitiveLetterPaths = HangulHtmlConstants.primitiveLetterPaths;
  var primitiveTableCodes = HangulHtmlConstants.primitiveTableCodes;

  function setPrimitiveGlyph(container, glyph, stage) {
    var ns = "http://www.w3.org/2000/svg",
      svg = document.createElementNS(ns, "svg"),
      path = document.createElementNS(ns, "path"),
      pattern = document.createElement("img");
    container.dataset.stage = stage;
    pattern.className = "sound-letter-pattern";
    pattern.src = HundliResources.images["hundli-pattern"];
    pattern.alt = "";
    pattern.setAttribute("aria-hidden", "true");
    svg.setAttribute(
      "viewBox",
      stage === "opening" || stage === "closing" ? "0 0 100 40" : "0 0 100 100",
    );
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.classList.add("sound-letter-svg");
    if (glyph === "\u3163") svg.classList.add("sound-letter-vertical");
    if (glyph === "\u318d") svg.classList.add("sound-letter-dot");
    path.setAttribute("d", primitiveLetterPaths[glyph]);
    path.classList.add("sound-letter-ink");
    var outline = path.cloneNode(false);
    outline.classList.add("sound-letter-outline");
    svg.appendChild(path);
    svg.insertBefore(outline, path);
    container.appendChild(pattern);
    container.appendChild(svg);
  }

  function makeTableLetterSVG(glyph) {
    var ns = "http://www.w3.org/2000/svg",
      primitiveCode = primitiveTableCodes[glyph],
      syllable =
        typeof primitiveCode === "number"
          ? "ㆍㅡㅣ".indexOf(glyph) >= 0
            ? [0, primitiveCode, 0]
            : [primitiveCode, 0, 0]
          : typeof char2syllable === "function"
            ? char2syllable(glyph.charCodeAt(0))
            : null,
      paths = [],
      svg,
      closingTranslation;
    if (!syllable || syllable.length < 3 || typeof makeSVGPaths !== "function")
      return null;
    closingTranslation = syllable[2] ? [0, 60] : [0, 0];
    function addLetterLayer(code, translation) {
      if (!code) return;
      // The old ieung has a stem above its circular body.
      var d =
        originalLetterPaths[code] ||
        (code === 0x84
          ? "M 50,0 v 7 M 50,7 A20,14 0 1,0 50,35 A20,14 0 1,0 50,7"
          : null);
      if (d) paths = paths.concat(makeSVGPaths(d, translation));
    }
    addLetterLayer(syllable[0], [0, 0]);
    if (syllable[1] & 0x20) {
      var simpleVowel = syllable[1] & 0x1f,
        flatVowel = simpleVowel & 0xf7;
      addLetterLayer(flatVowel + 2, [0, 0]);
      addLetterLayer(simpleVowel, [0, 0]);
    } else {
      addLetterLayer(syllable[1], [0, 0]);
    }
    if (syllable[2] >= 0x100 && typeof makeClosingLetterPaths === "function") {
      paths = paths.concat(
        makeClosingLetterPaths(syllable[2], closingTranslation),
      );
    } else {
      addLetterLayer(closingLetterCode(syllable[2]), closingTranslation);
    }
    if (!paths || !paths.length) return null;

    svg = document.createElementNS(ns, "svg");
    svg.classList.add("table-hangul-svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.setAttribute("viewBox", "0 0 100 100");
    paths.forEach(function (path) {
      svg.appendChild(path);
    });
    return svg;
  }

  function copyableHangul(text) {
    // Legacy font glyphs are decoded for copying, while their original
    // codes remain available to the sound player.
    var initials = {
        128: "ᄋ",
        129: "ᄆ",
        130: "ᄉ",
        131: "ᄂ",
        132: "ᅌ",
        134: "ᄇ",
        135: "ᄌ",
        136: "ᄃ",
        137: "ᄀ",
        138: "ᄒ",
        139: "ᄑ",
        140: "ᄎ",
        141: "ᄐ",
        142: "ᄏ",
        143: "ᄅ",
      },
      vowels = { 1: "ᅵ", 2: "ᆞ", 3: "ᅳ" },
      finals = { 193: "ᆨ", 194: "ᆩ", 195: "ᆫ", 196: "ᇰ", 207: "ᆯ" };
    return Array.from(text)
      .map(function (character) {
        var code = character.charCodeAt(0),
          syllable;
        if (
          code < 0xe000 ||
          code > 0xf8ff ||
          typeof char2syllable !== "function"
        )
          return character;
        syllable = char2syllable(code);
        if (
          !syllable ||
          (syllable[0] && !initials[syllable[0]]) ||
          (syllable[1] && !vowels[syllable[1]]) ||
          (syllable[2] && !finals[syllable[2]])
        )
          return character;
        return (
          (initials[syllable[0]] || "") +
          (vowels[syllable[1]] || "") +
          (finals[syllable[2]] || "")
        ).normalize("NFC");
      })
      .join("");
  }

  // Preserve carefully aligned lesson glyphs when a table supplies its path.
  function storedTableLetterSVG(cell) {
    var path = cell.getAttribute("data-glyph-path"),
      viewBox = cell.getAttribute("data-glyph-viewbox");
    if (!path || !viewBox) return null;
    var ns = "http://www.w3.org/2000/svg",
      svg = document.createElementNS(ns, "svg"),
      stroke = document.createElementNS(ns, "path");
    svg.classList.add("table-hangul-svg");
    svg.setAttribute("viewBox", viewBox);
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    stroke.setAttribute("d", path);
    svg.appendChild(stroke);
    return svg;
  }

  function renderTableHangulAsSVG() {
    document
      .querySelectorAll(
        ".article table .syltab, .composite-opening-table .cyltab",
      )
      .forEach(function (cell) {
        var text = (cell.textContent || "").trim(),
          chars,
          glyphs,
          hasSVG = false;
        if (!text || cell.dataset.svgLetterRendered === "true") return;
        chars = Array.from(text);
        glyphs = document.createElement("span");
        glyphs.className = "table-hangul-glyphs";
        chars.forEach(function (character) {
          var svg =
            (chars.length === 1 && storedTableLetterSVG(cell)) ||
            makeTableLetterSVG(character);
          if (svg) {
            if (cell.closest(".vowel-figure-label")) {
              if (character === "ㆍ") {
                svg.setAttribute("viewBox", "40 40 20 20");
                svg.classList.add("vowel-dot-label");
              } else if (character === "ㅗ" || character === "ㅡ") {
                svg.setAttribute("viewBox", "15 35 70 25");
                svg.classList.add("vowel-horizontal-label");
              } else {
                svg.setAttribute("viewBox", "65 0 35 55");
              }
            }
            glyphs.appendChild(svg);
            hasSVG = true;
          } else {
            glyphs.appendChild(document.createTextNode(character));
          }
        });
        if (!hasSVG) return;
        cell.dataset.originalText = text;
        cell.dataset.svgLetterRendered = "true";
        cell.setAttribute("aria-label", copyableHangul(text));
        while (cell.firstChild) cell.removeChild(cell.firstChild);
        var copyText = document.createElement("span");
        copyText.className = "hangul-copy-text";
        copyText.textContent = copyableHangul(text);
        glyphs.appendChild(copyText);
        cell.appendChild(glyphs);
      });
  }

  function enableHangulCopy() {
    document.addEventListener("copy", function (event) {
      var selection = window.getSelection();
      if (
        !selection ||
        selection.isCollapsed ||
        !selection.rangeCount ||
        !event.clipboardData
      )
        return;
      var fragment = selection.getRangeAt(0).cloneContents();
      if (!fragment.querySelector(".hangul-copy-text, .table-hangul-svg"))
        return;
      fragment.querySelectorAll("svg").forEach(function (svg) {
        svg.remove();
      });
      event.clipboardData.setData("text/plain", fragment.textContent);
      event.preventDefault();
    });
  }

  function addNoClosingCross(card) {
    var ns = "http://www.w3.org/2000/svg",
      svg = document.createElementNS(ns, "svg"),
      path = document.createElementNS(ns, "path"),
      outline;
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("aria-hidden", "true");
    svg.classList.add("sound-card-cross");
    path.setAttribute(
      "d",
      "M 16.059,16.059 L 83.941,83.941 M 83.941,16.059 L 16.059,83.941",
    );
    path.classList.add("sound-card-cross-ink");
    outline = path.cloneNode(false);
    outline.classList.add("sound-card-cross-outline");
    svg.appendChild(outline);
    svg.appendChild(path);
    card.appendChild(svg);
  }

  function makePanel(config) {
    var section = document.createElement("section");
    section.className = "sound-map";
    section.setAttribute("aria-labelledby", "sound-map-title");
    section.innerHTML =
      '<h2 id="sound-map-title"></h2><p class="sound-map-intro"></p><div class="sound-map-stage-row"></div><div class="sound-map-letter-area"><p class="sound-map-status" role="status" aria-live="polite"></p></div>';
    section.querySelector("h2").textContent = config.title;
    if (config.intro) {
      section.querySelector(".sound-map-intro").textContent =
        config.intro +
        " The side view animates the mouth and tongue during pronunciation.";
    } else {
      section.querySelector(".sound-map-intro").remove();
    }

    var stageRow = section.querySelector(".sound-map-stage-row");
    var restingFrame = config.stageLists ? "80" : "02";
    var stages = [
      ["opening", "Opening sound", restingFrame],
      ["lasting", "Lasting sound", restingFrame],
      ["closing", "Closing sound", restingFrame],
    ];
    if (config.stageLists) stageRow.classList.add("sound-map-stage-list");
    stages.forEach(function (stage) {
      var stageContainer = document.createElement(
        config.stageLists ? "section" : "div",
      );
      if (config.stageLists) {
        stageContainer.className = "sound-map-stage";
        stageContainer.dataset.stage = stage[0];
      }
      var figure = document.createElement("figure");
      figure.className = "sound-map-profile";
      figure.innerHTML =
        '<div class="sagittal-profile" role="img"><img class="sound-map-articulation" src="' +
        HundliResources.images["speech-" + stage[2]] +
        '" alt=""></div>';
      figure.dataset.stage = stage[0];
      figure
        .querySelector(".sagittal-profile")
        .setAttribute(
          "aria-label",
          stage[1] + " articulation reference profile",
        );
      figure.dataset.stageLabel = stage[1];
      if (!config.omitStageCaptions) {
        var caption = document.createElement("figcaption");
        caption.textContent = stage[1];
        figure.appendChild(caption);
      }
      if (config.profileOrientation === "left")
        figure.querySelector(".sagittal-profile").classList.add("profile-left");
      stageContainer.appendChild(figure);
      if (config.stageLists) {
        var letterList = document.createElement("div");
        letterList.className = "sound-map-stage-letters";
        config.stageLists[stage[0]].forEach(function (item) {
          if (item[2]) {
            var unavailable = document.createElement("span");
            unavailable.className =
              "sound-map-letter sound-map-letter-disabled sound-map-letter-no-closing";
            unavailable.setAttribute(
              "aria-label",
              "The throat sound has no closing form",
            );
            unavailable.innerHTML = '<span class="sound-glyph"></span>';
            setPrimitiveGlyph(
              unavailable.querySelector(".sound-glyph"),
              item[0],
              stage[0],
            );
            addNoClosingCross(unavailable.querySelector(".sound-glyph"));
            letterList.appendChild(unavailable);
            return;
          }
          var button = document.createElement("button");
          button.className = "sound-card sound-map-letter";
          button.type = "button";
          button.setAttribute("aria-pressed", "false");
          button.setAttribute(
            "aria-label",
            "Hear primitive letter " + item[0] + ", " + item[1],
          );
          button.dataset.letter = item[0];
          button.innerHTML = '<span class="sound-glyph"></span>';
          setPrimitiveGlyph(
            button.querySelector(".sound-glyph"),
            item[0],
            stage[0],
          );
          letterList.appendChild(button);
        });
        stageContainer.appendChild(letterList);
      }
      stageRow.appendChild(stageContainer);
    });

    window.renderModuleStageProfiles = function (
      opening,
      lasting,
      closing,
      playback,
      selectedStage,
    ) {
      var stageSounds = {
        opening: [opening, 0, 0],
        lasting: [0, lasting, 0],
        closing: [0, 0, closing],
      };
      section.querySelectorAll(".sound-map-profile").forEach(function (figure) {
        var sounds = stageSounds[figure.dataset.stage],
          profile = figure.querySelector(".sound-map-articulation"),
          hasSound =
            config.stageLists && selectedStage
              ? figure.dataset.stage === selectedStage
              : sounds[0] || sounds[1] || sounds[2];
        figure
          .querySelector(".sagittal-profile")
          .setAttribute(
            "aria-label",
            figure.dataset.stageLabel +
              (hasSound ? " animating" : " reference profile"),
          );
        if (
          config.stageLists &&
          selectedStage &&
          figure.dataset.stage !== selectedStage
        ) {
          resetSpeechProfile(profile, true);
          return;
        }
        if (typeof renderSpeech === "function") {
          if (playback && playback.articulationClock)
            renderSpeech(
              profile,
              opening,
              lasting,
              closing,
              playback,
              figure.dataset.stage,
              false,
              !!config.stageLists,
              primitiveBoundaryFrames(
                figure.dataset.stage,
                opening,
                lasting,
                closing,
              ),
            );
          else
            renderSpeech(
              profile,
              sounds[0],
              sounds[1],
              sounds[2],
              null,
              figure.dataset.stage,
              false,
              !!config.stageLists,
              primitiveBoundaryFrames(
                figure.dataset.stage,
                sounds[0],
                sounds[1],
                sounds[2],
              ),
            );
        }
      });
    };

    function activateCard(button) {
      if (!button || !section.contains(button)) return;
      var glyph = button.dataset.letter;
      if (
        typeof char2syllable !== "function" ||
        typeof renderSound !== "function"
      ) {
        section.querySelector(".sound-map-status").textContent =
          "Audio is unavailable in this browser. The profile stages still show the articulation positions.";
        return;
      }
      var sounds = char2syllable(glyph.charCodeAt(0));
      if (!sounds) {
        section.querySelector(".sound-map-status").textContent =
          "No audio sample is available for " + glyph + ".";
        return;
      }
      section.querySelectorAll(".sound-card").forEach(function (card) {
        card.setAttribute("aria-pressed", "false");
      });
      button.setAttribute("aria-pressed", "true");
      section.querySelector(".sound-map-status").textContent = "";
      var playback = renderSound(sounds[0], sounds[1], sounds[2]);
      window.renderModuleStageProfiles(
        sounds[0],
        sounds[1],
        sounds[2],
        playback,
        button.querySelector(".sound-glyph").dataset.stage,
      );
    }
    var pointerCard = null;
    if (config.stageLists) {
      section.addEventListener("pointerdown", function (event) {
        pointerCard = null;
        if (
          event.pointerType !== "mouse" ||
          event.button !== 0 ||
          event.isPrimary === false
        )
          return;
        pointerCard = event.target.closest(".sound-card");
        activateCard(pointerCard);
      });
      section.addEventListener("pointerup", function (event) {
        if (event.pointerType !== "touch" && event.pointerType !== "pen")
          return;
        if (event.isPrimary === false) return;
        pointerCard = event.target.closest(".sound-card");
        activateCard(pointerCard);
      });
    }
    section.addEventListener("click", function (event) {
      var button = event.target.closest(".sound-card");
      if (event.detail && button && button === pointerCard) {
        pointerCard = null;
        return;
      }
      activateCard(button);
    });

    if (!config.stageLists) {
      var groupSection = document.createElement("section");
      groupSection.className = "sound-map-group";
      var grid = document.createElement("div");
      grid.className = "sound-map-grid";
      groupSection.appendChild(grid);
      section.querySelector(".sound-map-letter-area").appendChild(groupSection);

      config.items.forEach(function (item) {
        var button = document.createElement("button");
        button.className = "sound-card";
        button.type = "button";
        button.setAttribute("aria-pressed", "false");
        button.setAttribute("aria-label", "Hear " + item[0] + ", " + item[1]);
        button.dataset.letter = item[0];
        button.innerHTML =
          '<span class="sound-glyph"></span><span class="sound-cue"></span><span class="sound-listen">Tap to hear</span>';
        button.querySelector(".sound-glyph").textContent = item[0];
        button.querySelector(".sound-cue").textContent = item[1];
        grid.appendChild(button);
      });
    }
    return section;
  }

  function initialize() {
    // Warm the oral-tract images on every lesson, including pages without
    // a primitive-stage panel.
    if (typeof preloadSpeechProfiles === "function") preloadSpeechProfiles();
    var article = document.querySelector("article[data-sound-map]");
    renderTableHangulAsSVG();
    if (!article) return;
    enableHangulCopy();
    var config = maps[article.dataset.soundMap];
    if (!config) return;
    if (config.hidePanel) return;
    var title = article.querySelector("h1");
    var titleRow = title && title.closest(".title-row");
    var titleContainer = titleRow && titleRow.closest(".container");
    if (!titleRow || !titleContainer) return;

    var panel = makePanel(config);
    var leadFeature =
      article.querySelector(".speech-graphic-feature") || titleRow;
    leadFeature.parentNode.insertBefore(panel, leadFeature.nextElementSibling);
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", initialize);
  else initialize();
})();
