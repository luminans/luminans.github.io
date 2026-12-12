/*jslint devel: true */
/*global document, initialize, setTimeout, animate */

// Exact path data from images/letters.svg for the primitive letters. The
// embedded SVG document is unavailable to scripts when this page is opened
// directly from file://, so keep these original paths available locally too.
var primitiveLetterPaths = {
    1: 'M 85,0 v 50',
    2: 'M 50,49 A1,1 0 1,0 50,51 A1,1 0 1,0 50,49',
    3: 'M 20,50 h 60',
    128: 'M 50,5 A20,15 0 1,0 50,35 A20,15 0 1,0 50,5',
    129: 'M 30,5 v 30 M 30,5 h 40 v 30 M 30,35 h 40',
    130: 'M 50,5 30,35 M 50,5 70,35'
};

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

    var svgobj = document.getElementById('svgGraphoneme'),
        svgdoc, simple_lasting, flat_lasting,
        syllable = [[opening, [0, 0]]], subpaths = [];
    if (lasting & 0x20) {
        simple_lasting = lasting & 0x1f;
        flat_lasting = simple_lasting & 0xf7; // lasting sound with flat tongue
        syllable.push([flat_lasting + 2, [0, 0]]);
        syllable.push([simple_lasting, [0, 0]]);
    } else {
        syllable.push([lasting, [0, 0]]);
    }
    syllable.push([closing, [0, 60]]);

    // get access to the SVG document object
    try {
        svgdoc = svgobj && svgobj.contentDocument;
    } catch (e1) {
        try {
            svgdoc = svgobj && svgobj.getSVGDocument();
        } catch (e2) {
            svgdoc = null;
        }
    }

    syllable.forEach(function (letter) {
        var code = parseInt(letter[0], 10),
            //            str = 'hangul' + code.toString(16).padStart(2, '0'),
            str = 'layer' + code,
            layer = svgdoc && svgdoc.getElementById(str),
            path = layer && layer.children[0],
            str_path = path ? path.getAttribute('d') : primitiveLetterPaths[code],
            letter_subpaths = str_path ? makeSVGPaths(str_path, letter[1]) : [];
        letter_subpaths.forEach(function (letter_subpath) {
            subpaths.push(letter_subpath);
        });
    });

    return subpaths;
}

function insertPaths4Syllable(svg, opening, lasting, closing) {
    'use strict';

    var subpaths = makePaths4Syllable(opening, lasting, closing & 0xbf);

    while (svg.lastChild) {
        svg.removeChild(svg.lastChild);
    }

    subpaths.forEach(function (subpath) {
        svg.appendChild(subpath);
    });

    initialize(svg);
    
    //    window.writing.initialize();
    setTimeout(function() {
            animate(svg);
    }, 1); // Delay 1ms. Otherwise, the last subpath is not animated.
}
