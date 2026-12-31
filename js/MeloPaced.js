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

function stopMeloPaced() {
  if (!meloPending) return;
  clearTimeout(meloPending.timer);
  meloPending.resolve(null);
  meloPending = null;
  meloWorker.terminate();
  meloWorker = null;
}

function prepareMeloPaced(text) {
  if (
    !meloWorkerUrl ||
    typeof Worker !== "function" ||
    typeof window === "undefined" ||
    window.location.protocol === "file:"
  )
    return Promise.resolve(null);
  if (meloCache.has(text)) return Promise.resolve(meloCache.get(text));
  if (meloPending && meloPending.text === text) return meloPending.promise;
  stopMeloPaced();
  try {
    if (!meloWorker) meloWorker = new Worker(meloWorkerUrl);
  } catch (error) {
    return Promise.resolve(null);
  }
  var id = ++meloId;
  var promise = new Promise(function (resolve) {
    var timer = setTimeout(stopMeloPaced, 120000);
    meloPending = { id: id, text: text, resolve: resolve, timer: timer };
  });
  meloPending.promise = promise;
  meloWorker.onmessage = function (event) {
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
      if (meloCache.size >= 32) meloCache.delete(meloCache.keys().next().value);
      meloCache.set(pending.text, result);
    }
    pending.resolve(result);
  };
  meloWorker.onerror = stopMeloPaced;
  try {
    meloWorker.postMessage({ id: id, text: text });
  } catch (error) {
    stopMeloPaced();
  }
  return promise;
}

function playMeloPaced(text, generation, prepared) {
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
          node.start();
        });
      });
    })
    .catch(function () {
      return false;
    });
}
