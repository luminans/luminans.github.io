/*jslint browser: true*/
/*global renderSound, renderSpeech, insertPaths4Syllable, speak*/

var SPEECH_ANIMATION_INTERVAL = 750;
var soundPlaybackTimers = [],
    soundPlaybackPlayers = [],
    fullSyllablePlaybackTimer = null;

function stopSoundPlayback() {
    "use strict";

    soundPlaybackTimers.forEach(function (timer) { clearTimeout(timer); });
    soundPlaybackTimers = [];
    if (fullSyllablePlaybackTimer !== null) {
        clearTimeout(fullSyllablePlaybackTimer);
        fullSyllablePlaybackTimer = null;
    }
    soundPlaybackPlayers.forEach(function (player) {
        player.pause();
        player.currentTime = 0;
    });
    soundPlaybackPlayers = [];
}

function playSoundAt(soundCode, delay) {
    "use strict";

    var soundName = soundCode.toString(16).padStart(2, '0');
    soundPlaybackTimers.push(setTimeout(function () {
        var player = new Audio('sounds/sound' + soundName + '.ogg');
        soundPlaybackPlayers.push(player);
        player.play();
    }, delay));
}

function code2img(letter) {
    "use strict";

    letter = letter & 0xbf;
    if (letter === 139) { return '8b'; }
    var image = 128 + ((letter - 128) % 5);
    return image.toString(16).padStart(2, '0');
}

// make a sequence of sound sources
function speakSound4Syllable(opening, lasting, closing, interval) {
    "use strict";

    var time = 0, result = [],
        timeline = speechStageTimeline(opening, lasting, closing, interval);
    if (opening === 128) { opening = 3; }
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
        result.push([timeline.closing.start, closing]);
    }
    return result;
}

// reduce to homorganic articulation
function identicalClosing(sound) {
    "use strict";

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
    var syllable = speakSound4Syllable(opening, lasting, closing, SPEECH_ANIMATION_INTERVAL);

    syllable.forEach(function (speech) {
        playSoundAt(speech[1], speech[0]);
    });
}

function playFullSyllable(opening, lasting, closing, text) {
    "use strict";

    var timeline = speechStageTimeline(opening, lasting, closing, SPEECH_ANIMATION_INTERVAL),
        soundName = [opening, lasting, closing].map(function (sound) {
            return sound.toString(16).padStart(2, '0');
        }).join(''),
        composeSpeech = function () {
            if (text && typeof speak === 'function') speak(text);
        };
    fullSyllablePlaybackTimer = setTimeout(function () {
        fullSyllablePlaybackTimer = null;
        if (lasting === 0x02) {
            var player = new Audio('sounds/sound' + soundName + '.ogg');
            soundPlaybackPlayers.push(player);
            var playback = player.play();
            if (playback && typeof playback.catch === 'function') playback.catch(composeSpeech);
        } else {
            composeSpeech();
        }
    }, timeline.end + 150);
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

    var time = 0, half_interval = interval / 2, result = [],
        timeline = speechStageTimeline(opening, lasting, closing, interval);
    if (opening !== 0) {
        result.push([timeline.opening.start, homorganicSound(opening)]);
        result.push([timeline.opening.start + timeline.opening.duration, 0]);
    }
    if (lasting !== 0) {
        time = timeline.lasting.start;
        if (lasting & 0x10) {           // pre-iotized vowels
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
        result.push([timeline.closing.start, homorganicSound(closing)]);
    }
    result.push([timeline.end, 0]);
    return result;
}

function speechStageTimeline(opening, lasting, closing, interval) {
    "use strict";

    var time = 0, half_interval = interval / 2, timeline = {};
    if (opening !== 0) {
        timeline.opening = { start: time, duration: half_interval };
        time += interval;
    }
    if (lasting !== 0) {
        timeline.lasting = { start: time, duration: interval +
            ((lasting & 0x10) ? half_interval : 0) + ((lasting & 0x20) ? half_interval : 0) };
        time += timeline.lasting.duration;
    }
    if (closing !== 0) {
        timeline.closing = { start: time + half_interval, duration: half_interval };
        time += interval;
    }
    timeline.end = time;
    return timeline;
}

var speechAnimationStates = new WeakMap();

function renderSpeech(canvas, opening, lasting, closing) {
    "use strict";

    var state = speechAnimationStates.get(canvas),
        syllable = articulateSpeech4Syllable(opening, lasting, closing, SPEECH_ANIMATION_INTERVAL);

    if (!state) {
        state = { restingImage: canvas.src, timers: [] };
        speechAnimationStates.set(canvas, state);
    }
    state.timers.forEach(function (timer) { clearTimeout(timer); });
    state.timers = [];

    syllable.forEach(function (speech) {
        var hex_name = speech[1].toString(16).padStart(2, '0'),
            img_name = 'images/speech' + hex_name + '.svg';
        state.timers.push(setTimeout(function () {
            if (typeof window.setVowelProfileFrame !== 'function' ||
                !window.setVowelProfileFrame(canvas, hex_name)) {
                canvas.src = img_name;
            }
        }, speech[0]));
    });
    state.timers.push(setTimeout(function () {
        if (typeof window.setVowelProfileFrame !== 'function' ||
            !window.setVowelProfileFrame(canvas, null)) {
            canvas.src = state.restingImage;
        }
        state.timers = [];
        isIdleArticulation = true;
    }, syllable.slice(-1)[0][0] + 1));
}

function speakSyllable(canvas, opening, lasting, closing) {
    renderSound(opening, lasting, closing);
    renderSpeech(canvas, opening, lasting, closing);
}

function renderSyllable(canvas, opening, lasting, closing) {
    "use strict";

    var img_canvas = 'img_' + canvas,
        svg_canvas = 'svg_' + canvas;

    renderSound(opening, lasting, closing);
    renderSpeech(img_canvas, opening, lasting, closing);
    insertPaths4Syllable(svg_canvas, opening, lasting, closing);
}
