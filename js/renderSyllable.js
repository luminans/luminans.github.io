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
    if (cancelActiveSound) cancelActiveSound();
    soundPlaybackGeneration++;
}

var soundPlaybackGeneration = 0,
    cancelActiveSound = null,
    stagePlayback = Promise.resolve();

// Advance only after the source ends, even when loading or playback is slow.
function playSoundQueue(stages) {
    "use strict";
    var generation = soundPlaybackGeneration, started = Date.now();
    return new Promise(function (resolve) {
        function next(index) {
            if (generation !== soundPlaybackGeneration || index >= stages.length) {
                resolve();
                return;
            }
            var stage = stages[index];
            soundPlaybackTimers.push(setTimeout(function () {
                if (generation !== soundPlaybackGeneration) { resolve(); return; }
                var source = typeof stage[1] === 'string' ? stage[1] : stage[1].toString(16).padStart(2, '0'),
                    player = new Audio('sounds/sound' + source + '.ogg'),
                    finished = false;
                soundPlaybackPlayers.push(player);
                function finish(cancelled) {
                    if (finished) return;
                    finished = true;
                    player.removeEventListener('ended', ended);
                    player.removeEventListener('error', failed);
                    cancelActiveSound = null;
                    if (cancelled) resolve();
                    else next(index + 1);
                }
                function ended() { finish(false); }
                function failed() { finish(false); }
                cancelActiveSound = function () { finish(true); };
                player.addEventListener('ended', ended);
                player.addEventListener('error', failed);
                var playback = player.play();
                if (playback && playback.catch) playback.catch(failed);
            }, Math.max(0, stage[0] - (Date.now() - started))));
        }
        next(0);
    });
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

    stagePlayback = playSoundQueue(syllable);
    return stagePlayback;
}

// Play each consonant-name syllable using the existing sound sources.
function playSyllableSequence(text) {
    "use strict";
    stopSoundPlayback();
    var stages = [];
    Array.from(text).forEach(function (character) {
        var syllable = char2syllable(character.charCodeAt(0));
        if (!syllable) return;
        speakSound4Syllable(syllable[0], syllable[1], identicalClosing(syllable[2]), SPEECH_ANIMATION_INTERVAL)
            .forEach(function (speech) { stages.push([0, speech[1]]); });
    });
    stagePlayback = playSoundQueue(stages);
}

// Compose archaic syllables whose private-use glyphs cannot be spoken by TTS.
function playComposedSyllable(opening, lasting, closing) {
    "use strict";
    var stages = [];
    if (opening && opening !== 0x80) stages.push([0, opening]);
    if (lasting) stages.push([0, lasting]);
    if (closing) stages.push([0, identicalClosing(closing)]);
    stagePlayback = playSoundQueue(stages);
}

function playFullSyllable(opening, lasting, closing, text) {
    "use strict";

    var timeline = speechStageTimeline(opening, lasting, closing, SPEECH_ANIMATION_INTERVAL),
        soundName = [opening, lasting, closing].map(function (sound) {
            return sound.toString(16).padStart(2, '0');
        }).join(''),
        composeSpeech = function () {
            if (text && /[\uE000-\uF8FF]/.test(text)) {
                playComposedSyllable(opening, lasting, closing);
                return;
            }
            if (text && typeof speak === 'function') speak(text);
        };
    var generation = soundPlaybackGeneration, stagesFinished = stagePlayback;
    fullSyllablePlaybackTimer = setTimeout(function () {
        fullSyllablePlaybackTimer = null;
        stagesFinished.then(function () {
            if (generation !== soundPlaybackGeneration) return;
            // These archaic closed syllables also have complete recordings.
            var hasRecording = lasting === 0x02 ||
                (opening === 0x80 && closing === 0xc4 && (lasting === 0x01 || lasting === 0x03));
            if (hasRecording) {
                var player = new Audio('sounds/sound' + soundName + '.ogg');
                soundPlaybackPlayers.push(player);
                var playback = player.play();
                if (playback && typeof playback.catch === 'function') playback.catch(composeSpeech);
            } else {
                composeSpeech();
            }
        });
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
