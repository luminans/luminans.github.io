// Start the complete syllable only after all individual recordings and the pause.
function playFullSyllable(opening, lasting, closing, text, soundsFinished) {
  "use strict";
  var generation = soundPlaybackGeneration;
  soundsFinished = soundsFinished || stagePlayback;
  var useMelo =
    typeof isMeloSyllable === "function" &&
    isMeloSyllable(text, opening, closing);
  var prepared = useMelo ? prepareMeloPaced(text) : null;
  return afterIndividualSounds(
    soundsFinished,
    generation,
    speechPauseFor(text),
  ).then(function (played) {
    if (!played || generation !== soundPlaybackGeneration) return false;
    var syllable = [opening, lasting, closing];
    function clear() {
      if (generation !== soundPlaybackGeneration) return Promise.resolve(false);
      return playClearSyllable(syllable, text, generation);
    }
    function fallback() {
      if (!useMelo && (opening === 0x84 || closing === 0xc4)) return clear();
      if (
        text &&
        /^[가-힣]$/.test(text) &&
        typeof window !== "undefined" &&
        window.speechSynthesis &&
        typeof speak === "function"
      ) {
        return new Promise(function (resolve) {
          function failed() {
            resolve(clear());
          }
          if (
            !speak(text, failed, function () {
              resolve(true);
            })
          )
            failed();
        });
      }
      return clear();
    }
    if (!useMelo) return fallback();
    return playMeloPaced(text, generation, prepared).then(function (ok) {
      return ok || generation !== soundPlaybackGeneration ? ok : fallback();
    });
  });
}
