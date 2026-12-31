/* HTML lesson presentation data. Load before js/sound-map.js.
 * Classic script for pages opened directly from disk.
 */
var HangulHtmlConstants = {};

// Lesson card titles, descriptions and stage lists, keyed by the HTML data-sound-map value.
HangulHtmlConstants.lessonMaps = {
  "basic-consonants": {
    title: "Hear the core consonants",
    hidePanel: true,
    intro:
      "Tap each letter to hear its sound. Korean consonants can shift with their position in a syllable; start by noticing each letter’s distinct sound.",
    items: [
      ["ㄱ", "back of the tongue"],
      ["ㄴ", "tongue tip"],
      ["ㄷ", "tongue tip"],
      ["ㄹ", "tongue movement"],
      ["ㅁ", "closed lips"],
      ["ㅂ", "closed lips"],
      ["ㅅ", "air at the teeth"],
      ["ㅇ", "silent at syllable start"],
    ],
  },
  "derived-vowels": {
    title: "Hear how vowel sounds change",
    intro:
      "Tap a pair and notice the shared base sound. The extra short glide is the key difference.",
    items: [
      ["ㅏ", "base"],
      ["ㅑ", "ㅏ with a “y” glide"],
      ["ㅓ", "base"],
      ["ㅕ", "ㅓ with a “y” glide"],
      ["ㅗ", "base"],
      ["ㅛ", "ㅗ with a “y” glide"],
      ["ㅜ", "base"],
      ["ㅠ", "ㅜ with a “y” glide"],
    ],
  },
  "derived-consonants": {
    title: "Compare plain and airy consonants",
    intro:
      "Tap the related letters and listen for the stronger puff of air in the derived sound.",
    items: [
      ["ㄱ", "plain"],
      ["ㅋ", "more air"],
      ["ㄷ", "plain"],
      ["ㅌ", "more air"],
      ["ㅂ", "plain"],
      ["ㅍ", "more air"],
      ["ㅈ", "plain"],
      ["ㅊ", "more air"],
      ["ㅎ", "breathy"],
    ],
  },
  "composite-vowels": {
    hidePanel: true,
    title: "Hear vowels combine",
    intro:
      "Tap each combined vowel. Listen for the movement between its component vowel sounds.",
    items: [
      ["ㅘ", "ㅗ + ㅏ"],
      ["ㅙ", "ㅗ + ㅐ"],
      ["ㅝ", "ㅜ + ㅓ"],
      ["ㅞ", "ㅜ + ㅔ"],
      ["ㅚ", "combined vowel"],
      ["ㅟ", "combined vowel"],
    ],
  },
  "composite-consonants": {
    hidePanel: true,
    title: "Hear tense consonant pairs",
    intro:
      "Tap a plain and tense consonant. Notice how the tense sound is tighter and more pressed.",
    items: [
      ["ㄱ", "plain"],
      ["ㄲ", "tense"],
      ["ㄷ", "plain"],
      ["ㄸ", "tense"],
      ["ㅂ", "plain"],
      ["ㅃ", "tense"],
      ["ㅅ", "plain"],
      ["ㅆ", "tense"],
      ["ㅈ", "plain"],
      ["ㅉ", "tense"],
    ],
  },
  "primitive-letters": {
    title: "Primitive Sounds and Letters",
    omitStageCaptions: true,
    profileOrientation: "left",
    stageLists: {
      opening: [
        ["ㅁ", "lips"],
        ["ㅅ", "teeth"],
        ["ㅇ", "throat"],
      ],
      lasting: [
        ["ㆍ", "open vowel"],
        ["ㅡ", "flat vowel"],
        ["ㅣ", "front vowel"],
      ],
      closing: [
        ["ᆷ", "lips"],
        ["ᆺ", "teeth"],
        ["ᆼ", "no closing form", true],
      ],
    },
  },
  "hangul-wing": {
    hidePanel: true,
    title: "Listen across the letter chart",
    intro:
      "Tap a letter to hear its sound, then use the chart below to see how it relates to the other letters.",
    items: [
      ["ㅏ", "vowel"],
      ["ㅓ", "vowel"],
      ["ㅗ", "vowel"],
      ["ㅜ", "vowel"],
      ["ㄴ", "consonant"],
      ["ㅁ", "consonant"],
      ["ㅅ", "consonant"],
      ["ㅇ", "consonant"],
    ],
  },
};

// Primitive letter SVG paths for the stage cards, in their 100-unit canvas.
HangulHtmlConstants.primitiveLetterPaths = {
  ㅁ: "M 30,5 v 30 M 30,5 h 40 v 30 M 30,35 h 40",
  ㅅ: "M 50,5 30,35 M 50,5 70,35",
  ㅇ: "M 50,5 A20,15 0 1,0 50,35 A20,15 0 1,0 50,5",
  ㆍ: "M 50,47 A3,3 0 1,0 50,53 A3,3 0 1,0 50,47",
  ㅡ: "M 20,50 h 60",
  ㅣ: "M 83,3 v 47",
  ᆷ: "M 30,5 v 30 M 30,5 h 40 v 30 M 30,35 h 40",
  ᆺ: "M 50,5 30,35 M 50,5 70,35",
  ᆼ: "M 50,5 A20,15 0 1,0 50,35 A20,15 0 1,0 50,5",
};

// Internal codes for primitive letters when rendering table cells.
HangulHtmlConstants.primitiveTableCodes = {
  ㅁ: 129,
  ㅅ: 130,
  ㅇ: 128,
  ㆍ: 2,
  ㅡ: 3,
  ㅣ: 1,
};
