# Module size review

Run `node .github/module-size.mjs .` before publication and against the staged
site. Physical lines include comments and blank lines. HTML, CSS and JavaScript
have review and hard limits of 500 and 1,000 lines. Other authored code has
limits of 100 and 150 lines. Third-party files under vendor are excluded.
The static site is its own delivered output, so the staged site is scanned too.

The following existing review-range files remain cohesive for these reasons.

| File | Reason to retain |
| --- | --- |
| js/renderSyllable.js | Coordinates playback generation, cancellation and audio fallback; keep shared playback state together until a tested separation is available. |
| js/HangulConstants.js | The letter path catalog is a single lookup table used by rendering. |
| js/sound-map.js | Coordinates the shared sound-map interactions and event lifecycle. |
| js/translations/explanations.js | The translation entries form one language-keyed catalog. |
| js/translations/consonants-and-syllables.js | Consonant and syllable translations share one lookup catalog. |
| css/sound-map/responsive-and-controls.css | Responsive control rules depend on cascade order across breakpoints. |
| css/sound-map/lesson-layout.css | Shared lesson layout selectors and their overrides depend on cascade order. |
| css/sound-map/base-and-cards.css | Base card styles and state selectors share the same cascade. |
| css/letter.css | Letter drawing and display rules share selectors and sizing variables. |
| sessions/basic_consonants.html | One ordered lesson with linked headings, figures and navigation. |
| sessions/hangul_wing.html | One ordered wing lesson with linked tables and navigation. |
| sessions/primitive_letters/index.html | One ordered primitive-letter lesson with linked figures and navigation. |
| sessions/derived_vowels.html | Paired vowel sections share navigation and lesson identifiers. |
| sessions/basic_vowels.html | Vowel examples and their figures share one lesson structure. |
| sessions/composite_consonants.html | The ordered consonant tables share lesson navigation and labels. |
| sessions/composite_vowels.html | The ordered vowel tables share lesson navigation and labels. |
| sessions/hundlism.html | The explanatory sections share a single lesson navigation sequence. |
| sessions/derived_consonants.html | The derived consonant figures and labels share one lesson structure. |
| index.html | The landing page contains the introduction and linked session entry points. |
| .github/verify-release.mjs | Inventory, digest verification and staging form one release validation operation. |
| .github/critical-release-integrity.test.mjs | The tests share the release integrity fixture and root configuration. |
