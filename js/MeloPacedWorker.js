/* Run the Korean model off the UI thread. The model is downloaded on first use. */
importScripts("../vendor/onnxruntime/ort.wasm.min.js", "MeloPrototype.js");

var modelUrl =
  "https://huggingface.co/gnyong/melotts-kr-onnx/resolve/c11013196ea7efe6ee06b418ec679212770533f7/melotts_kr_fp16_no_bert.onnx";
var sessionPromise,
  sessionLoadMs = null;
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = new URL(
  "../vendor/onnxruntime/",
  self.location.href,
).href;

function patchModel(bytes, manifest) {
  var patches = manifest.patches.map(function (patch) {
    return {
      start: patch.start,
      end: patch.end,
      bytes: Uint8Array.from(atob(patch.data), function (c) {
        return c.charCodeAt(0);
      }),
    };
  });
  var length = bytes.length;
  patches.forEach(function (patch) {
    length += patch.bytes.length - (patch.end - patch.start);
  });
  var result = new Uint8Array(length),
    source = 0,
    target = 0;
  patches.forEach(function (patch) {
    result.set(bytes.subarray(source, patch.start), target);
    target += patch.start - source;
    result.set(patch.bytes, target);
    target += patch.bytes.length;
    source = patch.end;
  });
  result.set(bytes.subarray(source), target);
  return result;
}

async function loadModel(manifest) {
  var cache = null,
    response;
  try {
    if (typeof caches !== "undefined")
      cache = await caches.open("hundli-melo-v1");
    if (cache) response = await cache.match(modelUrl);
  } catch (error) {
    cache = null;
  }
  var cached = !!response;
  if (!response) response = await fetch(modelUrl);
  if (!response.ok) throw Error("Korean model download failed");
  var bytes = new Uint8Array(await response.arrayBuffer());
  var digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  var hash = Array.from(digest, function (b) {
    return b.toString(16).padStart(2, "0");
  }).join("");
  if (bytes.length !== manifest.size || hash !== manifest.sha256) {
    if (cache) await cache.delete(modelUrl);
    throw Error("Korean model checksum mismatch");
  }
  if (cache && !cached) {
    try {
      await cache.put(modelUrl, new Response(bytes));
    } catch (error) {
      // Storage can be unavailable or full; synthesis still works in memory.
    }
  }
  return patchModel(bytes, manifest);
}

// MeloTTS uses the seven pronounced Korean coda categories.
var finalPhones = [
  "",
  "ᆨ",
  "ᆨ",
  "ᆨ",
  "ᆫ",
  "ᆫ",
  "ᆫ",
  "ᆮ",
  "ᆯ",
  "ᆨ",
  "ᆷ",
  "ᆯ",
  "ᆯ",
  "ᆯ",
  "ᆸ",
  "ᆯ",
  "ᆷ",
  "ᆸ",
  "ᆸ",
  "ᆮ",
  "ᆮ",
  "ᆼ",
  "ᆮ",
  "ᆮ",
  "ᆨ",
  "ᆮ",
  "ᆸ",
  "ᆮ",
];

function makeInputs(text, symbols) {
  var phones = Array.from(text.normalize("NFD"));
  if (phones.length === 3) {
    var finalIndex = phones[2].charCodeAt(0) - 0x11a7;
    phones[2] = finalPhones[finalIndex];
  }
  if (
    !/^[가-힣]$/.test(text) ||
    phones.length < 2 ||
    phones.some(function (phone) {
      return symbols[phone] === undefined;
    })
  )
    throw Error("Unsupported Korean syllable");
  var ids = ["_"].concat(phones, ["_"]);
  var n = ids.length * 2 + 1;
  var x = new BigInt64Array(n),
    tone = new BigInt64Array(n);
  var language = new BigInt64Array(n);
  var mask = new Uint8Array(n),
    frames = new Float32Array(n);
  ids.forEach(function (phone, index) {
    var at = index * 2 + 1;
    x[at] = BigInt(phone === "_" ? 0 : symbols[phone]);
    tone[at] = 11n;
    language[at] = 4n;
  });
  // NFD positions 1 and 2 are the vowel and optional final consonant.
  mask[5] = 1;
  frames[5] = 10;
  if (phones.length === 3) {
    mask[7] = 1;
    frames[7] = 5;
  }
  function tensor(type, data, shape) {
    return new ort.Tensor(type, data, shape);
  }
  function scalar(value) {
    return tensor("float32", new Float32Array([value]), []);
  }
  return {
    x: tensor("int64", x, [1, n]),
    x_lengths: tensor("int64", new BigInt64Array([BigInt(n)]), [1]),
    sid: tensor("int64", new BigInt64Array([0n]), [1]),
    tone: tensor("int64", tone, [1, n]),
    language: tensor("int64", language, [1, n]),
    bert: tensor("float32", new Float32Array(1024 * n), [1, 1024, n]),
    ja_bert: tensor("float32", new Float32Array(768 * n), [1, 768, n]),
    noise_scale: scalar(0.45),
    length_scale: scalar(1),
    noise_scale_w: scalar(0.8),
    sdp_ratio: scalar(0),
    hundli_duration_mask: tensor("bool", mask, [1, 1, n]),
    hundli_duration_frames: tensor("float32", frames, [1, 1, n]),
  };
}

async function initialize() {
  var configs = await Promise.all([
    fetch("../config/melo-duration-patch.json").then(function (r) {
      return r.json();
    }),
    fetch("../config/melo-korean-symbols.json").then(function (r) {
      return r.json();
    }),
  ]);
  if (typeof initializePrototype === "function") {
    try {
      return { prototype: await initializePrototype(), symbols: configs[1] };
    } catch (error) {
      // The original combined FP16 model remains available if local models fail.
    }
  }
  var model = await loadModel(configs[0]);
  var session = await ort.InferenceSession.create(model, {
    executionProviders: ["wasm"],
  });
  return { session: session, symbols: configs[1] };
}

function loadSession() {
  if (!sessionPromise) {
    var started = performance.now();
    sessionPromise = initialize().then(function (model) {
      sessionLoadMs = performance.now() - started;
      return model;
    });
  }
  return sessionPromise;
}

async function audioCache(text) {
  if (typeof caches === "undefined") return null;
  try {
    var cache = await caches.open("hundli-melo-paced-split-v6");
    var key = new URL("../config/melo-duration-patch.json", self.location.href);
    key.searchParams.set("syllable", text);
    return { cache: cache, key: key.href };
  } catch (error) {
    return null;
  }
}

function normalizeSpeech(data) {
  var audio = Float32Array.from(data);
  var peak = 0;
  for (var i = 0; i < audio.length; i++)
    peak = Math.max(peak, Math.abs(audio[i]));
  if (!Number.isFinite(peak) || peak < 0.005)
    throw Error("Invalid speech signal");
  for (var j = 0; j < audio.length; j++) audio[j] *= 0.79 / peak;
  return audio;
}

// Locate the first energetic 10 ms frame, retaining half a frame of lead-in.
function speechOnset(audio, rate) {
  var block = Math.round(rate * 0.01),
    levels = [],
    peak = 0;
  for (var start = 0; start < audio.length; start += block) {
    var energy = 0;
    for (var i = start; i < Math.min(start + block, audio.length); i++)
      energy += audio[i] * audio[i];
    var level = Math.sqrt(energy / block);
    levels.push(level);
    peak = Math.max(peak, level);
  }
  if (!Number.isFinite(peak) || peak < 0.005)
    throw Error("Invalid onset signal");
  var frame = levels.findIndex(function (level) {
    return level > peak * 0.12;
  });
  return Math.max(0, frame * block - Math.floor(block / 2));
}

// The model sometimes drops the ㄴ in 니. Use the nasal onset of its 나
// synthesis and crossfade into its 이 vowel, matching the closest waveform
// phase to avoid a click at the join.
function blendNasalOnset(nasal, vowel, rate) {
  var a = speechOnset(nasal, rate),
    b = speechOnset(vowel, rate),
    prefix = nasal.slice(a, a + Math.round(rate * 0.065)),
    fade = Math.round(rate * 0.015),
    search = Math.round(rate * 0.008);
  if (prefix.length < fade || b + search + fade > vowel.length)
    throw Error("Speech signal too short for onset");
  for (var i = 0; i < prefix.length; i++) prefix[i] *= 0.75;
  var ramp = Math.round(rate * 0.008);
  for (var j = 0; j < Math.min(ramp, prefix.length); j++) prefix[j] *= j / ramp;
  var best = -Infinity,
    offset = 0;
  for (var shift = 0; shift <= search; shift++) {
    var dot = 0,
      energy = 0;
    for (var k = 0; k < fade; k++) {
      var sample = vowel[b + shift + k];
      dot += prefix[prefix.length - fade + k] * sample;
      energy += sample * sample;
    }
    var score = energy > 0 ? dot / Math.sqrt(energy) : -Infinity;
    if (score > best) {
      best = score;
      offset = shift;
    }
  }
  var tail = vowel.subarray(b + offset + fade),
    result = new Float32Array(prefix.length + tail.length);
  result.set(prefix);
  for (var m = 0; m < fade; m++) {
    var mix = (m + 1) / fade;
    var index = prefix.length - fade + m;
    result[index] = prefix[index] * (1 - mix) + vowel[b + offset + m] * mix;
  }
  result.set(tail, prefix.length);
  return result;
}

async function synthesizeMelo(text, model) {
  if (model.prototype)
    return await synthesizePrototype(
      text,
      model.symbols,
      model.prototype,
      finalPhones,
    );
  var result = await model.session.run(makeInputs(text, model.symbols));
  return normalizeSpeech(result.audio.data);
}

// A Korean final ㅅ is an unreleased stop. The model sometimes releases it
// as a second voiced burst after a quiet gap. Keep the first syllable and
// its natural closure, and discard only a clearly separated second burst.
function removeReleasedSiot(audio, text, rate) {
  if (text.normalize("NFD")[2] !== "ᆺ") return audio;
  var block = Math.round(rate * 0.005),
    peak = 0;
  for (var i = 0; i < audio.length; i++)
    peak = Math.max(peak, Math.abs(audio[i]));
  if (!block || !Number.isFinite(peak) || peak < 0.005) return audio;
  var threshold = peak * 0.035,
    first = -1,
    quiet = -1,
    gap = -1;
  for (var start = 0; start < audio.length; start += block) {
    var level = 0;
    for (var j = start; j < Math.min(start + block, audio.length); j++)
      level = Math.max(level, Math.abs(audio[j]));
    if (level >= threshold) {
      if (first < 0) first = start;
      if (gap >= 0 && start - gap >= rate * 0.05) {
        var end = Math.min(audio.length, gap + Math.round(rate * 0.008));
        var trimmed = audio.slice(0, end);
        var fade = Math.min(Math.round(rate * 0.008), end);
        for (var k = 0; k < fade; k++)
          trimmed[end - fade + k] *= 1 - (k + 1) / fade;
        return trimmed;
      }
      quiet = -1;
    } else if (first >= 0 && start - first >= rate * 0.08) {
      if (quiet < 0) quiet = start;
      if (start - quiet >= rate * 0.05) gap = quiet;
    }
  }
  return audio;
}

self.onmessage = async function (event) {
  try {
    var started = performance.now();
    if (event.data.preload) {
      await loadSession();
      self.postMessage({ type: "preloaded", loadMs: sessionLoadMs });
      return;
    }
    var store = await audioCache(event.data.text),
      saved;
    if (store) {
      try {
        saved = await store.cache.match(store.key);
      } catch (error) {
        store = null;
      }
    }
    if (saved) {
      var cachedAudio = new Float32Array(await saved.arrayBuffer());
      self.postMessage(
        {
          id: event.data.id,
          audio: cachedAudio,
          sampleRate: 44100,
          metrics: { cached: true, elapsedMs: performance.now() - started },
        },
        [cachedAudio.buffer],
      );
      return;
    }
    var loading = performance.now();
    var wasLoaded = !!sessionPromise;
    var model = await loadSession();
    var loadMs = performance.now() - loading;
    var inference = performance.now();
    var audio =
      event.data.text === "니"
        ? blendNasalOnset(
            await synthesizeMelo("나", model),
            await synthesizeMelo("이", model),
            44100,
          )
        : await synthesizeMelo(event.data.text, model);
    audio = removeReleasedSiot(audio, event.data.text, 44100);
    var stored = false;
    if (store) {
      try {
        await store.cache.put(store.key, new Response(audio.slice().buffer));
        stored = true;
      } catch (error) {
        // Storage is optional.
      }
    }
    self.postMessage(
      {
        id: event.data.id,
        audio: audio,
        sampleRate: 44100,
        metrics: {
          cached: false,
          engine: model.prototype ? "prototype-fp16" : "combined-fp16",
          cacheAvailable: !!store,
          stored: stored,
          sessionReused: wasLoaded,
          loadMs: loadMs,
          modelLoadMs: sessionLoadMs,
          inferenceMs: performance.now() - inference,
          elapsedMs: performance.now() - started,
        },
      },
      [audio.buffer],
    );
  } catch (error) {
    sessionPromise = null;
    sessionLoadMs = null;
    self.postMessage({ id: event.data.id, error: String(error) });
  }
};
