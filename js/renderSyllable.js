/*jslint browser: true*/
/*global renderSound, renderSpeech, insertPaths4Syllable, speak*/

var SPEECH_ANIMATION_INTERVAL = HangulConstants.timing.stageMs;
var soundPlaybackTimers = [],
  soundPlaybackPlayers = [];

// Replaced by the foreground synthesis cue while a lesson is active.
var clearMeloWait = function () {};

function stopSoundPlayback() {
  "use strict";
  clearMeloWait();

  if (
    typeof stopMeloPaced === "function" &&
    !(typeof meloPending !== "undefined" && meloPending?.background)
  )
    stopMeloPaced();
  if (typeof stopKoreanSpeech === "function") stopKoreanSpeech();
  soundPlaybackTimers.forEach(function (timer) {
    clearTimeout(timer);
  });
  soundPlaybackTimers = [];
  soundPlaybackPlayers.forEach(function (player) {
    player.pause();
    player.currentTime = 0;
  });
  soundPlaybackPlayers = [];
  if (cancelActiveSound) cancelActiveSound();
  soundPlaybackGeneration++;
}

var soundPlaybackGeneration = 0,
  cancelActiveSound = null,
  stagePlayback = Promise.resolve();

// Separate the individual sounds from the complete syllable for listening practice.
var SPEECH_SYLLABLE_PAUSE_MS = HangulConstants.timing.syllablePauseMs;

function speechPauseFor(text) {
  return typeof text === "string" && /^[가-힣]{2,}$/.test(text)
    ? HangulConstants.timing.regularSyllablePauseMs
    : SPEECH_SYLLABLE_PAUSE_MS;
}

// Decode and reuse the original recordings. Each playback gets new source nodes.
var syllableAudioContext = null,
  syllableAudioBuffers = new Map();

// Programmatic volume changes also adjust audio already playing.
var lessonVolume = 1,
  lessonGain = null;

function setLessonVolume(value) {
  lessonVolume = Math.max(0, Math.min(1, value));
  if (lessonGain) lessonGain.gain.value = lessonVolume;
  soundPlaybackPlayers.forEach(function (player) {
    player.volume = Math.min(1, lessonVolume * (player.hundliGain || 1));
  });
}

function speechOutput(context) {
  if (!context.createGain) return context.destination;
  if (!lessonGain) {
    lessonGain = context.createGain();
    lessonGain.gain.value = lessonVolume;
    lessonGain.connect(context.destination);
  }
  return lessonGain;
}

function soundSourceName(source) {
  return typeof source === "string"
    ? source
    : source.toString(16).padStart(2, "0");
}

// Resolve the cross-platform MP3 and WAV recordings from the resource catalog.
function speechAudioPath(name) {
  return HundliResources.sounds["speech-" + name] || null;
}

function getSyllableAudioContext() {
  if (syllableAudioContext) return syllableAudioContext;
  if (typeof window === "undefined") return null;
  var AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  try {
    syllableAudioContext = new AudioContextClass();
  } catch (error) {
    return null;
  }
  return syllableAudioContext;
}

var prefetchedSpeechBytes = new Map(),
  speechProfileImages = [];

// Warm the small primitive profiles and recordings before the first tap.
function preloadSpeechProfiles() {
  if (typeof Image === "function" && !speechProfileImages.length) {
    HangulConstants.preload.profileFrames
      .map(function (frame) {
        return HundliResources.images[HundliResources.profiles[frame].image];
      })
      .concat(
        ["00", "01", "02", "03", "04", "05", "06", "07"].map(function (frame) {
          return HundliResources.images[
            HundliResources.profiles[frame].aligned
          ];
        }),
        [HundliResources.images["speech-07-flat-profile"]],
      )
      .forEach(function (file) {
        var image = new Image();
        image.src = file;
        if (typeof image.decode === "function")
          image.decode().catch(function () {});
        speechProfileImages.push(image);
      });
  }
  if (typeof fetch === "function") {
    HangulConstants.preload.soundFiles.forEach(function (name) {
      if (prefetchedSpeechBytes.has(name)) return;
      var download = fetch(speechAudioPath(name))
        .then(function (response) {
          return response.ok ? response.arrayBuffer() : null;
        })
        .catch(function () {
          return null;
        });
      prefetchedSpeechBytes.set(name, download);
    });
    var OfflineContext =
      window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (OfflineContext) {
      try {
        var decoder = new OfflineContext(1, 1, 44100);
        HangulConstants.preload.soundFiles.forEach(function (name) {
          loadSyllableAudioBuffer(decoder, name).catch(function () {});
        });
      } catch (error) {
        // Byte prefetching still works when offline decoding is unavailable.
      }
    }
  }
}

function loadSyllableAudioBuffer(context, source) {
  if (source && source.connected) {
    return Promise.all(
      source.connected.map(function (part) {
        return loadSyllableAudioBuffer(context, part);
      }),
    ).then(function (buffers) {
      var rate = context.sampleRate,
        vowelIndex = source.vowelIndex === undefined ? 1 : source.vowelIndex,
        pieces = buffers.map(function (buffer, index) {
          var data = buffer.getChannelData(0),
            start = Math.round(
              rate *
                (index === vowelIndex
                  ? 0
                  : index < vowelIndex
                    ? HangulConstants.splice.openingTrimSeconds
                    : HangulConstants.splice.closingTrimSeconds),
            ),
            length = Math.min(
              data.length - start,
              Math.round(
                rate *
                  (index === vowelIndex
                    ? HangulConstants.splice.vowelSeconds
                    : HangulConstants.splice.consonantSeconds),
              ),
            );
          return data.subarray(start, start + Math.max(0, length));
        }),
        overlap = Math.round(rate * HangulConstants.splice.overlapSeconds),
        blends = [],
        length = 0;
      pieces.forEach(function (piece, index) {
        var blend = index
          ? Math.min(overlap, piece.length, pieces[index - 1].length)
          : 0;
        blends.push(blend);
        length += piece.length - blend;
      });
      var result = context.createBuffer(1, length, rate),
        output = result.getChannelData(0),
        offset = 0;
      pieces.forEach(function (piece, index) {
        var blend = blends[index];
        offset -= blend;
        for (var i = 0; i < piece.length; i++) {
          var weight = i < blend ? i / blend : 1;
          output[offset + i] =
            output[offset + i] * (1 - weight) + piece[i] * weight;
        }
        offset += piece.length;
      });
      // Fade the final vowel of explicitly composed open syllables.
      if (source.fadeEnd) {
        var fade = Math.min(length, Math.round(rate * 0.025));
        for (var end = 0; end < fade; end++)
          output[length - fade + end] *= (fade - 1 - end) / fade;
      }
      return result;
    });
  }
  var name = soundSourceName(source);
  if (!speechAudioPath(name))
    return Promise.reject(new Error("Unknown speech recording: " + name));
  if (!syllableAudioBuffers.has(name)) {
    function download() {
      return fetch(speechAudioPath(name)).then(function (response) {
        if (!response.ok) throw new Error("Audio could not be loaded: " + name);
        return response.arrayBuffer();
      });
    }
    var prefetched = prefetchedSpeechBytes.get(name),
      bytes = prefetched
        ? prefetched.then(function (data) {
            return data ? data.slice(0) : download();
          })
        : download(),
      loading = bytes
        .then(function (data) {
          return new Promise(function (resolve, reject) {
            var decoded = context.decodeAudioData(data, resolve, reject);
            if (decoded && decoded.then) decoded.then(resolve, reject);
          });
        })
        .then(function (buffer) {
          return balanceLessonRecording(buffer, name);
        })
        .catch(function (error) {
          syllableAudioBuffers.delete(name);
          throw error;
        });
    syllableAudioBuffers.set(name, loading);
  }
  return syllableAudioBuffers.get(name);
}

// Fallback for browsers or environments without usable Web Audio.
function playHtmlSoundQueue(stages, generation, onStage) {
  // Without Web Audio, play the original components in order.
  stages = stages.reduce(function (expanded, stage) {
    if (stage[1] && stage[1].connected) {
      stage[1].connected.forEach(function (part, index) {
        expanded.push([index ? 0 : stage[0], part]);
      });
    } else expanded.push(stage);
    return expanded;
  }, []);
  var started = Date.now(),
    success = true;
  return new Promise(function (resolve) {
    function next(index) {
      if (generation !== soundPlaybackGeneration || index >= stages.length) {
        resolve(success && generation === soundPlaybackGeneration);
        return;
      }
      var stage = stages[index];
      function startStage() {
        if (generation !== soundPlaybackGeneration) {
          resolve(false);
          return;
        }
        var source = speechAudioPath(soundSourceName(stage[1]));
        if (!source) {
          success = false;
          next(index + 1);
          return;
        }
        var player = new Audio(source),
          finished = false;
        player.hundliGain = lessonRecordingGain(soundSourceName(stage[1]));
        player.volume = Math.min(1, lessonVolume * player.hundliGain);
        soundPlaybackPlayers.push(player);
        function finish(cancelled, failed) {
          if (finished) return;
          finished = true;
          player.removeEventListener("ended", ended);
          player.removeEventListener("error", failure);
          cancelActiveSound = null;
          if (cancelled) resolve(false);
          else {
            if (failed) success = false;
            next(index + 1);
          }
        }
        function ended() {
          finish(false, false);
        }
        function failure() {
          finish(false, true);
        }
        cancelActiveSound = function () {
          finish(true, false);
        };
        player.addEventListener("ended", ended);
        player.addEventListener("error", failure);
        var playback = player.play();
        if (onStage) {
          if (playback && playback.then)
            playback.then(
              function () {
                if (generation === soundPlaybackGeneration) onStage(index, 0);
              },
              function () {},
            );
          else onStage(index, 0);
        }
        if (playback && playback.catch) playback.catch(failure);
      }
      var delay = Math.max(
        0,
        stage[0] - (Date.now() - started),
        index === 0 && onStage?.target ? onStage.target - articulationNow() : 0,
      );
      if (delay) soundPlaybackTimers.push(setTimeout(startStage, delay));
      else startStage();
    }
    next(0);
  });
}

// Schedule complete buffers on the audio clock, preserving the animation offsets
// when possible and extending a stage when its recording lasts longer.
function playSoundQueue(stages, onStage) {
  "use strict";
  var generation = soundPlaybackGeneration,
    context = getSyllableAudioContext();
  if (!stages.length) return Promise.resolve(true);
  if (!context || typeof fetch !== "function")
    return playHtmlSoundQueue(stages, generation, onStage);
  var ready =
    context.state === "suspended" ? context.resume() : Promise.resolve();
  return Promise.all([
    ready,
    Promise.all(
      stages.map(function (stage) {
        return loadSyllableAudioBuffer(context, stage[1]);
      }),
    ),
  ])
    .then(function (loaded) {
      if (generation !== soundPlaybackGeneration) return false;
      return new Promise(function (resolve) {
        var buffers = loaded[1],
          nodes = [],
          remaining = buffers.length,
          start = context.currentTime,
          end = start,
          finished = false;
        function finish(success) {
          if (finished) return;
          finished = true;
          cancelActiveSound = null;
          nodes.forEach(function (node) {
            node.disconnect();
          });
          resolve(success);
        }
        cancelActiveSound = function () {
          nodes.forEach(function (node) {
            try {
              node.stop();
            } catch (error) {
              /* Already ended. */
            }
          });
          finish(false);
        };
        buffers.forEach(function (buffer, index) {
          var node = context.createBufferSource(),
            when = Math.max(
              start + stages[index][0] / 1000,
              end,
              index === 0 && onStage?.target
                ? scheduledSpeechTime(
                    context,
                    buffer.getChannelData(0),
                    buffer.sampleRate,
                    onStage.target,
                  )
                : start,
            );
          node.buffer = buffer;
          // Preserve the recording's native duration and pitch.
          node.playbackRate.setValueAtTime(1, when);
          node.detune.setValueAtTime(0, when);
          node.connect(speechOutput(context));
          node.onended = function () {
            remaining--;
            if (!remaining) finish(true);
          };
          nodes.push(node);
          if (onStage) {
            var bounds =
              typeof buffer.getChannelData === "function"
                ? speechAudibleBounds(
                    buffer.getChannelData(0),
                    buffer.sampleRate,
                  )
                : null;
            onStage(
              index,
              audioOnsetDelay(context, when),
              buffer.duration * 1000,
              bounds
                ? articulationNow() +
                    audioOnsetDelay(context, when + bounds.start)
                : undefined,
              bounds
                ? articulationNow() +
                    audioOnsetDelay(context, when + bounds.end)
                : undefined,
            );
          }
          node.start(when);
          end = when + buffer.duration;
        });
      });
    })
    .catch(function () {
      if (generation !== soundPlaybackGeneration) return false;
      return playHtmlSoundQueue(stages, generation, onStage);
    });
}

// make a sequence of sound sources
function speakSound4Syllable(opening, lasting, closing, interval) {
  "use strict";

  // Initial ㅇ is silent in the complete syllable. Play its neutral reference
  // sound separately so all three written stages can be heard in practice.
  if (opening === HangulConstants.silentOpening) {
    if (!lasting && !closing) return [[0, HangulConstants.throatReference]];
    opening = HangulConstants.throatReference;
  }
  var time = 0,
    result = [],
    timeline = speechStageTimeline(opening, lasting, closing, interval);
  if (opening !== 0) {
    result.push([timeline.opening.start, opening]);
  }
  if (lasting !== 0) {
    time = timeline.lasting.start;
    if (lasting & 0x10) {
      result.push([time, 0x10]);
      time += interval / 2;
      lasting = lasting & 0xef;
    }
    if (lasting & 0x20) {
      lasting = lasting & 0x1f;
      var flat_lasting = lasting & 0xf7; // lasting sound with flat tongue
      result.push([time, flat_lasting + 2]);
      time += interval / 2;
    }
    result.push([time, lasting]);
    time += interval;
  }
  if (closing !== 0) {
    var closingParts = compoundClosingParts(closing) || [closing];
    closingParts.forEach(function (part, index) {
      result.push([
        timeline.closing.start + (index * interval) / 2,
        identicalClosing(part),
      ]);
    });
  }
  return result;
}

// reduce to homorganic articulation
function identicalClosing(sound) {
  "use strict";

  // Tense final consonants use their plain closing articulation.
  // Doubled finals retain their written shape in the table, but use the
  // corresponding single closing sound for audio and articulation.
  if (sound >= 0xe1 && sound <= 0xe9) return sound - 0x20;
  if (sound === 0xc0) return 0xc4;
  if (sound === 0xca) return 0xc8;
  if (sound === 0xd9) return 0xc9;
  if (sound === 0xd2) return 0xc2;
  if (sound > 0xca && sound < 0xcf) {
    return sound - 5;
  } else {
    return sound;
  }
}

function renderSound(opening, lasting, closing) {
  "use strict";

  stopSoundPlayback();
  closing = identicalClosing(closing);
  var syllable = speakSound4Syllable(
    opening,
    lasting,
    closing,
    SPEECH_ANIMATION_INTERVAL,
  );

  var listeners = [],
    notifications = [],
    clock = { audibleEnd: null };
  stagePlayback = playSoundQueue(
    syllable,
    function (index, delay, duration, start, end) {
      if (Number.isFinite(end))
        clock.audibleEnd = Math.max(clock.audibleEnd || 0, end);
      var event = {
        index: index,
        delay: delay,
        duration: duration,
        at: articulationNow() + delay,
      };
      notifications.push(event);
      listeners.forEach(function (listener) {
        listener(event);
      });
    },
  );
  clock.stages = syllable;
  clock.generation = soundPlaybackGeneration;
  clock.subscribe = function (listener) {
    notifications.forEach(listener);
    listeners.push(listener);
  };
  stagePlayback.articulationClock = clock;
  return stagePlayback;
}

function articulationNow() {
  return typeof performance !== "undefined" &&
    typeof performance.now === "function"
    ? performance.now()
    : Date.now();
}

// Map the nominal articulation timeline onto the actual audio cue schedule.
function articulationSegment(event, clock, timeline) {
  var cue = clock.stages[event.index];
  if (!cue) return null;
  var next = clock.stages[event.index + 1],
    end = next ? next[0] : timeline.end + 1,
    span = Math.max(1, end - cue[0]),
    scale =
      !next && event.duration !== undefined
        ? event.duration / span
        : Math.max(1, (event.duration || 0) / span);
  return {
    start: cue[0],
    end: end,
    scale: scale,
    delay: Math.max(0, event.at - articulationNow()),
  };
}

// Play each consonant-name syllable using the existing sound sources.
function playSyllableSequence(text) {
  "use strict";
  stopSoundPlayback();
  var stages = [],
    syllables = [],
    characters = [];
  splitSpeechSyllables(text).forEach(function (character) {
    var syllable = text2syllable(character);
    if (!syllable) return;
    syllables.push(syllable);
    characters.push(character);
    speakSound4Syllable(
      syllable[0],
      syllable[1],
      identicalClosing(syllable[2]),
      SPEECH_ANIMATION_INTERVAL,
    ).forEach(function (speech) {
      stages.push([0, speech[1]]);
    });
  });
  stagePlayback = playSoundQueue(stages);
  var generation = soundPlaybackGeneration;
  afterIndividualSounds(
    stagePlayback,
    generation,
    speechPauseFor(characters.join("")),
  ).then(function (played) {
    if (!played || generation !== soundPlaybackGeneration) return;
    function next(index) {
      if (generation !== soundPlaybackGeneration || index >= syllables.length)
        return;
      playNameSyllable(syllables[index], characters[index], generation).then(
        function (played) {
          if (played) next(index + 1);
        },
      );
    }
    next(0);
  });
}

function playNameSyllable(syllable, text, generation) {
  if (
    typeof isMeloSyllable === "function" &&
    isMeloSyllable(text, syllable[0], syllable[2])
  ) {
    if (generation !== soundPlaybackGeneration) return Promise.resolve(false);
    var recordingFailed = false;
    function synthesize() {
      return playMeloPaced(text, generation).then(function (played) {
        if (played || generation !== soundPlaybackGeneration) return played;
        return playClearSyllable(
          syllable,
          text,
          generation,
          undefined,
          recordingFailed,
        );
      });
    }
    var name = syllable.map(soundSourceName).join("");
    if (recordedSyllables.has(name))
      return playSoundQueue([[0, name]]).then(function (played) {
        if (played || generation !== soundPlaybackGeneration) return played;
        recordingFailed = true;
        return synthesize();
      });
    return synthesize();
  }
  // The two regular names use the recorded components after the shared pause.
  if (text === "느" || text === "은" || text === "르" || text === "을") {
    if (generation !== soundPlaybackGeneration) return Promise.resolve(false);
    return playComposedSyllable(syllable[0], syllable[1], syllable[2]);
  }
  return playClearSyllable(syllable, text, generation);
}

// Compose archaic syllables whose private-use glyphs cannot be spoken by TTS.
function playComposedSyllable(opening, lasting, closing, onStart, fadeEnd) {
  "use strict";
  var parts = [];
  if (opening && opening !== 0x80) parts.push(opening);
  var vowelIndex = parts.length;
  if (lasting) parts.push(lasting);
  if (closing)
    (compoundClosingParts(closing) || [closing]).forEach(function (part) {
      parts.push(identicalClosing(part));
    });
  if (!parts.length) return Promise.resolve(false);
  var source =
    parts.length === 1
      ? parts[0]
      : { connected: parts, vowelIndex: vowelIndex };
  if (fadeEnd && parts.length > 1) source.fadeEnd = true;
  stagePlayback = playSoundQueue([[0, source]], syllableStartListener(onStart));
  return stagePlayback;
}

// Complete special-consonant recordings present in sounds/.
var specialSyllableRecordings = new Set(HangulConstants.specialSyllables),
  recordedSyllables = new Set(HangulConstants.recordedSyllables);

// Prefer the complete recording. Otherwise join the original sound components
// in one buffer, with speech synthesis available if audio playback fails.
function playClearSyllable(
  syllable,
  text,
  generation,
  onStart,
  recordingFailed,
) {
  if (generation !== soundPlaybackGeneration) return Promise.resolve(false);
  var opening = syllable[0],
    lasting = syllable[1],
    closing = syllable[2];
  if (opening === 0x84 || closing === 0xc4) {
    if (recordingFailed) return Promise.resolve(false);
    return playSpecialSyllable(syllable, onStart) || Promise.resolve(false);
  }
  var name = syllable.map(soundSourceName).join("");
  var canSpeak =
      text &&
      !/[\uE000-\uF8FF\u1100-\u11ff]/.test(text) &&
      typeof speak === "function",
    fileSpeech =
      canSpeak &&
      typeof window !== "undefined" &&
      window.location &&
      window.location.protocol === "file:";
  function spoken() {
    if (!canSpeak || generation !== soundPlaybackGeneration)
      return Promise.resolve(false);
    return new Promise(function (resolve) {
      if (
        !speak(
          text,
          function () {
            resolve(false);
          },
          function () {
            resolve(true);
          },
        )
      )
        resolve(false);
    });
  }
  function composed() {
    if (generation !== soundPlaybackGeneration) return Promise.resolve(false);
    // Local files cannot usually be fetched for Web Audio composition.
    if (fileSpeech)
      return spoken().then(function (played) {
        if (played || generation !== soundPlaybackGeneration) return played;
        return playComposedSyllable(opening, lasting, closing, onStart);
      });
    return playComposedSyllable(opening, lasting, closing, onStart);
  }
  var playback =
    !recordingFailed && recordedSyllables.has(name)
      ? playSoundQueue([[0, name]], syllableStartListener(onStart)).then(
          function (played) {
            return played || composed();
          },
        )
      : composed();
  return playback.then(function (played) {
    if (played || generation !== soundPlaybackGeneration) return played;
    return fileSpeech ? false : spoken();
  });
}

function playSpecialSyllable(syllable, onStart) {
  var name = syllable.map(soundSourceName).join("");
  if (specialSyllableRecordings.has(name)) {
    stagePlayback = playSoundQueue([[0, name]], syllableStartListener(onStart));
  } else if (
    syllable[0] === 0x84 &&
    !syllable[2] &&
    (syllable[1] === 0x01 || syllable[1] === 0x03)
  ) {
    // These two open syllables have no complete recording.
    stagePlayback = playSoundQueue(
      [[0, { connected: [syllable[0], syllable[1]] }]],
      syllableStartListener(onStart),
    );
  } else {
    console.warn("No complete special-consonant recording:", name);
    return null;
  }
  return stagePlayback;
}

// reduce to homorganic articulation
function homorganicSound(sound) {
  "use strict";

  sound = sound & 0x0f;
  if (sound !== 0x0f) {
    sound = sound % 5;
  }
  return sound | 0x80;
}

// make a sequence of speech articulation
function articulateSpeech4Syllable(opening, lasting, closing, interval) {
  "use strict";

  var time = 0,
    half_interval = interval / 2,
    result = [],
    timeline = speechStageTimeline(opening, lasting, closing, interval);
  if (opening !== 0) {
    result.push([timeline.opening.start, homorganicSound(opening)]);
    result.push([timeline.opening.start + timeline.opening.duration, 0]);
  }
  if (lasting !== 0) {
    time = timeline.lasting.start;
    if (lasting & 0x10) {
      // pre-iotized vowels
      result.push([time, 0x01]);
      time += half_interval;
      lasting = lasting & 0xef;
    }
    if (lasting & 0x20) {
      lasting = lasting & 0x1f;
      var flat_lasting = lasting & 0xf7; // lasting sound with flat tongue
      result.push([time, flat_lasting + 2]);
      time += interval / 2;
    }
    result.push([time, lasting]);
    time += interval;
  }
  if (closing !== 0) {
    result.push([timeline.closing.start - half_interval, 0]);
    (compoundClosingParts(closing) || [closing]).forEach(
      function (part, index) {
        result.push([
          timeline.closing.start + index * half_interval,
          homorganicSound(identicalClosing(part)),
        ]);
      },
    );
  }
  result.push([timeline.end, 0]);
  return result;
}

function speechStageTimeline(opening, lasting, closing, interval) {
  "use strict";

  var time = 0,
    half_interval = interval / 2,
    timeline = {};
  if (opening !== 0) {
    timeline.opening = { start: time, duration: half_interval };
    time += interval;
  }
  if (lasting !== 0) {
    timeline.lasting = {
      start: time,
      duration:
        interval +
        (lasting & 0x10 ? half_interval : 0) +
        (lasting & 0x20 ? half_interval : 0),
    };
    time += timeline.lasting.duration;
  }
  if (closing !== 0) {
    var closingDuration = compoundClosingParts(closing)
      ? interval
      : half_interval;
    timeline.closing = {
      start: time + half_interval,
      duration: closingDuration,
    };
    time += half_interval + closingDuration;
  }
  timeline.end = time;
  return timeline;
}

var speechAnimationStates = new WeakMap();

// Stop a previously selected profile without restarting any other profile.
function resetSpeechProfile(canvas, preservePose) {
  var state = speechAnimationStates.get(canvas);
  if (!state) return;
  state.timers.forEach(function (timer) {
    clearTimeout(timer);
  });
  state.timers = [];
  speechAnimationStates.delete(canvas);
  if (preservePose === true) return;
  if (
    typeof window === "undefined" ||
    typeof window.setVowelProfileFrame !== "function" ||
    !window.setVowelProfileFrame(canvas, null)
  )
    canvas.src = state.restingImage;
}
function renderSpeech(
  canvas,
  opening,
  lasting,
  closing,
  playback,
  profileStage,
  directVowel,
  holdPose,
  boundaryFrames,
) {
  "use strict";

  var state = speechAnimationStates.get(canvas),
    syllable = articulateSpeech4Syllable(
      opening,
      lasting,
      closing,
      SPEECH_ANIMATION_INTERVAL,
    );

  if (directVowel)
    syllable = syllable.filter(function (frame) {
      return frame[1] !== 0;
    });

  if (holdPose && boundaryFrames) syllable = boundaryFrames;
  if (!state) {
    state = { restingImage: canvas.src, timers: [] };
    speechAnimationStates.set(canvas, state);
  }
  // Each selection supplies its own base pose, including on replay.
  if (directVowel) state.restingImage = canvas.src;
  state.timers.forEach(function (timer) {
    clearTimeout(timer);
  });
  state.timers = [];

  function showFrame(speech) {
    var hex_name = speech[1].toString(16).padStart(2, "0"),
      img_name =
        HundliResources.images[
          hex_name === "07" ? "speech-07-flat-profile" : "speech-" + hex_name
        ] || state.restingImage;
    if (
      typeof window.setVowelProfileFrame !== "function" ||
      !window.setVowelProfileFrame(canvas, hex_name)
    )
      canvas.src = img_name;
  }
  function rest() {
    if (holdPose) {
      isIdleArticulation = true;
      return;
    }
    if (
      typeof window.setVowelProfileFrame !== "function" ||
      !window.setVowelProfileFrame(canvas, null)
    ) {
      canvas.src = state.restingImage;
    }
    isIdleArticulation = true;
  }
  var clock = playback && playback.articulationClock;
  if (clock) {
    var cues = clock.stages,
      timeline = speechStageTimeline(
        opening,
        lasting,
        closing,
        SPEECH_ANIMATION_INTERVAL,
      );
    function stageAt(time) {
      if (timeline.closing && time >= timeline.closing.start) return "closing";
      if (timeline.lasting && time >= timeline.lasting.start) return "lasting";
      return "opening";
    }
    // Pre-iotized vowels begin at ㅣ without a neutral intermediate pose.
    if (directVowel) showFrame([0, 1]);
    else if (!holdPose) rest();
    clock.subscribe(function (event) {
      if (clock.generation !== soundPlaybackGeneration) return;
      var segment = articulationSegment(event, clock, timeline);
      if (!segment) return;
      syllable.forEach(function (speech) {
        if (speech[0] < segment.start || speech[0] >= segment.end) return;
        function display() {
          if (clock.generation !== soundPlaybackGeneration) return;
          if (
            holdPose &&
            (speech[1] === 0 || stageAt(speech[0]) !== profileStage)
          )
            return;
          showFrame(
            profileStage && stageAt(speech[0]) !== profileStage
              ? [0, 0]
              : speech,
          );
        }
        // Start the onset pose just before audible playback so the browser
        // can paint the decoded SVG by the time the sound is heard.
        var delay = segment.delay + (speech[0] - segment.start) * segment.scale;
        if (speech[0] === segment.start)
          delay = Math.max(0, delay - HangulConstants.timing.visualLeadMs);
        if (delay === 0 && speech[0] === segment.start) {
          display();
          return;
        }
        state.timers.push(setTimeout(display, delay));
      });
      if (!cues[event.index + 1])
        state.timers.push(
          setTimeout(
            function () {
              if (clock.generation === soundPlaybackGeneration) rest();
            },
            segment.delay + (segment.end - segment.start) * segment.scale,
          ),
        );
    });
    return;
  }
  syllable.forEach(function (speech) {
    if (holdPose && speech[1] === 0) return;
    state.timers.push(
      setTimeout(function () {
        showFrame(speech);
      }, speech[0]),
    );
  });
  state.timers.push(setTimeout(rest, syllable.slice(-1)[0][0] + 1));
}
