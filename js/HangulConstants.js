/* Shared constants for the lesson scripts. Load before the other Hangul scripts.
 * This is a classic script so lessons also work when opened from disk.
 * Treat these tables as read-only. Compatibility scripts expose the original asset names.
 */
var HangulConstants = {
  // Unicode assigns modern syllables a contiguous range of 11,172 code points.
  unicode: {
    firstSyllable: 0xac00, // First precomposed Hangul syllable, 가.
    lastSyllable: 0xd7a3, // Last precomposed Hangul syllable, 힣.
    closingCount: 28, // Includes the empty final consonant.
    vowelCount: 21, // Number of modern medial vowels.
  },
  // These arrays follow Unicode's L, V and T ordering. An empty final has index 0.
  letters: {
    opening: [
      "ㄱ",
      "ㄲ",
      "ㄴ",
      "ㄷ",
      "ㄸ",
      "ㄹ",
      "ㅁ",
      "ㅂ",
      "ㅃ",
      "ㅅ",
      "ㅆ",
      "ㅇ",
      "ㅈ",
      "ㅉ",
      "ㅊ",
      "ㅋ",
      "ㅌ",
      "ㅍ",
      "ㅎ",
    ],
    lasting: [
      "ㅏ",
      "ㅐ",
      "ㅑ",
      "ㅒ",
      "ㅓ",
      "ㅔ",
      "ㅕ",
      "ㅖ",
      "ㅗ",
      "ㅘ",
      "ㅙ",
      "ㅚ",
      "ㅛ",
      "ㅜ",
      "ㅝ",
      "ㅞ",
      "ㅟ",
      "ㅠ",
      "ㅡ",
      "ㅢ",
      "ㅣ",
    ],
    closing: [
      "",
      "ㄱ",
      "ㄲ",
      ["ㄱ", "ㅅ"],
      "ㄴ",
      ["ㄴ", "ㅈ"],
      ["ㄴ", "ㅎ"],
      "ㄷ",
      "ㄹ",
      ["ㄹ", "ㄱ"],
      ["ㄹ", "ㅁ"],
      ["ㄹ", "ㅂ"],
      ["ㄹ", "ㅅ"],
      ["ㄹ", "ㅌ"],
      ["ㄹ", "ㅍ"],
      ["ㄹ", "ㅎ"],
      "ㅁ",
      "ㅂ",
      ["ㅂ", "ㅅ"],
      "ㅅ",
      "ㅆ",
      "ㅇ",
      "ㅈ",
      "ㅊ",
      "ㅋ",
      "ㅌ",
      "ㅍ",
      "ㅎ",
    ],
  },
  // Internal sound and path codes, in the same order as the Unicode tables above.
  openingCodes: [
    0x89, 0xa9, 0x83, 0x88, 0xa8, 0x8f, 0x81, 0x86, 0xa6, 0x82, 0xa2, 0x80,
    0x87, 0xa7, 0x8c, 0x8e, 0x8d, 0x8b, 0x8a,
  ],
  compositeVowels: { 9: 0x24, 10: 0x2c, 14: 0x25, 15: 0x2d }, // Combined vowel path codes by Unicode V index.
  closingCodes: {
    ㄱ: 0xc9,
    ㄴ: 0xc3,
    ㄹ: 0xcf,
    ㅁ: 0xc1,
    ㅂ: 0xc6,
    ㅅ: 0xc2,
    ㅈ: 0xc7,
    ㅌ: 0xcd,
    ㅍ: 0xcb,
    ㅎ: 0xca,
  }, // Components of compound finals.
  silentOpening: 0x80, // Initial ㅇ has no consonant sound in a complete modern syllable.
  throatReference: 0x03, // Neutral voiced sample used to demonstrate initial ㅇ separately.
  timing: {
    stageMs: 750, // Nominal opening, lasting and closing animation interval in milliseconds.
    visualLeadMs: 20, // Allow one display frame for the oral pose to be painted.
    syllablePauseMs: 800, // Silence after the individual sounds and before the complete syllable.
  },
  splice: {
    openingTrimSeconds: 0.05, // Skip the leading portion of an isolated opening recording.
    closingTrimSeconds: 0.03, // Skip the leading portion of an isolated closing recording.
    consonantSeconds: 0.18, // Maximum retained consonant duration when joining recordings.
    vowelSeconds: 0.32, // Maximum retained vowel duration in a joined syllable.
    overlapSeconds: 0.01, // Crossfade length at each join to soften clicks.
  },
  // File stems after "sound" in sounds/. These are complete recorded syllables.
  recordedSyllables: [
    "8001c4",
    "800200",
    "8002c1",
    "8002c2",
    "8002c3",
    "8002c4",
    "8002cf",
    "8003c4",
    "810200",
    "8102c1",
    "8102c2",
    "820200",
    "8202c1",
    "8202c2",
    "8301c4",
    "830200",
    "8302c3",
    "8302c4",
    "8302cf",
    "8303c4",
    "8401c3",
    "8401c4",
    "8401cf",
    "840200",
    "8402c3",
    "8402c4",
    "8402cf",
    "8403c3",
    "8403c4",
    "8403cf",
    "8f01c4",
    "8f0200",
    "8f02c3",
    "8f02c4",
    "8f02cf",
    "8f03c4",
  ],
  // The special consonant path uses these complete files and has limited open-syllable fallbacks.
  specialSyllables: [
    "8001c4",
    "8002c4",
    "8003c4",
    "8301c4",
    "8302c4",
    "8303c4",
    "8f01c4",
    "8f02c4",
    "8f03c4",
    "840200",
    "8401c3",
    "8402c3",
    "8403c3",
    "8401cf",
    "8402cf",
    "8403cf",
    "8401c4",
    "8402c4",
    "8403c4",
  ],
  voice: {
    language: "ko-KR", // Locale requested from the browser speech synthesizer.
    rate: 0.8, // Slower than the voice's default for beginner listening.
    pitch: 1, // Preserve the selected voice's natural pitch.
    volume: 1, // Use the browser's normal full-scale utterance level.
  },
  preload: {
    profileFrames: [
      "00",
      "01",
      "02",
      "03",
      "04",
      "05",
      "06",
      "07",
      "0a",
      "0b",
      "0c",
      "0d",
      "0e",
      "0f",
      "80",
      "81",
      "82",
      "83",
      "84",
      "8f",
    ], // Frequently used speech profile SVG frames.
    soundFiles: ["81", "82", "03", "02", "01", "c1", "c2"], // Short primitive recordings warmed before a tap.
  },
  lettering: {
    closingY: 60, // Vertical offset of a final consonant on the 100-unit letter canvas.
    compoundWidth: 50, // Horizontal space allotted to each consonant in a compound final.
    compoundScale: 0.5, // Horizontal scale for each compound final component.
    fallbackSpeed: 0.2, // SVG units per millisecond for untimed stroke animation.
    fallbackGapMs: 100, // Pause between strokes when no speech clock is available.
  },
};

// SVG path data indexed by internal letter code. Coordinates use the original letter canvas.
HangulConstants.letterPaths = {
  0: "M 70,0 v 35 l 30,30 v -65 z",
  1: "M 85,3 v 47",
  2: "M 50,49 A1,1 0 1,0 50,51 A1,1 0 1,0 50,49",
  3: "M 20,50 h 60",
  4: "M 80,3 v 47 M 90,19 A1,1 0 1,0 90,21 A1,1 0 1,0 90,19",
  5: "M 80,19 A1,1 0 1,0 80,21 A1,1 0 1,0 80,19 M 90,3 v 47",
  6: "M 50,44 A1,1 0 1,0 50,46 A1,1 0 1,0 50,44 M 20,55 h 60",
  7: "M 20,45 h 60 M 50,54 A1,1 0 1,0 50,56 A1,1 0 1,0 50,54",
  10: "M 50,49 A1,1 0 1,0 50,51 A1,1 0 1,0 50,49 M 90,0 v 50",
  11: "M 20,50 h 60 M 90,0 v 50",
  12: "M 80,3 v 47 M 90,19 A1,1 0 1,0 90,21 A1,1 0 1,0 90,19 M 100,3 v 47",
  13: "M 80,19 A1,1 0 1,0 80,21 A1,1 0 1,0 80,19 M 90,3 v 47 M 100,3 v 47",
  14: "M 50,44 A1,1 0 1,0 50,46 A1,1 0 1,0 50,44 M 20,55 h 60 M 90,0 v 50",
  15: "M 20,45 h 60 M 50,54 A1,1 0 1,0 50,56 A1,1 0 1,0 50,54 M 90,0 v 50",
  20: "M 80,3 v 47 M 90,14 A1,1 0 1,0 90,16 A1,1 0 1,0 90,14 M 90,29 A1,1 0 1,0 90,31 A1,1 0 1,0 90,29",
  21: "M 80,14 A1,1 0 1,0 80,16 A1,1 0 1,0 80,14 M 80,29 A1,1 0 1,0 80,31 A1,1 0 1,0 80,29 M 90,0 v 50",
  22: "M 42,44 A1,1 0 1,0 42,46 A1,1 0 1,0 42,44 M 58,44 A1,1 0 1,0 58,46 A1,1 0 1,0 58,44 M 20,55 h 60",
  23: "M 20,45 h 60 M 42,54 A1,1 0 1,0 42,56 A1,1 0 1,0 42,54 M 58,54 A1,1 0 1,0 58,56 A1,1 0 1,0 58,54",
  28: "M 80,3 v 47 M 90,14 A1,1 0 1,0 90,16 A1,1 0 1,0 90,14 M 90,29 A1,1 0 1,0 90,31 A1,1 0 1,0 90,29 M 100,3 v 47",
  29: "M 80,14 A1,1 0 1,0 80,16 A1,1 0 1,0 80,14 M 80,29 A1,1 0 1,0 80,31 A1,1 0 1,0 80,29 M 90,3 v 47 M 100,3 v 47",
  30: "M 42,44 A1,1 0 1,0 42,46 A1,1 0 1,0 42,44 M 58,44 A1,1 0 1,0 58,46 A1,1 0 1,0 58,44 M 20,55 h 60 M 90,0 v 50",
  31: "M 20,45 h 60 M 42,54 A1,1 0 1,0 42,56 A1,1 0 1,0 42,54 M 58,54 A1,1 0 1,0 58,56 A1,1 0 1,0 58,54 M 90,0 v 50",
  128: "M 50,5 A20,15 0 1,0 50,35 A20,15 0 1,0 50,5",
  129: "M 30,5 v 30 M 30,5 h 40 v 30 M 30,35 h 40",
  130: "M 50,5 30,35 M 50,5 70,35",
  131: "M 30,5 v 30 h 40",
  132: "M 50,5 v 10 M 50,15 A20,10 0 1,0 50,35 A20,10 0 1,0 50,15",
  133: "M 30,5 h 40 M 50,15 A20,10 0 1,0 50,35 A20,10 0 1,0 50,15",
  134: "M 30,5 v 30 M 70,5 v 30 M 30,15 h 40 M 30,35 h 40",
  135: "M 30,5 h 40 M 50,5 30,35 M 50,5 70,35",
  136: "M 30,5 h 40 M 30,5 v 30 h 40",
  137: "M 30,5 h 40 v 30",
  138: "M 40,5 h 20 M 30,12 h 40 M 50,19 A20,8 0 1,0 50,35 A20,8 0 1,0 50,19",
  139: "M 30,5 h 40 M 30,35 h 40 M 40,5 v 30 M 60,5 v 30",
  140: "M 40,5 h 20 M 30,12 h 40 M 50,12 30,35 M 50,12 70,35",
  141: "M 30,5 h 40 M 30,20 h 40 M 30,5 v 30 h 40",
  142: "M 30,5 h 40 v 30 M 30,20 h 40",
  143: "M 30,5 h 40 v 15 M 30,20 h 40 M 30,20 v 15 h 40",
  160: "M 38,5 A8,15 0 1,0 38,35 A8,15 0 1,0 38,5 M 62,5 A8,15 0 1,0 62,35 A8,15 0 1,0 62,5",
  161: "M 30,5 v 30 M 30,5 h 16 v 30 M 30,35 h 16 M 52,5 v 30 M 52,5 h 16 v 30 M 52,35 h 16",
  162: "M 38,5 30,35 M 38,5 46,35 M 62,5 54,35 M 62,5 70,35",
  163: "M 30,5 v 30 h 16 M 54,5 v 30 h 16",
  164: "M 46,5 v 30 M 70,5 v 30",
  165: "M 30,5 h 16 M 38,15 A8,10 0 1,0 38,35 A8,10 0 1,0 38,15 M 54,5 h 16 M 62,15 A8,10 0 1,0 62,35 A8,10 0 1,0 62,15",
  166: "M 30,5 v 30 M 46,5 v 30 M 30,15 h 16 M 30,35 h 16 M 54,5 v 30 M 70,5 v 30 M 54,15 h 16 M 54,35 h 16",
  167: "M 30,5 h 16 M 38,5 30,35 M 38,5 46,35 M 54,5 h 16 M 62,5 54,35 M 62,5 70,35",
  168: "M 30,5 h 16 M 30,5 v 30 h 16 M 54,5 h 16 M 54,5 v 30 h 16 ",
  169: "M 30,5 h 16 v 30 M 54,5 h 16 v 30",
  170: "M 34,5 h 8 M 30,12 h 16 M 38,19 A8,8 0 1,0 38,35 A8,8 0 1,0 38,19 M 58,5 h 8 M 54,12 h 16 M 62,19 A8,8 0 1,0 62,35 A8,8 0 1,0 62,19",
};

// Calibrated profile transforms by frame. c and s are cosine and sine, x and y are translation in SVG units.
HangulConstants.vowelProfileTransforms = {
  "00": {
    c: 0.984110165,
    s: 0.177558956,
    x: 17.706102,
    y: 5.451125,
  },
  "01": {
    c: 0.984110165,
    s: 0.177558956,
    x: 17.706102,
    y: 5.451125,
  },
  "02": {
    c: 0.985599131,
    s: -0.169098649,
    x: -9.446537,
    y: 9.086459,
  },
  "03": {
    c: 0.984110165,
    s: 0.177558956,
    x: 17.706102,
    y: 5.451125,
  },
  "04": {
    c: 0.969875627,
    s: -0.243600632,
    x: -13.402947,
    y: 10.60631,
  },
  "05": {
    c: 0.996391014,
    s: -0.084881964,
    x: -5.189726,
    y: 4.79376,
  },
  "06": {
    c: 0.994058057,
    s: -0.108851184,
    x: -5.723407,
    y: 5.260195,
  },
  "07": {
    c: 0.984117109,
    s: 0.177520467,
    x: 17.701582,
    y: 5.456138,
  },
};

// Vowel pressure overlays use the original SVG frame coordinates.
HangulConstants.vowelProfile = {
  blueY: 66.5, // Reference height on the fixed tongue.
  roundedBlue: { cx: 80, cy: 44, rx: 12.05, ry: 9.27 }, // Reference ellipse in SVG units.
  contours: {
    "04": { x: 113.563, y: 66.695, rx: 12, ry: 9, label: "ㅏ" },
    "05": { x: 52.774, y: 48.782, rx: 16, ry: 10, label: "ㅓ" },
    "06": { x: 97, y: 32.11, rx: 13, ry: 10, label: "ㅗ" },
    "07": { x: 109.25, y: 74.33, rx: 14, ry: 10, label: "ㅜ" },
  }, // Pressure ellipses in each original frame: center, radii and letter label.
};

// Legacy font character order used to derive internal codes for modern vowels and finals.
HangulConstants.modernCharacters =
  " ㅣㆍㅡㅏㅓㅗㅜ  ㆎㅢㅐㅔㅚㅟ ㅣᆢᆜㅑㅕㅛㅠ  ㆎㅢㅒㅖㅚㅟ ㅣㆍㅡㅏㅓㅗㅜ  ㆎㅢㅐㅔㅚㅟ ㅣㆍㅡㅑㅕㅛㅠ  ㆎㅢㅒㅖㅚㅟ ㅣㆍㅡㅏㅓㅗㅜ  ㆎㅢㅐㅔㅚㅟ ㅣㆍㅡㅑㅕㅛㅠ  ㆎㅢㅒㅖㅚㅟ ㅣㆍㅡㅏㅓㅗㅜ  ㆎㅢㅐㅔㅚㅟ ㅣㆍㅡㅑㅕㅛㅠ   ㅢㅒㅖㅚㅟㅇㅁㅅㄴㆁㆆㅂㅈㄷㄱㅎㅍㅊㅌㅋㄹᅇퟠㅆㅥᇮㆆㅃㅉㄸㄲㅍㅊꥹㅋㆅᄙᅠᆼᆷᆺᆫᇰㆆㅂㅈㄷㄱㅎㅍㅊㅌㅋᆯㅇㅁㅅㄴㆁㆆㅂㅈㄷㄱㅍㅊㅌㅋㅎ";

// Legacy and archaic character codes mapped to [opening, lasting, closing]. Later legacy mappings take precedence.
HangulConstants.legacyCharacters = {
  0xee88: [0x80, 0x02, 0x00],
  0xe560: [0x81, 0x02, 0x00],
  0xe97d: [0x82, 0x02, 0x00],
  0xe56e: [0x81, 0x02, 0xc1],
  0xe98b: [0x82, 0x02, 0xc1],
  0xee93: [0x80, 0x02, 0xc1],
  0xee97: [0x80, 0x02, 0xc2],
  0xe570: [0x81, 0x02, 0xc2],
  0xe991: [0x82, 0x02, 0xc2],
  0xe283: [0x83, 0x02, 0x00],
  0xe46c: [0x8f, 0x02, 0x00],
  0xf15c: [0x84, 0x02, 0x00],
  0xf154: [0x84, 0x01, 0x00],
  0xf149: [0x84, 0x03, 0x00],
  0xee8a: [0x80, 0x02, 0xc3],
  0xee8c: [0x80, 0x02, 0xcf],
  0xee9a: [0x80, 0x02, 0xc4],
  0xe285: [0x83, 0x02, 0xc3], // ㄴᆞㄴ
  0xe46e: [0x8f, 0x02, 0xc3], // ㄹᆞㄴ
  0xf15e: [0x84, 0x02, 0xc3], // ㄴᆞㄴ
  0xf155: [0x84, 0x01, 0xc3],
  0xf14b: [0x84, 0x03, 0xc3],
  0xe288: [0x83, 0x02, 0xcf], // ㄴᆞㄴ
  0xe470: [0x8f, 0x02, 0xcf], // ㄹᆞㄴ
  0xf160: [0x84, 0x02, 0xcf], // ㄴᆞㄴ
  0xf157: [0x84, 0x01, 0xcf],
  0xf14c: [0x84, 0x03, 0xcf],
  0xe296: [0x83, 0x02, 0xc4],
  0xe481: [0x8f, 0x02, 0xc4],
  0x114c: [0x84, 0x02, 0xc4], // ᅌᆞᇰ
  0xe27a: [0x83, 0x01, 0xc4],
  0xe45d: [0x8f, 0x01, 0xc4],
  0xf15b: [0x84, 0x01, 0xc4],
  0xe26a: [0x83, 0x03, 0xc4],
  0xe454: [0x8f, 0x03, 0xc4],
  0xf151: [0x84, 0x03, 0xc4],
  0xee80: [0x80, 0x01, 0xc4], // 이ᇰ
  0xee6b: [0x80, 0x03, 0xc4], // 으ᇰ
  0xf15f: [0x84, 0x02, 0xc4],
  0x3163: [0x00, 0x01, 0x00], // ㅣ
  0x318d: [0x00, 0x02, 0x00], // ㆍ
  0x3161: [0x00, 0x03, 0x00], // ㅡ
  0x314f: [0x00, 0x04, 0x00], // ㅏ
  0x3153: [0x00, 0x05, 0x00], // ㅓ
  0x3157: [0x00, 0x06, 0x00], // ㅗ
  0x315c: [0x00, 0x07, 0x00], // ㅜ
  0x318e: [0x00, 0x0a, 0x00], // ㆎ
  0x3162: [0x00, 0x0b, 0x00], // ㅢ
  0x3150: [0x00, 0x0c, 0x00], // ㅐ
  0x3154: [0x00, 0x0d, 0x00], // ㅔ
  0x315a: [0x00, 0x0e, 0x00], // ㅚ
  0x315f: [0x00, 0x0f, 0x00], // ㅟ
  0x3151: [0x00, 0x14, 0x00], // ㅑ
  0x3155: [0x00, 0x15, 0x00], // ㅕ
  0x315b: [0x00, 0x16, 0x00], // ㅛ
  0x3160: [0x00, 0x17, 0x00], // ㅠ
  0x3152: [0x00, 0x1c, 0x00], // ㅒ
  0x3156: [0x00, 0x1d, 0x00], // ㅖ
  0x1188: [0x00, 0x1e, 0x00], // ᆈ
  0x1194: [0x00, 0x1f, 0x00], // ᆔ
  0x3158: [0x00, 0x24, 0x00], // ㅘ
  0x315d: [0x00, 0x25, 0x00], // ㅝ
  0x3159: [0x00, 0x2c, 0x00], // ㅙ
  0x315e: [0x00, 0x2d, 0x00], // ㅞ
  0x1184: [0x00, 0x34, 0x00], // ᆄ
  0x1191: [0x00, 0x35, 0x00], // ᆑ
  0x1185: [0x00, 0x3c, 0x00], // ᆅ
  0x1192: [0x00, 0x3d, 0x00], // ᆒ
  0x3180: [0xa0, 0x00, 0x00], // ㆀ
  0x3141: [0x81, 0x00, 0x00], // ㅁ
  0x3146: [0xa2, 0x00, 0x00], // ㅆ
  0x3165: [0xa3, 0x00, 0x00], // ㄴ
  0x3181: [0x84, 0x00, 0x00], // ㆁ
  0xa97c: [0xa5, 0x00, 0x00], // ᅙᅙ
  0x3143: [0xa6, 0x00, 0x00], // ㅃ
  0x3149: [0xa7, 0x00, 0x00], // ㅉ
  0x3138: [0xa8, 0x00, 0x00], // ㄸ
  0x3132: [0xa9, 0x00, 0x00], // ㄲ
  0x1158: [0xaa, 0x00, 0x00], // ᅘ
  0x314d: [0x8b, 0x00, 0x00], // ㅍ
  0x314a: [0x8c, 0x00, 0x00], // ㅊ
  0x314c: [0x8d, 0x00, 0x00], // ㅌ
  0x314b: [0x8e, 0x00, 0x00], // ㅋ
  0x3139: [0x8f, 0x00, 0x00], // ㄹ
  0x3147: [0x80, 0x00, 0x00], // ㅇ
  0x3145: [0x82, 0x00, 0x00], // ㅅ
  0x3134: [0x83, 0x00, 0x00], // ㄴ
  0x1159: [0x85, 0x00, 0x00], // ᅙ
  0x3142: [0x86, 0x00, 0x00], // ㅂ
  0x3148: [0x87, 0x00, 0x00], // ㅈ
  0x3137: [0x88, 0x00, 0x00], // ㄷ
  0x3131: [0x89, 0x00, 0x00], // ㄱ
  0x314e: [0x8a, 0x00, 0x00], // ㅎ
  0x11bc: [0x00, 0x00, 0xc0], // ᆼ
  0xd7e0: [0x00, 0x00, 0xe1], // ᆷᆷ
  0x11bb: [0x00, 0x00, 0xe2], // ᆻ
  0x11ff: [0x00, 0x00, 0xe3], // ᆫᆫ
  0x11ee: [0x00, 0x00, 0xe4], // ᇰᇰᇮ
  0x11f9: [0x00, 0x00, 0xc5], // ᇹ
  0xd7e6: [0x00, 0x00, 0xe6], // ᆸᆸ
  0xd7f9: [0x00, 0x00, 0xe7], // ᆽᆽ
  0xd7cd: [0x00, 0x00, 0xe8], // ᆮᆮ
  0x11a9: [0x00, 0x00, 0xe9], // ᆩ
  0x11c2: [0x00, 0x00, 0xca], // ᇂ
  0x11c1: [0x00, 0x00, 0xcb], // ᇁ
  0x11be: [0x00, 0x00, 0xcc], // ᆾ
  0x11c0: [0x00, 0x00, 0xcd], // ᇀ
  0x11bf: [0x00, 0x00, 0xce], // ᆿ
  0x11af: [0x00, 0x00, 0xcf], // ᆯ
  0x11b7: [0x00, 0x00, 0xc1], // ᆷ
  0x11ba: [0x00, 0x00, 0xc2], // ᆺ
  0x11ab: [0x00, 0x00, 0xc3], // ᆫ
  0x11f0: [0x00, 0x00, 0xc4], // ᇰ
  0x11b8: [0x00, 0x00, 0xc6], // ᆸ
  0x11bd: [0x00, 0x00, 0xc7], // ᆽ
  0x11ae: [0x00, 0x00, 0xc8], // ᆮ
  0x11a8: [0x00, 0x00, 0xc9], // ᆨ
};

// Valve demonstration timing and controls.
HangulConstants.valve = {
  phaseSeconds: 1.5, // Duration of each opening, lasting or closing phase.
  loopSeconds: 4.5, // Full horn cycle.
  millisecondsPerSecond: 1000, // Convert animation timestamps to audio seconds.
  initialVolume: 0.1, // Quiet initial level for the looping horn.
  flowSpeed: 22, // Airflow dash movement per second in SVG units.
  panelGap: 8, // Space around the volume panel in pixels.
};

// Foreground colors for each valve diagram phase.
HangulConstants.graphicColors = {
  opening: "#00ffff",
  lasting: "#0015ff",
  closing: "#ffff00",
};

// Label base and illuminated RGB colors. start is the fraction of the fill sweep where blending begins.
HangulConstants.labelColors = {
  opening: { base: [0, 255, 255], lit: [191, 255, 255], start: 0.55 },
  lasting: { base: [0, 0, 255], lit: [0, 0, 128], start: 0.4 },
  closing: { base: [255, 255, 0], lit: [255, 255, 160], start: 0.35 },
};

// Medial codes accepted after the archaic initial ᅌ in decomposed text.
HangulConstants.archaicInitialVowels = { ᅵ: 0x01, ᆞ: 0x02, ᅳ: 0x03 };

// Resource IDs are stable across lessons. Paths remain relative to the site root.
var HundliResources = {
  languages: {
    en: {
      name: "English",
      locale: "en-US",
      flag: "flag-en",
    },
    ko: {
      name: "한국어",
      locale: "ko-KR",
      flag: "flag-ko",
    },
    ja: {
      name: "日本語",
      locale: "ja-JP",
      flag: "flag-ja",
    },
    es: {
      name: "Español",
      locale: "es-ES",
      flag: "flag-es",
    },
    zh: {
      name: "中文",
      locale: "zh-CN",
      flag: "flag-zh",
    },
    fr: {
      name: "Français",
      locale: "fr-FR",
      flag: "flag-fr",
    },
    de: {
      name: "Deutsch",
      locale: "de-DE",
      flag: "flag-de",
    },
    pt: {
      name: "Português",
      locale: "pt-BR",
      flag: "flag-pt",
    },
    hi: {
      name: "हिन्दी",
      locale: "hi-IN",
      flag: "flag-hi",
    },
    ar: {
      name: "العربية",
      locale: "ar-SA",
      flag: "flag-ar",
    },
  },
  images: {
    "king-sejong-the-great": "images/KingSejongTheGreat.png",
    "aligned-speech-00": "images/aligned-speech00.svg",
    "aligned-speech-01": "images/aligned-speech01.svg",
    "aligned-speech-02": "images/aligned-speech02.svg",
    "aligned-speech-03": "images/aligned-speech03.svg",
    "aligned-speech-04": "images/aligned-speech04.svg",
    "aligned-speech-05": "images/aligned-speech05.svg",
    "aligned-speech-06": "images/aligned-speech06.svg",
    "aligned-speech-07": "images/aligned-speech07.svg",
    basicconsonants: "images/basicconsonants.svg",
    basicvowels: "images/basicvowels.svg",
    compositeconsonants: "images/compositeconsonants.svg",
    compositevowels: "images/compositevowels.svg",
    "compositevowels-icon": "images/compositevowels-icon.png",
    derivedconsonants: "images/derivedconsonants.svg",
    "derivedconsonants-icon": "images/derivedconsonants-icon.png",
    derivedvowels: "images/derivedvowels.svg",
    "flag-ar": "images/flags/ar.svg",
    "flag-de": "images/flags/de.svg",
    "flag-en": "images/flags/en.svg",
    "flag-es": "images/flags/es.svg",
    "flag-fr": "images/flags/fr.svg",
    "flag-hi": "images/flags/hi.svg",
    "flag-ja": "images/flags/ja.svg",
    "flag-ko": "images/flags/ko.svg",
    "flag-pt": "images/flags/pt.svg",
    "flag-zh": "images/flags/zh.svg",
    "formation-consonants": "images/formation_consonants.svg",
    "formation-vowels": "images/formation_vowels.svg",
    graduateicon: "images/graduateicon.svg",
    "hundli-closing-fill": "images/hundli-closing-fill.svg",
    "hundli-lasting-fill": "images/hundli-lasting-fill.svg",
    "hundli-opening-fill": "images/hundli-opening-fill.svg",
    "hundli-pattern": "images/hundlipattern.svg",
    letters: "images/letters.svg",
    lettersoundformation: "images/lettersoundformation.svg",
    nasaltract: "images/nasaltract.svg",
    pencils: "images/pencils.jpg",
    "primitive-consonants": "images/primitive_consonants.svg",
    "primitive-vowels": "images/primitive_vowels.svg",
    "primitiveletters-circle": "images/primitiveletters_circle.svg",
    "primitiveletters-dot": "images/primitiveletters_dot.svg",
    "primitiveletters-horizontal-line":
      "images/primitiveletters_horizontal_line.svg",
    "primitiveletters-square": "images/primitiveletters_square.svg",
    "primitiveletters-triangle": "images/primitiveletters_triangle.svg",
    "primitiveletters-vertical-line":
      "images/primitiveletters_vertical_line.svg",
    "profile-primitive-consonants": "images/profile_primitive_consonants.png",
    "profile-primitive-vowels": "images/profile_primitive_vowels.png",
    "rosetta-stone-wide": "images/rosetta-stone-wide.png",
    "speech-00": "images/speech00.svg",
    "speech-01": "images/speech01.svg",
    "speech-02-no-dot": "images/speech02-no-dot.svg",
    "speech-02": "images/speech02.svg",
    "speech-03": "images/speech03.svg",
    "speech-04": "images/speech04.svg",
    "speech-05": "images/speech05.svg",
    "speech-06": "images/speech06.svg",
    "speech-07-flat-profile": "images/speech07-flat-profile.svg",
    "speech-07": "images/speech07.svg",
    "speech-0a": "images/speech0a.svg",
    "speech-0b": "images/speech0b.svg",
    "speech-0c": "images/speech0c.svg",
    "speech-0d": "images/speech0d.svg",
    "speech-0e": "images/speech0e.svg",
    "speech-0f": "images/speech0f.svg",
    "speech-80": "images/speech80.svg",
    "speech-81": "images/speech81.svg",
    "speech-82": "images/speech82.svg",
    "speech-83": "images/speech83.svg",
    "speech-84": "images/speech84.svg",
    "speech-8f": "images/speech8f.svg",
    steamedpipe: "images/steamedpipe.svg",
    syllablegraphic: "images/syllablegraphic.svg",
    syllablespeech: "images/syllablespeech.svg",
    "vowel-back": "images/vowel-back.svg",
    "vowel-head": "images/vowel-head.svg",
    "vowel-lower-teeth": "images/vowel-lower-teeth.svg",
    "vowel-upper-teeth": "images/vowel-upper-teeth.svg",
  },
  sounds: {
    // English home-page narration, recorded for devices without reliable Web Speech.
    "home-intro": "sounds/home-intro.wav",
    "home-sejong": "sounds/home-sejong.wav",
    "valve-loop": "sounds/HornOpenLastClose45.wav",
    // Complete Korean female pronunciations for the Basic Vowels lesson.
    "speech-female-b9c8": "sounds/basic-vowels-female-b9c8.wav",
    "speech-female-b9d8": "sounds/basic-vowels-female-b9d8.wav",
    "speech-female-b9db": "sounds/basic-vowels-female-b9db.wav",
    "speech-female-ba38": "sounds/basic-vowels-female-ba38.wav",
    "speech-female-ba48": "sounds/basic-vowels-female-ba48.wav",
    "speech-female-ba4b": "sounds/basic-vowels-female-ba4b.wav",
    "speech-female-baa8": "sounds/basic-vowels-female-baa8.wav",
    "speech-female-bab8": "sounds/basic-vowels-female-bab8.wav",
    "speech-female-babb": "sounds/basic-vowels-female-babb.wav",
    "speech-female-bb34": "sounds/basic-vowels-female-bb34.wav",
    "speech-female-bb44": "sounds/basic-vowels-female-bb44.wav",
    "speech-female-bb47": "sounds/basic-vowels-female-bb47.wav",
    "speech-female-c0ac": "sounds/basic-vowels-female-c0ac.wav",
    "speech-female-c0bc": "sounds/basic-vowels-female-c0bc.wav",
    "speech-female-c0bf": "sounds/basic-vowels-female-c0bf.wav",
    "speech-female-c11c": "sounds/basic-vowels-female-c11c.wav",
    "speech-female-c12c": "sounds/basic-vowels-female-c12c.wav",
    "speech-female-c12f": "sounds/basic-vowels-female-c12f.wav",
    "speech-female-c18c": "sounds/basic-vowels-female-c18c.wav",
    "speech-female-c19c": "sounds/basic-vowels-female-c19c.wav",
    "speech-female-c19f": "sounds/basic-vowels-female-c19f.wav",
    "speech-female-c218": "sounds/basic-vowels-female-c218.wav",
    "speech-female-c228": "sounds/basic-vowels-female-c228.wav",
    "speech-female-c22b": "sounds/basic-vowels-female-c22b.wav",
    "speech-female-c544": "sounds/basic-vowels-female-c544.wav",
    "speech-female-c554": "sounds/basic-vowels-female-c554.wav",
    "speech-female-c557": "sounds/basic-vowels-female-c557.wav",
    "speech-female-c5b4": "sounds/basic-vowels-female-c5b4.wav",
    "speech-female-c5c4": "sounds/basic-vowels-female-c5c4.wav",
    "speech-female-c5c7": "sounds/basic-vowels-female-c5c7.wav",
    "speech-female-c624": "sounds/basic-vowels-female-c624.wav",
    "speech-female-c634": "sounds/basic-vowels-female-c634.wav",
    "speech-female-c637": "sounds/basic-vowels-female-c637.wav",
    "speech-female-c6b0": "sounds/basic-vowels-female-c6b0.wav",
    "speech-female-c6c0": "sounds/basic-vowels-female-c6c0.wav",
    "speech-female-c6c3": "sounds/basic-vowels-female-c6c3.wav",
    "speech-female-c73c": "sounds/basic-vowels-female-c73c.wav",
    "legacy-01": "sounds/sound01.mp3",
    "legacy-02": "sounds/sound02.mp3",
    "legacy-03": "sounds/sound03.mp3",
    "legacy-81": "sounds/sound81.mp3",
    "legacy-82": "sounds/sound82.mp3",
    "legacy-c-1": "sounds/soundc1.mp3",
    "legacy-c-2": "sounds/soundc2.mp3",
    "speech-01": "sounds/speech-mp3/sound01.mp3",
    "speech-02": "sounds/speech-mp3/sound02.mp3",
    "speech-03": "sounds/speech-mp3/sound03.mp3",
    "speech-04": "sounds/speech-mp3/sound04.mp3",
    "speech-05": "sounds/speech-mp3/sound05.mp3",
    "speech-06": "sounds/speech-mp3/sound06.mp3",
    "speech-07": "sounds/speech-mp3/sound07.mp3",
    "speech-0a": "sounds/speech-mp3/sound0a.mp3",
    "speech-0b": "sounds/speech-mp3/sound0b.mp3",
    "speech-0c": "sounds/speech-mp3/sound0c.mp3",
    "speech-0d": "sounds/speech-mp3/sound0d.mp3",
    "speech-0e": "sounds/speech-mp3/sound0e.mp3",
    "speech-0f": "sounds/speech-mp3/sound0f.mp3",
    "speech-10": "sounds/speech-mp3/sound10.mp3",
    "speech-8001c4": "sounds/speech-mp3/sound8001c4.mp3",
    "speech-800200": "sounds/speech-mp3/sound800200.mp3",
    "speech-8002c1": "sounds/speech-mp3/sound8002c1.mp3",
    "speech-8002c2": "sounds/speech-mp3/sound8002c2.mp3",
    "speech-8002c3": "sounds/speech-mp3/sound8002c3.mp3",
    "speech-8002c4": "sounds/speech-mp3/sound8002c4.mp3",
    "speech-8002cf": "sounds/speech-mp3/sound8002cf.mp3",
    "speech-8003c4": "sounds/speech-mp3/sound8003c4.mp3",
    "speech-81": "sounds/speech-mp3/sound81.mp3",
    "speech-810200": "sounds/speech-mp3/sound810200.mp3",
    "speech-8102c1": "sounds/speech-mp3/sound8102c1.mp3",
    "speech-8102c2": "sounds/speech-mp3/sound8102c2.mp3",
    "speech-82": "sounds/speech-mp3/sound82.mp3",
    "speech-820200": "sounds/speech-mp3/sound820200.mp3",
    "speech-8202c1": "sounds/speech-mp3/sound8202c1.mp3",
    "speech-8202c2": "sounds/speech-mp3/sound8202c2.mp3",
    "speech-83": "sounds/speech-mp3/sound83.mp3",
    "speech-8301c4": "sounds/speech-mp3/sound8301c4.mp3",
    "speech-830200": "sounds/speech-mp3/sound830200.mp3",
    "speech-8302c3": "sounds/speech-mp3/sound8302c3.mp3",
    "speech-8302c4": "sounds/speech-mp3/sound8302c4.mp3",
    "speech-8302cf": "sounds/speech-mp3/sound8302cf.mp3",
    "speech-8303c4": "sounds/speech-mp3/sound8303c4.mp3",
    "speech-84": "sounds/speech-mp3/sound84.mp3",
    "speech-8401c3": "sounds/speech-mp3/sound8401c3.mp3",
    "speech-8401c4": "sounds/speech-mp3/sound8401c4.mp3",
    "speech-8401cf": "sounds/speech-mp3/sound8401cf.mp3",
    "speech-840200": "sounds/speech-mp3/sound840200.mp3",
    "speech-8402c3": "sounds/speech-mp3/sound8402c3.mp3",
    "speech-8402c4": "sounds/speech-mp3/sound8402c4.mp3",
    "speech-8402cf": "sounds/speech-mp3/sound8402cf.mp3",
    "speech-8403c3": "sounds/speech-mp3/sound8403c3.mp3",
    "speech-8403c4": "sounds/speech-mp3/sound8403c4.mp3",
    "speech-8403cf": "sounds/speech-mp3/sound8403cf.mp3",
    "speech-85": "sounds/speech-mp3/sound85.mp3",
    "speech-86": "sounds/speech-mp3/sound86.mp3",
    "speech-87": "sounds/speech-mp3/sound87.mp3",
    "speech-88": "sounds/speech-mp3/sound88.mp3",
    "speech-89": "sounds/speech-mp3/sound89.mp3",
    "speech-8a": "sounds/speech-mp3/sound8a.mp3",
    "speech-8b": "sounds/speech-mp3/sound8b.mp3",
    "speech-8c": "sounds/speech-mp3/sound8c.mp3",
    "speech-8d": "sounds/speech-mp3/sound8d.mp3",
    "speech-8e": "sounds/speech-mp3/sound8e.mp3",
    "speech-8f": "sounds/speech-mp3/sound8f.mp3",
    "speech-8f01c4": "sounds/speech-mp3/sound8f01c4.mp3",
    "speech-8f0200": "sounds/speech-mp3/sound8f0200.mp3",
    "speech-8f02c3": "sounds/speech-mp3/sound8f02c3.mp3",
    "speech-8f02c4": "sounds/speech-mp3/sound8f02c4.mp3",
    "speech-8f02cf": "sounds/speech-mp3/sound8f02cf.mp3",
    "speech-8f03c4": "sounds/speech-mp3/sound8f03c4.mp3",
    "speech-a2": "sounds/speech-mp3/sounda2.mp3",
    "speech-a6": "sounds/speech-mp3/sounda6.mp3",
    "speech-a7": "sounds/speech-mp3/sounda7.mp3",
    "speech-a8": "sounds/speech-mp3/sounda8.mp3",
    "speech-a9": "sounds/speech-mp3/sounda9.mp3",
    "speech-c1": "sounds/speech-mp3/soundc1.mp3",
    "speech-c2": "sounds/speech-mp3/soundc2.mp3",
    "speech-c3": "sounds/speech-mp3/soundc3.mp3",
    "speech-c4": "sounds/speech-mp3/soundc4.mp3",
    "speech-c6": "sounds/speech-mp3/soundc6.mp3",
    "speech-c7": "sounds/speech-mp3/soundc7.mp3",
    "speech-c8": "sounds/speech-mp3/soundc8.mp3",
    "speech-c9": "sounds/speech-mp3/soundc9.mp3",
    "speech-cf": "sounds/speech-mp3/soundcf.mp3",
  },
  profiles: {
    80: {
      image: "speech-80",
      aligned: null,
      audio: null,
    },
    81: {
      image: "speech-81",
      aligned: null,
      audio: "speech-81",
    },
    82: {
      image: "speech-82",
      aligned: null,
      audio: "speech-82",
    },
    83: {
      image: "speech-83",
      aligned: null,
      audio: "speech-83",
    },
    84: {
      image: "speech-84",
      aligned: null,
      audio: "speech-84",
    },
    "00": {
      image: "speech-00",
      aligned: "aligned-speech-00",
      audio: null,
    },
    "01": {
      image: "speech-01",
      aligned: "aligned-speech-01",
      audio: "speech-01",
    },
    "02": {
      image: "speech-02",
      aligned: "aligned-speech-02",
      audio: "speech-02",
    },
    "03": {
      image: "speech-03",
      aligned: "aligned-speech-03",
      audio: "speech-03",
    },
    "04": {
      image: "speech-04",
      aligned: "aligned-speech-04",
      audio: "speech-04",
    },
    "05": {
      image: "speech-05",
      aligned: "aligned-speech-05",
      audio: "speech-05",
    },
    "06": {
      image: "speech-06",
      aligned: "aligned-speech-06",
      audio: "speech-06",
    },
    "07": {
      image: "speech-07",
      aligned: "aligned-speech-07",
      audio: "speech-07",
    },
    "0a": {
      image: "speech-0a",
      aligned: null,
      audio: "speech-0a",
    },
    "0b": {
      image: "speech-0b",
      aligned: null,
      audio: "speech-0b",
    },
    "0c": {
      image: "speech-0c",
      aligned: null,
      audio: "speech-0c",
    },
    "0d": {
      image: "speech-0d",
      aligned: null,
      audio: "speech-0d",
    },
    "0e": {
      image: "speech-0e",
      aligned: null,
      audio: "speech-0e",
    },
    "0f": {
      image: "speech-0f",
      aligned: null,
      audio: "speech-0f",
    },
    "8f": {
      image: "speech-8f",
      aligned: null,
      audio: "speech-8f",
    },
  },
};
