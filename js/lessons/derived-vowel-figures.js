document
  .querySelectorAll("[data-derived-vowel-section]")
  .forEach(function (section) {
    // Two stacked bundles below the VOWELS WITH \u3163 AFTER table:
    // upper bundle = vowel with the tongue root raised, lower bundle
    // = the same base vowel (tongue root not raised) (e.g. \u3150 vs
    // \u314f), each with its own Speech Production profile and Letter
    // Formation. AFTER keeps both bundles visible for comparison.
    // BEFORE uses one figure for the complete glide-to-base transition.
    // Equal vertical strokes in Letter Formation for \u3154/\u3156:
    // their shared paths (codes 13/29) draw the left stroke
    // "M 90,0 v 50" but the right "M 100,3 v 47". Match the right
    // stroke (and the static table letters) until the shared JS
    // path table is fixed; see AGENT_NOTES.md.
    if (window.HangulConstants && HangulConstants.letterPaths) {
      [13, 29].forEach(function (code) {
        var d = HangulConstants.letterPaths[code];
        if (d)
          HangulConstants.letterPaths[code] = d.replace(
            "M 90,0 v 50",
            "M 90,3 v 47",
          );
      });
    }
    // Values: [base letter, base frame, raised letter, raised frame].
    var PAIRS = {
      "\u318d": ["\u318d", "02", "\u318e", "0a"],
      "\u318e": ["\u318d", "02", "\u318e", "0a"],
      "\u3161": ["\u3161", "03", "\u3162", "0b"],
      "\u3162": ["\u3161", "03", "\u3162", "0b"],
      "\u3163": ["\u3163", "01", "\u3163", "01"],
      "\u314f": ["\u314f", "04", "\u3150", "0c"],
      "\u3150": ["\u314f", "04", "\u3150", "0c"],
      "\u3153": ["\u3153", "05", "\u3154", "0d"],
      "\u3154": ["\u3153", "05", "\u3154", "0d"],
      "\u3157": ["\u3157", "06", "\u315a", "0e"],
      "\u315a": ["\u3157", "06", "\u315a", "0e"],
      "\u315c": ["\u315c", "07", "\u315f", "0f"],
      "\u315f": ["\u315c", "07", "\u315f", "0f"],
    };
    // Pre-iotation adds a glide before the base vowel. The base and
    // comparison share a tract profile while their letters differ.
    if (section.id === "vowels-before") {
      PAIRS = {};
      [
        ["ㅏ", "04", "ㅑ"],
        ["ㅓ", "05", "ㅕ"],
        ["ㅗ", "06", "ㅛ"],
        ["ㅜ", "07", "ㅠ"],
        ["ㅐ", "0c", "ㅒ"],
        ["ㅔ", "0d", "ㅖ"],
        ["ㅚ", "0e", "ᆈ"],
        ["ㅟ", "0f", "ᆔ"],
      ].forEach(function (pair) {
        var entry = [pair[0], pair[1], pair[2], pair[1]];
        PAIRS[pair[0]] = entry;
        PAIRS[pair[2]] = entry;
      });
    }
    var isBefore = section.id === "vowels-before";
    var baseImg = section.querySelector('[id$="base-speech-profile"]'),
      raisedImg = section.querySelector('[id$="raised-speech-profile"]'),
      baseLetter = section.querySelector('[id$="base-letter-formation"]'),
      raisedLetter = section.querySelector('[id$="raised-letter-formation"]');
    if ((!baseImg && !isBefore) || !raisedImg) return;
    var isAfter = section.id === "vowels-after";
    var column = (isBefore ? raisedImg : baseImg).closest(".col-md-6");
    if (!column) return;
    function profileSource(frame) {
      return frame === "07"
        ? "images/speech07-flat-profile.svg"
        : "images/speech" + frame + ".svg";
    }
    function showLetter(svg, letter) {
      if (!svg) return;
      if (!letter) {
        while (svg.lastChild) svg.removeChild(svg.lastChild);
        return;
      }
      var syllable = text2syllable(letter);
      if (syllable) {
        // Preserve the right cap when the shared click handler redraws this SVG.
        svg.hundliLetterViewBox = ["ㅔ", "ㅐ", "ㅖ", "ㅒ"].includes(letter)
          ? "-4 -4 108 108"
          : "0 0 100 100";
        insertPaths4Syllable(svg, syllable[0], syllable[1], syllable[2], null);
      }
    }
    // AFTER keeps both comparison canvases visible, initially without letters.
    // BEFORE uses the remaining figure for both the letter and articulation.
    if (baseImg)
      baseImg.setAttribute(
        "src",
        isAfter ? "images/speech04.svg" : "images/speech00.svg",
      );
    raisedImg.setAttribute(
      "src",
      isAfter ? "images/speech0c.svg" : "images/speech00.svg",
    );
    showLetter(baseLetter, "");
    showLetter(raisedLetter, "");
    column.addEventListener("click", function (event) {
      // A click anywhere in the cell counts, not only on the glyph.
      var cell = event.target.closest("td"),
        target =
          event.target.closest(".syltab") ||
          (cell && cell.querySelector(".syltab"));
      if (!target) return;
      var text = (
        target.getAttribute("data-original-text") ||
        target.textContent ||
        ""
      ).trim();
      if (text.length !== 1) return;
      var pair = PAIRS[text];
      if (isBefore) {
        raisedImg.setAttribute(
          "src",
          pair ? profileSource(pair[3]) : "images/speech00.svg",
        );
        showLetter(raisedLetter, pair ? text : "");
        return;
      }
      if (pair) {
        baseImg.setAttribute("src", profileSource(pair[1]));
        raisedImg.setAttribute("src", profileSource(pair[3]));
        showLetter(baseLetter, pair[0]);
        showLetter(raisedLetter, pair[2]);
      }
    });
  });
