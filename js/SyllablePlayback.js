// The cue follows the audible end of the individual sounds without changing
// the playback deadline. Only a foreground synthesis can display it.
function trackMeloWait(prepared, soundsFinished, generation, figure) {
  clearMeloWait();
  if (!figure) return;
  var settled = false,
    timer = null;
  function clear() {
    if (timer !== null) clearTimeout(timer);
    if (clearMeloWait === clear) figure.classList.remove("melo-waiting");
  }
  clearMeloWait = clear;
  prepared.then(
    function () {
      settled = true;
      clear();
    },
    function () {
      settled = true;
      clear();
    },
  );
  soundsFinished.then(function (played) {
    if (!played || settled || generation !== soundPlaybackGeneration) return;
    var end = soundsFinished.articulationClock?.audibleEnd;
    var delay = Number.isFinite(end)
      ? Math.max(0, end + SPEECH_SYLLABLE_PAUSE_MS - articulationNow())
      : SPEECH_SYLLABLE_PAUSE_MS;
    timer = setTimeout(function () {
      if (!settled && generation === soundPlaybackGeneration)
        figure.classList.add("melo-waiting");
    }, delay);
  });
}

function afterIndividualSounds(finished, generation, pauseMs) {
  return finished.then(function (played) {
    if (!played || generation !== soundPlaybackGeneration) return false;
    var audibleEnd = finished.articulationClock?.audibleEnd;
    var delay = pauseMs === undefined ? SPEECH_SYLLABLE_PAUSE_MS : pauseMs;
    if (Number.isFinite(audibleEnd))
      delay = Math.max(0, audibleEnd + delay - articulationNow());
    return new Promise(function (resolve) {
      setTimeout(function () {
        resolve(generation === soundPlaybackGeneration);
      }, delay);
    });
  });
}

function audioOnsetDelay(context, when) {
  if (
    typeof context.getOutputTimestamp === "function" &&
    typeof performance !== "undefined"
  ) {
    var stamp = context.getOutputTimestamp();
    if (
      stamp &&
      stamp.performanceTime > 0 &&
      Number.isFinite(stamp.contextTime)
    ) {
      return Math.max(
        0,
        stamp.performanceTime +
          (when - stamp.contextTime) * 1000 -
          performance.now(),
      );
    }
  }
  return Math.max(
    0,
    (when -
      context.currentTime +
      (context.baseLatency || 0) +
      (context.outputLatency || 0)) *
      1000,
  );
}

// Estimate audible boundaries from the signal, leaving the audio unchanged.
function speechAudibleBounds(samples, rate) {
  if (!samples || !samples.length || !Number.isFinite(rate) || rate <= 0)
    return null;
  var peak = 0;
  for (var i = 0; i < samples.length; i++)
    peak = Math.max(peak, Math.abs(samples[i]));
  if (!Number.isFinite(peak) || peak < 0.0001) return null;
  var threshold = peak * 0.02,
    first = 0,
    last = samples.length - 1;
  while (first < last && Math.abs(samples[first]) < threshold) first++;
  while (last > first && Math.abs(samples[last]) < threshold) last--;
  return { start: first / rate, end: (last + 1) / rate };
}

function syllableStartListener(onStart) {
  if (!onStart) return undefined;
  var listener = function (index, delay, duration, start) {
    if (index === 0)
      onStart(Number.isFinite(start) ? start : articulationNow() + delay);
  };
  listener.target = onStart.target;
  return listener;
}

// Convert the desired audible onset to the audio context's clock.
function scheduledSpeechTime(context, samples, rate, target) {
  var now = context.currentTime;
  if (!Number.isFinite(target) || !Number.isFinite(now)) return now;
  var bounds = speechAudibleBounds(samples, rate);
  var latency = audioOnsetDelay(context, now);
  return (
    now +
    Math.max(
      0,
      (target - articulationNow() - latency) / 1000 -
        (bounds ? bounds.start : 0),
    )
  );
}

// The reported gap uses estimated audio output timestamps and signal boundaries.
// It cannot measure the physical speaker or microphone latency.
var lastSyllableTiming = null;
function prepareRecordedSyllable(syllable) {
  if (typeof fetch !== "function") return;
  var name = syllable.map(soundSourceName).join("");
  if (!recordedSyllables.has(name) && !specialSyllableRecordings.has(name))
    return;
  var context = getSyllableAudioContext();
  if (context) loadSyllableAudioBuffer(context, name).catch(function () {});
}

function reportSyllableTiming(text, path, end, start, synthesis) {
  var target = SPEECH_SYLLABLE_PAUSE_MS;
  var gap = Number.isFinite(end) && Number.isFinite(start) ? start - end : null;
  var report = {
    text: text,
    path: path,
    targetMs: target,
    toleranceMs: 50,
    estimatedGapMs: gap,
    overrunMs: gap === null ? null : Math.max(0, gap - target),
    synthesis: synthesis || null,
  };
  lastSyllableTiming = report;
  if (
    typeof window !== "undefined" &&
    window.dispatchEvent &&
    typeof CustomEvent === "function"
  )
    window.dispatchEvent(
      new CustomEvent("hundli-syllable-timing", { detail: report }),
    );
}

// Start the complete syllable only after all individual recordings and the pause.
function playFullSyllable(
  opening,
  lasting,
  closing,
  text,
  soundsFinished,
  figure,
) {
  "use strict";
  var generation = soundPlaybackGeneration;
  soundsFinished = soundsFinished || stagePlayback;
  // Use the recorded vowel for these open syllables to avoid a perceived
  // final stop in the model output. Other syllables keep their usual path.
  var recordedOpenS =
    opening === 0x82 && closing === 0 && (text === "소" || text === "수");
  var useMelo =
    !recordedOpenS &&
    typeof isMeloSyllable === "function" &&
    isMeloSyllable(text, opening, closing);
  // A complete recording takes precedence over model synthesis. Do not
  // start a model job until the recording has actually failed to play.
  var recordedName = [opening, lasting, closing].map(soundSourceName).join("");
  var preferRecording =
    recordedSyllables.has(recordedName) ||
    specialSyllableRecordings.has(recordedName);
  var recordingFailed = false;
  var prepared = useMelo && !preferRecording ? prepareMeloPaced(text) : null;
  if (prepared) trackMeloWait(prepared, soundsFinished, generation, figure);
  if (!useMelo || preferRecording)
    prepareRecordedSyllable([opening, lasting, closing]);
  var context = getSyllableAudioContext();
  var canSchedule =
    context &&
    Number.isFinite(context.currentTime) &&
    typeof context.createBufferSource === "function";
  var end = null,
    synthesis = null;
  soundsFinished.then(function (played) {
    if (played)
      end = Number.isFinite(soundsFinished.articulationClock?.audibleEnd)
        ? soundsFinished.articulationClock.audibleEnd
        : articulationNow();
  });
  if (prepared)
    prepared.then(function (result) {
      synthesis = result && result.metrics;
    });
  function onset(path) {
    var callback = function (start) {
      if (generation === soundPlaybackGeneration)
        reportSyllableTiming(text, path, end, start, synthesis);
    };
    callback.target =
      canSchedule && Number.isFinite(end)
        ? end + SPEECH_SYLLABLE_PAUSE_MS
        : null;
    return callback;
  }
  return afterIndividualSounds(
    soundsFinished,
    generation,
    // Start the gap clock when the last sound ends. Synthesis runs
    // concurrently so only time past this deadline can extend the gap.
    canSchedule ? 0 : SPEECH_SYLLABLE_PAUSE_MS,
  ).then(function (played) {
    if (!played || generation !== soundPlaybackGeneration) return false;
    var syllable = [opening, lasting, closing];
    function clear() {
      if (generation !== soundPlaybackGeneration) return Promise.resolve(false);
      return playClearSyllable(
        syllable,
        text,
        generation,
        onset("recorded"),
        recordingFailed,
      );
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
          function startSpeech() {
            if (generation !== soundPlaybackGeneration) return resolve(false);
            if (
              !speak(
                text,
                failed,
                function () {
                  resolve(true);
                },
                function () {
                  onset("speech synthesis")(articulationNow());
                },
              )
            )
              failed();
          }
          var delay =
            canSchedule && Number.isFinite(end)
              ? Math.max(0, end + SPEECH_SYLLABLE_PAUSE_MS - articulationNow())
              : 0;
          if (delay) setTimeout(startSpeech, delay);
          else startSpeech();
        });
      }
      return clear();
    }
    if (preferRecording)
      return playSoundQueue(
        [[0, recordedName]],
        syllableStartListener(onset("recorded")),
      ).then(function (played) {
        if (played || generation !== soundPlaybackGeneration) return played;
        recordingFailed = true;
        return useMelo ? synthesize() : fallback();
      });
    if (recordedOpenS)
      return playComposedSyllable(
        opening,
        lasting,
        closing,
        onset("recorded blend"),
        true,
      );
    if (!useMelo) return fallback();
    function synthesize() {
      if (!prepared) {
        prepared = prepareMeloPaced(text);
        trackMeloWait(prepared, soundsFinished, generation, figure);
        prepared.then(function (result) {
          synthesis = result && result.metrics;
        });
      }
      return playMeloPaced(text, generation, prepared, onset("MeloTTS")).then(
        function (ok) {
          return ok || generation !== soundPlaybackGeneration ? ok : fallback();
        },
      );
    }
    return synthesize();
  });
}

// Measured gated RMS outliers from the original MP3s. Only quiet recordings
// receive gain; the shared Speaker Volume still controls the final output.
var lessonRecordingGains = {
  "0b": 1.24,
  "0c": 1.59,
  "0d": 1.12,
  "0e": 1.31,
  "0f": 1.11,
  "05": 1.26,
  81: 1.79,
  "8c": 1.8,
  "8d": 1.43,
  a2: 1.38,
  "8002c1": 1.8,
  "8202c1": 1.76,
  830200: 1.33,
  810200: 1.29,
  c2: 1.27,
  c7: 1.27,
  c8: 1.27,
};

function lessonRecordingGain(name) {
  return lessonRecordingGains[name] || 1;
}

// Apply gain once to the decoded buffer, limiting peaks before caching it.
function balanceLessonRecording(buffer, name) {
  var gain = lessonRecordingGain(name);
  if (gain === 1) return buffer;
  var peak = 0;
  for (var channel = 0; channel < buffer.numberOfChannels; channel++) {
    var samples = buffer.getChannelData(channel);
    for (var i = 0; i < samples.length; i++)
      peak = Math.max(peak, Math.abs(samples[i]));
  }
  if (!peak) return buffer;
  gain = Math.min(gain, 0.95 / peak);
  for (var ch = 0; ch < buffer.numberOfChannels; ch++) {
    var data = buffer.getChannelData(ch);
    for (var j = 0; j < data.length; j++) data[j] *= gain;
  }
  return buffer;
}
