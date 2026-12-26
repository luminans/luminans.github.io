/*jslint devel: true */
/*global document, initialize, setTimeout, animate, originalLetterPaths, speechStageTimeline, SPEECH_ANIMATION_INTERVAL */

// Original paths from images/letters.svg also work when this page is opened via file://.
var primitiveLetterPaths = originalLetterPaths || {};

function splitPath(path) {
  "use strict";

  var separator = /[mM][^mM]+/g,
    match,
    subpaths = [];

  while ((match = separator.exec(path)) !== null) {
    subpaths.push(match[0].trim());
  }

  return subpaths;
}

function makeSVGPath(str, translation) {
  "use strict";

  var ns = "http://www.w3.org/2000/svg",
    path = document.createElementNS(ns, "path");

  path.setAttribute("d", str);
  if (typeof translation !== "undefined") {
    path.setAttribute(
      "transform",
      "translate(" + translation[0] + "," + translation[1] + ")",
    );
  }

  return path;
}

// make simple SVG paths from str
function makeSVGPaths(str, translation) {
  "use strict";

  var strsubpaths = splitPath(str),
    subpaths = [];

  if (typeof translation === "undefined") {
    translation = [0, 0];
  }

  strsubpaths.forEach(function (subpath) {
    subpaths.push(makeSVGPath(subpath, translation));
  });

  return subpaths;
}

function makeClosingLetterPaths(closing, translation) {
  if (!closing) return [];
  var parts =
      typeof compoundClosingParts === "function" &&
      compoundClosingParts(closing),
    origin = translation || [0, HangulConstants.lettering.closingY],
    paths = [];
  if (parts) {
    parts.forEach(function (part, index) {
      var d = primitiveLetterPaths[closingLetterCode(part)];
      if (!d) return;
      makeSVGPaths(d).forEach(function (path) {
        path.setAttribute(
          "transform",
          "translate(" +
            (origin[0] + index * HangulConstants.lettering.compoundWidth) +
            "," +
            origin[1] +
            ") scale(" +
            HangulConstants.lettering.compoundScale +
            ",1)",
        );
        paths.push(path);
      });
    });
  } else {
    var d = primitiveLetterPaths[closingLetterCode(closing)];
    if (d) paths = makeSVGPaths(d, origin);
  }
  return paths;
}

function makePaths4Syllable(opening, lasting, closing) {
  "use strict";

  var simple_lasting,
    flat_lasting,
    syllable = [[opening, [0, 0], "opening"]],
    subpaths = [];
  if (lasting & 0x20) {
    simple_lasting = lasting & 0x1f;
    flat_lasting = simple_lasting & 0xf7; // lasting sound with flat tongue
    syllable.push([flat_lasting + 2, [0, 0], "lasting"]);
    syllable.push([simple_lasting, [0, 0], "lasting"]);
  } else {
    syllable.push([lasting, [0, 0], "lasting"]);
  }
  syllable.forEach(function (letter) {
    var code = parseInt(letter[0], 10),
      str_path = code ? primitiveLetterPaths[code] : null,
      letter_subpaths = str_path ? makeSVGPaths(str_path, letter[1]) : [];
    letter_subpaths.forEach(function (letter_subpath) {
      letter_subpath.setAttribute("data-speech-stage", letter[2]);
      subpaths.push(letter_subpath);
    });
  });
  makeClosingLetterPaths(closing, [
    0,
    HangulConstants.lettering.closingY,
  ]).forEach(function (path) {
    path.setAttribute("data-speech-stage", "closing");
    subpaths.push(path);
  });

  return subpaths;
}

// Fit each consonant stage as a group inside the corresponding Hundli lobe.
// Keep the original path geometry and compound-letter spacing intact.
function fitLetterStages(paths) {
  ["opening", "closing"].forEach(function (stage) {
    var entries = paths
      .filter(function (path) {
        return path.getAttribute("data-speech-stage") === stage;
      })
      .map(function (path) {
        var box = path.getBBox(),
          original = path.getAttribute("transform") || "",
          matrix = path.transform.baseVal.consolidate(),
          m = matrix && matrix.matrix,
          x = m ? m.a * box.x + m.e : box.x,
          y = m ? m.d * box.y + m.f : box.y,
          width = m ? m.a * box.width : box.width,
          height = m ? m.d * box.height : box.height;
        return {
          path: path,
          original: original,
          x: x,
          y: y,
          width: width,
          height: height,
        };
      });
    if (!entries.length) return;
    var left = Math.min.apply(
        null,
        entries.map(function (e) {
          return e.x;
        }),
      ),
      top = Math.min.apply(
        null,
        entries.map(function (e) {
          return e.y;
        }),
      ),
      right = Math.max.apply(
        null,
        entries.map(function (e) {
          return e.x + e.width;
        }),
      ),
      bottom = Math.max.apply(
        null,
        entries.map(function (e) {
          return e.y + e.height;
        }),
      ),
      // Include room for the visible stroke around the path.
      scale = Math.min(1, 40 / (right - left + 6), 18 / (bottom - top + 6)),
      centerY = stage === "opening" ? 17 : 83,
      transform =
        "translate(50," +
        centerY +
        ") scale(" +
        scale +
        ") translate(" +
        -(left + right) / 2 +
        "," +
        -(top + bottom) / 2 +
        ") ";
    entries.forEach(function (entry) {
      entry.path.setAttribute("transform", transform + entry.original);
    });
  });
}

function insertPaths4Syllable(svg, opening, lasting, closing, playback) {
  "use strict";

  var subpaths = makePaths4Syllable(opening, lasting, closing),
    strokes = [],
    timeline =
      typeof speechStageTimeline === "function"
        ? speechStageTimeline(
            opening,
            lasting,
            closing,
            SPEECH_ANIMATION_INTERVAL,
          )
        : null;

  while (svg.lastChild) {
    svg.removeChild(svg.lastChild);
  }

  subpaths.forEach(function (subpath) {
    svg.appendChild(subpath);
  });

  fitLetterStages(subpaths);
  initialize(svg);
  if (timeline) {
    ["opening", "lasting", "closing"].forEach(function (stage) {
      var schedule = timeline[stage],
        paths = Array.prototype.slice.call(
          svg.querySelectorAll('[data-speech-stage="' + stage + '"]'),
        ),
        lengths = paths.map(function (path) {
          return path.getTotalLength();
        }),
        totalLength = lengths.reduce(function (total, length) {
          return total + length;
        }, 0),
        progress = 0;
      if (!schedule || !totalLength) return;
      paths.forEach(function (path, index) {
        var duration = (schedule.duration * lengths[index]) / totalLength;
        path.setAttribute(
          "data-delay",
          schedule.start + (schedule.duration * progress) / totalLength,
        );
        path.setAttribute("data-duration", duration);
        strokes.push({
          path: path,
          length: lengths[index],
          start: schedule.start + (schedule.duration * progress) / totalLength,
          duration: duration,
        });
        progress += lengths[index];
      });
    });
  }
  var clock = playback && playback.articulationClock;
  if (clock && timeline) {
    clock.subscribe(function (event) {
      var segment = articulationSegment(event, clock, timeline);
      if (!segment || clock.generation !== soundPlaybackGeneration) return;
      strokes.forEach(function (stroke) {
        var start = Math.max(stroke.start, segment.start),
          end = Math.min(stroke.start + stroke.duration, segment.end);
        if (end <= start || !stroke.duration) return;
        setTimeout(
          function () {
            if (clock.generation !== soundPlaybackGeneration) return;
            var path = stroke.path;
            path.style.transition = "none";
            path.setAttribute(
              "stroke-dashoffset",
              stroke.length * (1 - (start - stroke.start) / stroke.duration),
            );
            path.getBoundingClientRect();
            path.style.transition =
              "stroke-dashoffset " +
              (end - start) * segment.scale +
              "ms linear";
            path.setAttribute(
              "stroke-dashoffset",
              stroke.length * (1 - (end - stroke.start) / stroke.duration),
            );
          },
          segment.delay + (start - segment.start) * segment.scale,
        );
      });
    });
  } else {
    setTimeout(function () {
      animate(svg);
    }, 1);
  }
}
