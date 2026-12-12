/*jslint devel: true */
/*global document, initialize, setTimeout, animate, originalLetterPaths, speechStageTimeline, SPEECH_ANIMATION_INTERVAL */

// Original paths from images/letters.svg also work when this page is opened via file://.
var primitiveLetterPaths = originalLetterPaths || {};

function splitPath(path) {
    'use strict';

    var separator = /[mM][^mM]+/g,
        match,
        subpaths = [];

    while ((match = separator.exec(path)) !== null) {
        subpaths.push(match[0].trim());
    }

    return subpaths;
}

function makeSVGPath(str, translation) {
    'use strict';

    var ns = 'http://www.w3.org/2000/svg',
        path = document.createElementNS(ns, "path");

    path.setAttribute("d", str);
    if (typeof translation !== "undefined") {
        path.setAttribute("transform", "translate(" + translation[0] + "," + translation[1] + ")");
    }

    return path;
}

// make simple SVG paths from str
function makeSVGPaths(str, translation) {
    'use strict';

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

function makePaths4Syllable(opening, lasting, closing) {
    'use strict';

    var simple_lasting, flat_lasting,
        syllable = [[opening, [0, 0], 'opening']], subpaths = [];
    if (lasting & 0x20) {
        simple_lasting = lasting & 0x1f;
        flat_lasting = simple_lasting & 0xf7; // lasting sound with flat tongue
        syllable.push([flat_lasting + 2, [0, 0], 'lasting']);
        syllable.push([simple_lasting, [0, 0], 'lasting']);
    } else {
        syllable.push([lasting, [0, 0], 'lasting']);
    }
    syllable.push([closing, [0, 60], 'closing']);

    syllable.forEach(function (letter) {
        var code = parseInt(letter[0], 10),
            str_path = code ? primitiveLetterPaths[code] : null,
            letter_subpaths = str_path ? makeSVGPaths(str_path, letter[1]) : [];
        letter_subpaths.forEach(function (letter_subpath) {
            letter_subpath.setAttribute('data-speech-stage', letter[2]);
            subpaths.push(letter_subpath);
        });
    });

    return subpaths;
}

function insertPaths4Syllable(svg, opening, lasting, closing) {
    'use strict';

    var subpaths = makePaths4Syllable(opening, lasting, closing & 0xbf),
        timeline = typeof speechStageTimeline === 'function' ? speechStageTimeline(opening, lasting, closing, SPEECH_ANIMATION_INTERVAL) : null;

    while (svg.lastChild) {
        svg.removeChild(svg.lastChild);
    }

    subpaths.forEach(function (subpath) {
        svg.appendChild(subpath);
    });

    initialize(svg);
    if (timeline) {
        ['opening', 'lasting', 'closing'].forEach(function (stage) {
            var schedule = timeline[stage],
                paths = Array.prototype.slice.call(svg.querySelectorAll('[data-speech-stage="' + stage + '"]')),
                lengths = paths.map(function (path) { return path.getTotalLength(); }),
                totalLength = lengths.reduce(function (total, length) { return total + length; }, 0),
                progress = 0;
            if (!schedule || !totalLength) return;
            paths.forEach(function (path, index) {
                var duration = schedule.duration * lengths[index] / totalLength;
                path.setAttribute('data-delay', schedule.start + schedule.duration * progress / totalLength);
                path.setAttribute('data-duration', duration);
                progress += lengths[index];
            });
        });
    }
    
    //    window.writing.initialize();
    setTimeout(function() {
            animate(svg);
    }, 1); // Delay 1ms. Otherwise, the last subpath is not animated.
}
