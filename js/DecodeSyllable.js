/*jslint browser: true*/
/*global $, renderSound, renderSpeech, insertPaths4Syllable, playFullSyllable*/

var HANGUL_OFFSET = HangulConstants.unicode.firstSyllable,
  OPENING = HangulConstants.letters.opening,
  LASTING = HangulConstants.letters.lasting,
  CLOSING = HangulConstants.letters.closing;

function isHangul(c) {
  return HANGUL_OFFSET <= c && c <= HangulConstants.unicode.lastSyllable;
}

// Compound finals use a separate range so both written consonants survive
// decoding. Their components retain the existing single-letter sound codes.
function compoundClosingParts(sound) {
  if (sound < 0x100 || !Array.isArray(CLOSING[sound - 0x100])) return null;
  var codes = HangulConstants.closingCodes;
  return CLOSING[sound - 0x100].map(function (letter) {
    return codes[letter];
  });
}

function closingLetterCode(sound) {
  if (sound === 0xd9) return 0xa9;
  if (sound === 0xd2) return 0xa2;
  return sound >= 0x100 ? sound : sound & 0xbf;
}

function char2syllable(char) {
  var str = String.fromCharCode(char),
    result,
    charset = [],
    syllable = [];

  var code = char - HANGUL_OFFSET,
    closing = code % HangulConstants.unicode.closingCount,
    lasting =
      Math.floor(code / HangulConstants.unicode.closingCount) %
      HangulConstants.unicode.vowelCount,
    opening = Math.floor(
      code /
        HangulConstants.unicode.closingCount /
        HangulConstants.unicode.vowelCount,
    );

  if (isHangul(char)) {
    charset = HangulConstants.modernCharacters;

    // Composite vowels combine a horizontal and a vertical vowel.
    var compositeVowels = HangulConstants.compositeVowels;
    var openingCodes = HangulConstants.openingCodes;
    syllable.push(openingCodes[opening]);
    syllable.push(
      compositeVowels[lasting] || charset.indexOf(LASTING[lasting]),
    );
    if (Array.isArray(CLOSING[closing])) syllable.push(0x100 + closing);
    else {
      var finalCode = charset.indexOf(CLOSING[closing]);
      syllable.push(finalCode ? finalCode | 0x40 : 0);
    }
  } else {
    syllable = HangulConstants.legacyCharacters[char];
  }
  return syllable;
}

var isIdleArticulation = true;

// Decode the decomposed archaic syllable as one unit.
function text2syllable(text) {
  var chars = Array.from(text);
  var initial = chars[0]?.charCodeAt(0);
  if (
    initial >= 0x1100 &&
    initial <= 0x1112 &&
    chars.length >= 2 &&
    chars.length <= 3 &&
    (chars.length === 2 ||
      (chars[2].charCodeAt(0) >= 0x11a8 && chars[2].charCodeAt(0) <= 0x11ff))
  ) {
    var medial = chars[1].charCodeAt(0);
    var vowel = HangulConstants.archaicInitialVowels[chars[1]];
    if (vowel === undefined && medial >= 0x1161 && medial <= 0x1175)
      vowel = char2syllable(HANGUL_OFFSET + (medial - 0x1161) * 28)[1];
    var tail = chars[2] ? char2syllable(chars[2].charCodeAt(0)) : [0, 0, 0];
    if (vowel && tail && (!chars[2] || tail[2]))
      return [HangulConstants.openingCodes[initial - 0x1100], vowel, tail[2]];
  }
  if (chars[0] === "ᅌ" && chars.length >= 2 && chars.length <= 3) {
    var vowels = HangulConstants.archaicInitialVowels,
      vowel = vowels[chars[1]],
      final = chars[2] ? char2syllable(chars[2].charCodeAt(0)) : [0, 0, 0];
    if (vowel && final && (!chars[2] || final[2]))
      return [0x84, vowel, final[2]];
  }
  if (
    chars.length === 2 &&
    /[가-힣]/.test(chars[0]) &&
    /[ᆨ-ᇿ]/.test(chars[1])
  ) {
    var base = char2syllable(chars[0].charCodeAt(0)),
      closing = char2syllable(chars[1].charCodeAt(0));
    if (base && !base[2] && closing && closing[2])
      return [base[0], base[1], closing[2]];
  }
  return char2syllable(text.charCodeAt(0));
}

function splitSpeechSyllables(text) {
  return text.match(/[ᄀ-ᅟ][ᅠ-ᆧ][ᆨ-ᇿ]?|[가-힣][ᆨ-ᇿ]?|[\s\S]/g) || [];
}

// Keep the visible speech/letter figures and their captions below the fixed menu.
function scrollToAssociatedFigure(target) {
  var column = target.closest(".col-md-6");
  if (!column) return;
  var figures = Array.from(
    column.querySelectorAll("figure.figure-center"),
  ).filter(function (figure) {
    return (
      figure.querySelector("img") &&
      figure.querySelector("svg") &&
      figure.getClientRects().length
    );
  });
  if (!figures.length) return;
  var top = Math.min.apply(
    null,
    figures.map(function (figure) {
      return figure.getBoundingClientRect().top;
    }),
  );
  var navbar = document.querySelector(".navbar-fixed-top");
  var clearance = navbar
    ? Math.max(0, navbar.getBoundingClientRect().bottom)
    : 0;
  if (top < clearance)
    window.scrollBy({ top: top - clearance, behavior: "instant" });
}

// Playback must work even in tables without an articulation image.
document.addEventListener("click", function (event) {
  var target = event.target.closest(".syltab");
  if (
    !target ||
    target.closest(".vowel-sound-figure") ||
    (window.getSelection && !window.getSelection().isCollapsed)
  )
    return;
  var text =
    target.getAttribute("data-syllable-text") ||
    target.getAttribute("data-original-text") ||
    target.textContent.trim();
  if (!text) return;
  if (target.hasAttribute("data-play-syllables")) {
    playSyllableSequence(text);
    return;
  }
  var syllable = text2syllable(text),
    container = target.closest(".col-md-6"),
    img = container && container.querySelector(".articulatespeech"),
    svg = container && container.querySelector(".letterformation");
  if (
    !syllable ||
    syllable.length !== 3 ||
    syllable.some(function (n) {
      return n < 0;
    })
  )
    return;
  var soundsFinished = renderSound(syllable[0], syllable[1], syllable[2]);
  var before = target.closest("#vowels-before"),
    directVowel = !!(before && syllable[1] & 0x10);
  if (before) {
    img = before.querySelector("#before-raised-speech-profile");
    svg = before.querySelector("#before-raised-letter-formation");
  }
  if (img) {
    if (directVowel)
      renderSpeech(
        img,
        syllable[0],
        syllable[1],
        syllable[2],
        soundsFinished,
        null,
        true,
      );
    else
      renderSpeech(img, syllable[0], syllable[1], syllable[2], soundsFinished);
  }
  if (typeof window.renderModuleStageProfiles === "function") {
    window.renderModuleStageProfiles(
      syllable[0],
      syllable[1],
      syllable[2],
      soundsFinished,
    );
  }
  if (svg)
    insertPaths4Syllable(
      svg,
      syllable[0],
      syllable[1],
      syllable[2],
      soundsFinished,
      target.closest(".composite-closing-table")
        ? target.querySelector(".table-hangul-svg")
        : null,
    );
  if (syllable[0] && syllable[1]) {
    playFullSyllable(
      syllable[0],
      syllable[1],
      syllable[2],
      text,
      soundsFinished,
      (svg || img)?.closest("figure"),
    );
  }
  scrollToAssociatedFigure(target);
});

function code2syllable(char) {
  if (char < 0x80) {
    return [0x00, char, 0x00];
  }
  if (char < 0xb0) {
    return [char, 0x00, 0x00];
  }
  if (char < 256) {
    return [0x00, 0x00, char];
  }
}

if (typeof $ === "function")
  $(document).ready(function () {
    $(".articulate").click(function () {
      var char = parseInt(this.id.slice(-2), 16),
        syllable = code2syllable(char),
        container = $(this).closest(".col-md-6"),
        svg = container.find(".letterformation")[0];
      var playback = renderSound(syllable[0], syllable[1], syllable[2]);
      renderSpeech(this, syllable[0], syllable[1], syllable[2], playback);
      if (svg) {
        insertPaths4Syllable(
          svg,
          syllable[0],
          syllable[1],
          syllable[2],
          playback,
        );
      }
    });
  });
