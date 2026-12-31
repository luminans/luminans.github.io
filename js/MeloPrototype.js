/* FP16-weight versions of the listening prototype's encoder and decoder.
   Computation stays in float32 for portable WebAssembly execution. */
var prototypeModels = [
  [
    "encoder-fp16.onnx",
    "db924943246c5aaca71d90c9da0db02f21a3e93cb840964e66beaf4473cb6fd5",
  ],
  [
    "decoder-fp16.onnx",
    "59bfda57e4f4562ae1d73fa032e0758932fbb74e32333641b1b945b19afbfa78",
  ],
];

async function loadPrototypeModel(spec) {
  var url = "../models/melo/" + spec[0];
  var cache = null,
    response;
  try {
    if (typeof caches !== "undefined")
      cache = await caches.open("hundli-melo-split-v1");
    if (cache) response = await cache.match(url);
  } catch (error) {
    cache = null;
  }
  var cached = !!response;
  if (!response) response = await fetch(url);
  if (!response.ok) throw Error("Prototype model download failed");
  var bytes = await response.arrayBuffer();
  var digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  var hash = Array.from(digest, function (b) {
    return b.toString(16).padStart(2, "0");
  }).join("");
  if (hash !== spec[1]) {
    if (cache) await cache.delete(url);
    throw Error("Prototype model checksum mismatch");
  }
  if (cache && !cached) {
    try {
      await cache.put(url, new Response(bytes));
    } catch (error) {
      /* Optional storage. */
    }
  }
  return bytes;
}

async function initializePrototype() {
  var bytes = await Promise.all(prototypeModels.map(loadPrototypeModel));
  var sessions = await Promise.all(
    bytes.map(function (model) {
      return ort.InferenceSession.create(model, {
        executionProviders: ["wasm"],
      });
    }),
  );
  return { encoder: sessions[0], decoder: sessions[1] };
}

async function synthesizePrototype(text, symbols, sessions, finals) {
  var phones = Array.from(text.normalize("NFD"));
  if (!/^[가-힣]$/.test(text) || phones.length < 2 || phones.length > 3)
    throw Error("Unsupported Korean syllable");
  if (phones.length === 3 && symbols[phones[2]] === undefined)
    phones[2] = finals[phones[2].charCodeAt(0) - 0x11a7];
  var ids = new BigInt64Array(11),
    length = 1;
  ["_"].concat(phones, ["_"]).forEach(function (phone) {
    if (phone !== "_" && symbols[phone] === undefined)
      throw Error("Unsupported Korean sound");
    ids[length] = BigInt(phone === "_" ? 0 : symbols[phone]);
    length += 2;
  });
  function tensor(type, data, dims) {
    return new ort.Tensor(type, data, dims);
  }
  var encoded = await sessions.encoder.run({
    ids: tensor("int64", ids, [1, 11]),
    length: tensor("int64", new BigInt64Array([BigInt(length)]), [1]),
  });
  var frames = Array.from(encoded.duration.data, Math.ceil);
  frames[5] = 10;
  if (phones.length === 3) frames[7] = 5;
  var total = frames.reduce(function (a, b) {
    return a + b;
  }, 0);
  if (!Number.isFinite(total) || total < 1 || total > 128)
    throw Error("Invalid syllable duration");
  var z = new Float32Array(192 * 128),
    seed = 245;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return (seed + 0.5) / 4294967296;
  }
  for (var i = 0, t = 0; i < length; i++) {
    for (var j = 0; j < frames[i]; j++, t++) {
      for (var k = 0; k < 192; k++) {
        var noise =
          Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());
        z[k * 128 + t] =
          encoded.mu.data[k * 11 + i] +
          0.45 * noise * encoded.sigma.data[k * 11 + i];
      }
    }
  }
  var mask = new Float32Array(128).fill(1, 0, total);
  var decoded = await sessions.decoder.run({
    z: tensor("float32", z, [1, 192, 128]),
    mask: tensor("float32", mask, [1, 1, 128]),
  });
  return normalizeSpeech(decoded.audio.data.slice(0, total * 512));
}
