/* Prefer a Korean voice and report failures so callers can use recordings. */
var activeKoreanSpeech = null;

function stopKoreanSpeech() {
  if (!activeKoreanSpeech || !window.speechSynthesis) return;
  activeKoreanSpeech = null;
  window.speechSynthesis.cancel();
}

function speak(text, onError, onEnd) {
  if (!window.speechSynthesis || typeof SpeechSynthesisUtterance !== "function")
    return false;
  var synth = window.speechSynthesis;
  try {
    var voices = synth.getVoices().filter(function (voice) {
      return /^ko(?:-|_)/i.test(voice.lang);
    });
    function priority(voice) {
      if (/heami/i.test(voice.name)) return 0;
      if (/google/i.test(voice.name)) return 1;
      return 2;
    }
    voices.sort(function (a, b) {
      return priority(a) - priority(b);
    });
    if (!voices.length) return false;
    var index = 0;
    function queueVoice() {
      var msg = new SpeechSynthesisUtterance(text);
      msg.lang = HangulConstants.voice.language;
      msg.voice = voices[index];
      msg.volume = HangulConstants.voice.volume;
      msg.rate = HangulConstants.voice.rate;
      msg.pitch = HangulConstants.voice.pitch;
      activeKoreanSpeech = msg;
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
