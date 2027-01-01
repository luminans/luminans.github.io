/* Prefer a Korean voice and report failures so callers can use recordings. */
var activeKoreanSpeech = null;

// Use the same preferred voice ordering for narration and syllable reading.
function preferredSpeechVoices(voices) {
  function priority(voice) {
    if (/heami/i.test(voice.name)) return 0;
    if (/zira|aria|jenny|samantha|female|여성/i.test(voice.name)) return 1;
    if (/google/i.test(voice.name)) return 2;
    return 3;
  }
  return voices.slice().sort(function (a, b) {
    return priority(a) - priority(b);
  });
}

function stopKoreanSpeech() {
  if (!activeKoreanSpeech || !window.speechSynthesis) return;
  activeKoreanSpeech = null;
  window.speechSynthesis.cancel();
}

function speak(text, onError, onEnd, onStart) {
  if (!window.speechSynthesis || typeof SpeechSynthesisUtterance !== "function")
    return false;
  var synth = window.speechSynthesis;
  try {
    var voices = synth.getVoices().filter(function (voice) {
      return /^ko(?:-|_)/i.test(voice.lang);
    });
    voices = preferredSpeechVoices(voices);
    if (!voices.length) return false;
    var index = 0;
    function queueVoice() {
      var msg = new SpeechSynthesisUtterance(text);
      msg.lang = HangulConstants.voice.language;
      msg.voice = voices[index];
      msg.volume =
        HangulConstants.voice.volume *
        (typeof lessonVolume === "number" ? lessonVolume : 1);
      msg.rate = HangulConstants.voice.rate;
      msg.pitch = HangulConstants.voice.pitch;
      activeKoreanSpeech = msg;
      msg.onstart = function () {
        if (activeKoreanSpeech === msg && onStart) onStart();
      };
      msg.onend = function () {
        if (activeKoreanSpeech === msg) activeKoreanSpeech = null;
        if (onEnd) onEnd();
      };
      msg.onerror = function () {
        if (activeKoreanSpeech !== msg) return;
        activeKoreanSpeech = null;
        index++;
        if (index < voices.length) queueVoice();
        else if (onError) onError();
      };
      synth.speak(msg);
    }
    queueVoice();
    return true;
  } catch (error) {
    activeKoreanSpeech = null;
    return false;
  }
}

if (typeof window !== "undefined" && window.speechSynthesis)
  window.speechSynthesis.getVoices();
