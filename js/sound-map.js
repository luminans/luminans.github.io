/*global char2syllable, makeSVGPaths, originalLetterPaths*/
(function () {
    'use strict';

    var maps = {
        'basic-vowels': {
            title: 'Hear the core vowels',
            intro: 'Tap a letter to hear it. Compare the shape and sound together; the English cues are only rough guides.',
            items: [
                ['ㅏ', 'open “ah”-like'], ['ㅓ', 'back “uh/aw”-like'], ['ㅗ', 'rounded “oh”-like'],
                ['ㅜ', 'rounded “oo”-like'], ['ㅡ', 'unrounded, flat vowel'], ['ㅣ', '“ee”-like']
            ]
        },
        'basic-consonants': {
            title: 'Hear the core consonants',
            intro: 'Tap each letter to hear its sound. Korean consonants can shift with their position in a syllable; start by noticing each letter’s distinct sound.',
            items: [
                ['ㄱ', 'back of the tongue'], ['ㄴ', 'tongue tip'], ['ㄷ', 'tongue tip'], ['ㄹ', 'tongue movement'],
                ['ㅁ', 'closed lips'], ['ㅂ', 'closed lips'], ['ㅅ', 'air at the teeth'], ['ㅇ', 'silent at syllable start']
            ]
        },
        'derived-vowels': {
            title: 'Hear how vowel sounds change',
            intro: 'Tap a pair and notice the shared base sound. The extra short glide is the key difference.',
            items: [
                ['ㅏ', 'base'], ['ㅑ', 'ㅏ with a “y” glide'], ['ㅓ', 'base'], ['ㅕ', 'ㅓ with a “y” glide'],
                ['ㅗ', 'base'], ['ㅛ', 'ㅗ with a “y” glide'], ['ㅜ', 'base'], ['ㅠ', 'ㅜ with a “y” glide']
            ]
        },
        'derived-consonants': {
            title: 'Compare plain and airy consonants',
            intro: 'Tap the related letters and listen for the stronger puff of air in the derived sound.',
            items: [
                ['ㄱ', 'plain'], ['ㅋ', 'more air'], ['ㄷ', 'plain'], ['ㅌ', 'more air'],
                ['ㅂ', 'plain'], ['ㅍ', 'more air'], ['ㅈ', 'plain'], ['ㅊ', 'more air'], ['ㅎ', 'breathy']
            ]
        },
        'composite-vowels': {
            title: 'Hear vowels combine',
            intro: 'Tap each combined vowel. Listen for the movement between its component vowel sounds.',
            items: [
                ['ㅘ', 'ㅗ + ㅏ'], ['ㅙ', 'ㅗ + ㅐ'], ['ㅝ', 'ㅜ + ㅓ'],
                ['ㅞ', 'ㅜ + ㅔ'], ['ㅚ', 'combined vowel'], ['ㅟ', 'combined vowel']
            ]
        },
        'composite-consonants': {
            title: 'Hear tense consonant pairs',
            intro: 'Tap a plain and tense consonant. Notice how the tense sound is tighter and more pressed.',
            items: [
                ['ㄱ', 'plain'], ['ㄲ', 'tense'], ['ㄷ', 'plain'], ['ㄸ', 'tense'],
                ['ㅂ', 'plain'], ['ㅃ', 'tense'], ['ㅅ', 'plain'], ['ㅆ', 'tense'], ['ㅈ', 'plain'], ['ㅉ', 'tense']
            ]
        },
        'primitive-letters': {
            title: 'Primitive Sounds and Letters',
            intro: 'Opening begins · lasting carries the vowel · closing ends the syllable.',
            compactIntro: true,
            profileOrientation: 'left',
            stageLists: {
                opening: [['ㅁ', 'lips'], ['ㅅ', 'teeth'], ['ㅇ', 'throat']],
                lasting: [['ㆍ', 'open vowel'], ['ㅡ', 'flat vowel'], ['ㅣ', 'front vowel']],
                closing: [['ᆷ', 'lips'], ['ᆺ', 'teeth'], ['ᆼ', 'no closing form', true]]
            }
        },
        'hangul-wing': {
            title: 'Listen across the letter chart',
            intro: 'Tap a letter to hear its sound, then use the chart below to see how it relates to the other letters.',
            items: [['ㅏ', 'vowel'], ['ㅓ', 'vowel'], ['ㅗ', 'vowel'], ['ㅜ', 'vowel'], ['ㄴ', 'consonant'], ['ㅁ', 'consonant'], ['ㅅ', 'consonant'], ['ㅇ', 'consonant']]
        }
    };

    var primitiveLetterPaths = {
        'ㅁ': 'M 30,5 v 30 M 30,5 h 40 v 30 M 30,35 h 40',
        'ㅅ': 'M 50,5 30,35 M 50,5 70,35',
        'ㅇ': 'M 50,5 A20,15 0 1,0 50,35 A20,15 0 1,0 50,5',
        'ㆍ': 'M 50,49 A1,1 0 1,0 50,51 A1,1 0 1,0 50,49',
        'ㅡ': 'M 20,50 h 60',
        'ㅣ': 'M 85,0 v 50',
        'ᆷ': 'M 30,5 v 30 M 30,5 h 40 v 30 M 30,35 h 40',
        'ᆺ': 'M 50,5 30,35 M 50,5 70,35',
        'ᆼ': 'M 50,5 A20,15 0 1,0 50,35 A20,15 0 1,0 50,5'
    };

    function setPrimitiveGlyph(container, glyph, stage) {
        var ns = 'http://www.w3.org/2000/svg',
            svg = document.createElementNS(ns, 'svg'),
            path = document.createElementNS(ns, 'path'),
            pattern = document.createElement('img');
        container.dataset.stage = stage;
        pattern.className = 'sound-letter-pattern';
        pattern.src = 'images/hundlipattern.svg';
        pattern.alt = '';
        pattern.setAttribute('aria-hidden', 'true');
        svg.setAttribute('viewBox', '0 0 100 100');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('focusable', 'false');
        svg.classList.add('sound-letter-svg');
        path.setAttribute('d', primitiveLetterPaths[glyph]);
        path.classList.add('sound-letter-ink');
        var outline = path.cloneNode(false);
        outline.classList.add('sound-letter-outline');
        svg.appendChild(path);
        svg.insertBefore(outline, path);
        container.appendChild(pattern);
        container.appendChild(svg);
    }

    function makeTableLetterSVG(glyph) {
        var ns = 'http://www.w3.org/2000/svg',
            syllable = typeof char2syllable === 'function' ? char2syllable(glyph.charCodeAt(0)) : null,
            paths = [], svg, minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity,
            hasSyllableLayout, closingTranslation;
        if (!syllable || syllable.length < 3 || typeof makeSVGPaths !== 'function') return null;
        hasSyllableLayout = Boolean(syllable[1] && (syllable[0] || syllable[2]));
        closingTranslation = hasSyllableLayout ? [0, 60] : [0, 0];
        function addLetterLayer(code, translation) {
            if (!code) return;
            var d = originalLetterPaths[code];
            if (d) paths = paths.concat(makeSVGPaths(d, translation));
        }
        addLetterLayer(syllable[0], [0, 0]);
        if (syllable[1] & 0x20) {
            var simpleVowel = syllable[1] & 0x1f,
                flatVowel = simpleVowel & 0xf7;
            addLetterLayer(flatVowel + 2, [0, 0]);
            addLetterLayer(simpleVowel, [0, 0]);
        } else {
            addLetterLayer(syllable[1], [0, 0]);
        }
        addLetterLayer(syllable[2] & 0xbf, closingTranslation);
        if (!paths || !paths.length) return null;

        svg = document.createElementNS(ns, 'svg');
        svg.classList.add('table-hangul-svg');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('focusable', 'false');
        svg.style.position = 'absolute';
        svg.style.left = '-10000px';
        svg.style.visibility = 'hidden';
        document.body.appendChild(svg);
        paths.forEach(function (path) { svg.appendChild(path); });
        try {
            paths.forEach(function (path) {
                var bounds = path.getBBox(),
                    translation = (path.getAttribute('transform') || '').match(/translate\(\s*([-+\d.]+)(?:[ ,]+([-+\d.]+))?\s*\)/),
                    offsetX = translation ? parseFloat(translation[1]) : 0,
                    offsetY = translation ? parseFloat(translation[2] || 0) : 0;
                minX = Math.min(minX, bounds.x + offsetX);
                minY = Math.min(minY, bounds.y + offsetY);
                maxX = Math.max(maxX, bounds.x + bounds.width + offsetX);
                maxY = Math.max(maxY, bounds.y + bounds.height + offsetY);
            });
        } catch (error) {
            minX = 0;
            minY = 0;
            maxX = 100;
            maxY = 100;
        }
        svg.remove();
        if (!isFinite(minX) || !isFinite(minY) || maxX <= minX || maxY <= minY) return null;
        svg.style.position = '';
        svg.style.left = '';
        svg.style.visibility = '';
        var size = Math.max(maxX - minX, maxY - minY) + 12,
            centerX = (minX + maxX) / 2,
            centerY = (minY + maxY) / 2;
        svg.setAttribute('viewBox', (centerX - size / 2) + ' ' + (centerY - size / 2) + ' ' + size + ' ' + size);
        paths.forEach(function (path) { svg.appendChild(path); });
        return svg;
    }

    function renderTableHangulAsSVG() {
        document.querySelectorAll('.article table .syltab').forEach(function (cell) {
            var text = (cell.textContent || '').trim(),
                chars, glyphs, hasSVG = false;
            if (!text || (cell.closest('th') && !cell.closest('.primitive-open-syllable-table')) || cell.dataset.svgLetterRendered === 'true') return;
            chars = Array.from(text);
            glyphs = document.createElement('span');
            glyphs.className = 'table-hangul-glyphs';
            chars.forEach(function (character) {
                var svg = makeTableLetterSVG(character);
                if (svg) {
                    glyphs.appendChild(svg);
                    hasSVG = true;
                } else {
                    glyphs.appendChild(document.createTextNode(character));
                }
            });
            if (!hasSVG) return;
            cell.dataset.originalText = text;
            cell.dataset.svgLetterRendered = 'true';
            cell.setAttribute('aria-label', text);
            while (cell.firstChild) cell.removeChild(cell.firstChild);
            cell.appendChild(glyphs);
            var accessibleText = document.createElement('span');
            accessibleText.className = 'sr-only';
            accessibleText.textContent = text;
            cell.appendChild(accessibleText);
        });
    }

    function addNoClosingCross(card) {
        var ns = 'http://www.w3.org/2000/svg',
            svg = document.createElementNS(ns, 'svg'),
            path = document.createElementNS(ns, 'path'),
            outline;
        svg.setAttribute('viewBox', '0 0 100 100');
        svg.setAttribute('preserveAspectRatio', 'none');
        svg.setAttribute('aria-hidden', 'true');
        svg.classList.add('sound-card-cross');
        path.setAttribute('d', 'M 8,8 L 92,92 M 92,8 L 8,92');
        path.classList.add('sound-card-cross-ink');
        outline = path.cloneNode(false);
        outline.classList.add('sound-card-cross-outline');
        svg.appendChild(outline);
        svg.appendChild(path);
        card.appendChild(svg);
    }

    function makePanel(config) {
        var section = document.createElement('section');
        section.className = 'sound-map';
        section.setAttribute('aria-labelledby', 'sound-map-title');
        section.innerHTML = '<h2 id="sound-map-title"></h2><p class="sound-map-intro"></p><div class="sound-map-stage-row"></div><div class="sound-map-letter-area"><p class="sound-map-status" role="status" aria-live="polite">Choose a letter or syllable to see each mechanical stage.</p></div>';
        section.querySelector('h2').textContent = config.title;
        if (config.intro) {
            section.querySelector('.sound-map-intro').textContent = config.intro + (config.compactIntro ? '' : ' The side view animates the mouth and tongue during pronunciation.');
        } else {
            section.querySelector('.sound-map-intro').remove();
        }

        var stageRow = section.querySelector('.sound-map-stage-row');
        var stages = [
            ['opening', 'Opening consonant'],
            ['lasting', 'Lasting vowel'],
            ['closing', 'Closing consonant']
        ];
        if (config.stageLists) stageRow.classList.add('sound-map-stage-list');
        stages.forEach(function (stage) {
            var stageContainer = document.createElement(config.stageLists ? 'section' : 'div');
            if (config.stageLists) {
                stageContainer.className = 'sound-map-stage';
                stageContainer.dataset.stage = stage[0];
            }
            var figure = document.createElement('figure');
            figure.className = 'sound-map-profile';
            figure.innerHTML = '<div class="sagittal-profile" role="img"><img class="sound-map-articulation" src="images/speech00.svg" alt=""></div><figcaption></figcaption>';
            figure.dataset.stage = stage[0];
            figure.querySelector('.sagittal-profile').setAttribute('aria-label', stage[1] + ' articulation, idle profile');
            figure.querySelector('figcaption').textContent = stage[1];
            if (config.profileOrientation === 'left') figure.querySelector('.sagittal-profile').classList.add('profile-left');
            stageContainer.appendChild(figure);
            if (config.stageLists) {
                var letterList = document.createElement('div');
                letterList.className = 'sound-map-stage-letters';
                config.stageLists[stage[0]].forEach(function (item) {
                    if (item[2]) {
                        var unavailable = document.createElement('span');
                        unavailable.className = 'sound-map-letter sound-map-letter-disabled sound-map-letter-no-closing';
                        unavailable.setAttribute('aria-label', 'The throat sound has no closing form');
                        unavailable.innerHTML = '<span class="sound-glyph"></span>';
                        setPrimitiveGlyph(unavailable.querySelector('.sound-glyph'), item[0], stage[0]);
                        addNoClosingCross(unavailable);
                        letterList.appendChild(unavailable);
                        return;
                    }
                    var button = document.createElement('button');
                    button.className = 'sound-card sound-map-letter';
                    button.type = 'button';
                    button.setAttribute('aria-pressed', 'false');
                    button.setAttribute('aria-label', 'Hear primitive letter ' + item[0] + ', ' + item[1]);
                    button.dataset.letter = item[0];
                    button.innerHTML = '<span class="sound-glyph"></span>';
                    if (config.stageLists) setPrimitiveGlyph(button.querySelector('.sound-glyph'), item[0], stage[0]);
                    else button.querySelector('.sound-glyph').textContent = item[0];
                    letterList.appendChild(button);
                });
                stageContainer.appendChild(letterList);
            }
            stageRow.appendChild(stageContainer);
        });

        window.renderModuleStageProfiles = function (opening, lasting, closing) {
            var stageSounds = {
                opening: [opening, 0, 0],
                lasting: [0, lasting, 0],
                closing: [0, 0, closing]
            };
            section.querySelectorAll('.sound-map-profile').forEach(function (figure) {
                var sounds = stageSounds[figure.dataset.stage],
                    profile = figure.querySelector('.sound-map-articulation'),
                    hasSound = sounds[0] || sounds[1] || sounds[2];
                figure.querySelector('.sagittal-profile').setAttribute('aria-label', figure.querySelector('figcaption').textContent + (hasSound ? ' animating' : ', idle profile'));
                if (typeof renderSpeech === 'function') renderSpeech(profile, sounds[0], sounds[1], sounds[2]);
            });
        };

        section.addEventListener('click', function (event) {
            var button = event.target.closest('.sound-card');
            if (!button || !section.contains(button)) return;
            var glyph = button.dataset.letter;
            if (typeof char2syllable !== 'function' || typeof renderSound !== 'function') {
                section.querySelector('.sound-map-status').textContent = 'Audio is unavailable in this browser. The profile stages still show the articulation positions.';
                return;
            }
            var sounds = char2syllable(glyph.charCodeAt(0));
            if (!sounds) {
                section.querySelector('.sound-map-status').textContent = 'No audio sample is available for ' + glyph + '.';
                return;
            }
            section.querySelectorAll('.sound-card').forEach(function (card) { card.setAttribute('aria-pressed', 'false'); });
            button.setAttribute('aria-pressed', 'true');
            section.querySelector('.sound-map-status').textContent = '';
            renderSound(sounds[0], sounds[1], sounds[2]);
            window.renderModuleStageProfiles(sounds[0], sounds[1], sounds[2]);
        });

        if (!config.stageLists) {
            var groups = config.groups || [{ title: '', items: config.items }];
            groups.forEach(function (group) {
                var groupSection = document.createElement('section');
                groupSection.className = 'sound-map-group';
                if (group.title) {
                    var heading = document.createElement('h3');
                    heading.textContent = group.title;
                    groupSection.appendChild(heading);
                }
                var grid = document.createElement('div');
                grid.className = 'sound-map-grid';
                groupSection.appendChild(grid);
                section.querySelector('.sound-map-letter-area').appendChild(groupSection);

                group.items.forEach(function (item) {
                    var button = document.createElement('button');
                    button.className = 'sound-card';
                    button.type = 'button';
                    button.setAttribute('aria-pressed', 'false');
                    button.setAttribute('aria-label', 'Hear ' + item[0] + ', ' + item[1]);
                    button.dataset.letter = item[0];
                    button.innerHTML = '<span class="sound-glyph"></span><span class="sound-cue"></span><span class="sound-listen">Tap to hear</span>';
                    button.querySelector('.sound-glyph').textContent = item[0];
                    button.querySelector('.sound-cue').textContent = item[1];
                    grid.appendChild(button);
                });
            });
        }
        return section;
    }

    function initialize() {
        var article = document.querySelector('article[data-sound-map]');
        renderTableHangulAsSVG();
        if (!article) return;
        var config = maps[article.dataset.soundMap];
        if (!config) return;

        var title = article.querySelector('h1');
        var titleRow = title && title.closest('.title-row');
        var titleContainer = titleRow && titleRow.closest('.container');
        if (!titleRow || !titleContainer) return;

        var panel = makePanel(config);
        var leadFeature = article.querySelector('.speech-graphic-feature') || titleRow;
        leadFeature.parentNode.insertBefore(panel, leadFeature.nextElementSibling);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize);
    else initialize();
}());
