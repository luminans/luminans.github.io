/* On-demand, cancellable Korean synthesis. Original recordings remain available
   when the browser cannot load the model or when a historical sound is used. */
var meloWorker = null,
  meloPending = null,
  meloId = 0,
  meloCache = new Map();
var meloWorkerUrl =
  typeof document !== "undefined" && document.currentScript
    ? new URL("MeloPacedWorker.js", document.currentScript.src).href
    : null;

function isMeloSyllable(text, opening, closing) {
  return (
    typeof text === "string" &&
    /^[가-힣]$/.test(text) &&
    opening !== 0x84 &&
    closing !== 0xc4
  );
}

// Track actual worker times locally. Cache reads must never lower the
// prediction for a fresh synthesis on a slower processor.
var meloTimes = { load: null, inference: null, cache: null };
var meloSessionReady = false;
function handleMeloPreload(event, worker) {
  if (event.data.type !== "preloaded") return false;
  if (worker === meloWorker) {
    meloSessionReady = true;
    learnMeloTiming({ loadMs: event.data.loadMs });
  }
  return true;
}
function learnMeloTiming(metrics) {
  if (!metrics) return;
  function sample(key, ms) {
    if (!Number.isFinite(ms) || ms < 0) return;
    var old = meloTimes[key];
    meloTimes[key] = old === null ? ms : old * 0.7 + ms * 0.3;
  }
  if (metrics.cached) return sample("cache", metrics.elapsedMs);
  if (!metrics.sessionReused) sample("load", metrics.loadMs);
  sample("inference", metrics.inferenceMs);
}

function estimateMeloMs(text, cached) {
  if (meloCache.has(text)) return 0;
  if (cached) return meloTimes.cache;
  if (meloTimes.inference === null) return null;
  return meloTimes.inference + (meloSessionReady ? 0 : meloTimes.load || 0);
}

function stopMeloPaced() {
  if (!meloPending) return;
  clearTimeout(meloPending.timer);
  meloPending.resolve(null);
  meloPending = null;
  meloWorker.terminate();
  meloWorker = null;
  meloSessionReady = false;
}

function prepareMeloPaced(text) {
  if (
    !meloWorkerUrl ||
    typeof Worker !== "function" ||
    typeof window === "undefined" ||
    window.location.protocol === "file:"
  )
    return Promise.resolve(null);
  if (meloCache.has(text)) {
    var cached = meloCache.get(text);
    return Promise.resolve({
      audio: cached.audio,
      sampleRate: cached.sampleRate,
      metrics: { cached: true, cache: "memory", elapsedMs: 0, predictedMs: 0 },
    });
  }
  if (meloPending && meloPending.text === text) {
    meloPending.background = false;
    return meloPending.promise;
  }
  stopMeloPaced();
  try {
    if (!meloWorker) meloWorker = new Worker(meloWorkerUrl);
  } catch (error) {
    return Promise.resolve(null);
  }
  var estimate = estimateMeloMs(text, false);
  var id = ++meloId;
  var promise = new Promise(function (resolve) {
    var timer = setTimeout(stopMeloPaced, 120000);
    meloPending = { id: id, text: text, resolve: resolve, timer: timer };
  });
  meloPending.promise = promise;
  var owner = meloWorker;
  meloWorker.onmessage = function (event) {
    if (handleMeloPreload(event, owner)) return;
    if (!meloPending || event.data.id !== meloPending.id) return;
    var pending = meloPending;
    clearTimeout(pending.timer);
    meloPending = null;
    var result = event.data.audio
      ? {
          audio: event.data.audio,
          sampleRate: event.data.sampleRate,
          metrics: event.data.metrics,
        }
      : null;
    if (result) {
      if (!result.metrics?.cached) meloSessionReady = true;
      if (result.metrics) {
        result.metrics.predictedMs = result.metrics.cached
          ? estimateMeloMs(text, true)
          : estimate;
      }
      learnMeloTiming(result.metrics);
      if (meloCache.size >= 32) meloCache.delete(meloCache.keys().next().value);
      meloCache.set(pending.text, result);
    }
    pending.resolve(result);
  };
  owner.onerror = function () {
    if (owner === meloWorker) stopMeloPaced();
  };
  try {
    meloWorker.postMessage({ id: id, text: text });
  } catch (error) {
    stopMeloPaced();
  }
  return promise;
}

// Warm one visible syllable at a time. Never queue a lesson ahead of
// a click. A matching click takes over the in-flight promise.
function warmMeloLesson() {
  if (
    window.location.protocol === "file:" ||
    window.navigator?.connection?.saveData ||
    typeof IntersectionObserver !== "function"
  )
    return;
  var visible = new Map(),
    done = new Set(),
    scheduled = false;
  function schedule() {
    if (scheduled || document.hidden || !visible.size) return;
    scheduled = true;
    if (window.requestIdleCallback) window.requestIdleCallback(run);
    else setTimeout(run, 100);
  }
  function run() {
    scheduled = false;
    if (document.hidden) return;
    if (meloPending) {
      meloPending.promise.then(schedule);
      return;
    }
    for (var text of visible.values()) {
      if (done.has(text) || meloCache.has(text)) continue;
      var work = prepareMeloPaced(text);
      if (!meloPending) return;
      meloPending.background = true;
      work.then(function (result) {
        if (!result) {
          if (meloPending) meloPending.promise.then(schedule);
          return;
        }
        done.add(text);
        // Leave more idle time between jobs on slower processors.
        setTimeout(schedule, Math.min(2000, estimateMeloMsForIdle()));
      });
      return;
    }
  }
  function estimateMeloMsForIdle() {
    return Math.max(100, (meloTimes.inference || 0) / 4);
  }
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      var cell = entry.target;
      var text =
        cell.dataset.syllableText ||
        cell.dataset.originalText ||
        cell.textContent.trim();
      if (entry.isIntersecting && isMeloSyllable(text)) visible.set(cell, text);
      else visible.delete(cell);
    });
    schedule();
  });
  var relevant = false;
  document.querySelectorAll(".syltab").forEach(function (cell) {
    var text =
      cell.dataset.syllableText ||
      cell.dataset.originalText ||
      cell.textContent.trim();
    if (!isMeloSyllable(text)) return;
    relevant = true;
    observer.observe(cell);
  });
  function warm() {
    if (document.hidden || !relevant) return;
    if (!meloWorker && meloWorkerUrl && typeof Worker === "function") {
      try {
        var worker = new Worker(meloWorkerUrl);
        worker.onerror = function () {
          if (worker === meloWorker) {
            meloWorker = null;
            meloSessionReady = false;
          }
        };
        worker.onmessage = function (event) {
          handleMeloPreload(event, worker);
        };
        worker.postMessage({ preload: true });
        meloWorker = worker;
      } catch (error) {
        // A foreground click can retry or fall back to recorded components.
        if (worker) worker.terminate();
      }
    }
    schedule();
  }
  document.addEventListener("visibilitychange", warm);
  warm();
}
if (typeof document !== "undefined" && document.addEventListener)
  document.addEventListener("DOMContentLoaded", warmMeloLesson);

function playMeloPaced(text, generation, prepared, onStart) {
  return (prepared || prepareMeloPaced(text))
    .then(function (result) {
      if (!result || generation !== soundPlaybackGeneration) return false;
      var context = getSyllableAudioContext();
      if (!context) return false;
      var ready =
        context.state === "suspended" ? context.resume() : Promise.resolve();
      return ready.then(function () {
        if (generation !== soundPlaybackGeneration) return false;
        return new Promise(function (resolve) {
          var buffer = context.createBuffer(
            1,
            result.audio.length,
            result.sampleRate,
          );
          buffer.getChannelData(0).set(result.audio);
          var node = context.createBufferSource();
          node.buffer = buffer;
          node.connect(speechOutput(context));
          var finished = false;
          function finish(played) {
            if (finished) return;
            finished = true;
            cancelActiveSound = null;
            node.disconnect();
            resolve(played);
          }
          node.onended = function () {
            finish(true);
          };
          cancelActiveSound = function () {
            try {
              node.stop();
            } catch (error) {
              /* Already ended. */
            }
            finish(false);
          };
          var when = onStart?.target
            ? scheduledSpeechTime(
                context,
                result.audio,
                result.sampleRate,
                onStart.target,
              )
            : context.currentTime;
          node.start(when);
          if (onStart) {
            var bounds = speechAudibleBounds(result.audio, result.sampleRate);
            onStart(
              articulationNow() +
                audioOnsetDelay(context, when) +
                (bounds ? bounds.start * 1000 : 0),
            );
          }
        });
      });
    })
    .catch(function () {
      return false;
    });
}
