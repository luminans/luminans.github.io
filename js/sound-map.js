/*global char2syllable, makeSVGPaths, originalLetterPaths*/
(function () {
    'use strict';

    var maps = {
        'basic-consonants': {
            title: 'Hear the core consonants',
            hidePanel: true,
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
        'ㆍ': 'M 50,47 A3,3 0 1,0 50,53 A3,3 0 1,0 50,47',
        'ㅡ': 'M 20,50 h 60',
        'ㅣ': 'M 83,3 v 47',
        'ᆷ': 'M 30,5 v 30 M 30,5 h 40 v 30 M 30,35 h 40',
        'ᆺ': 'M 50,5 30,35 M 50,5 70,35',
        'ᆼ': 'M 50,5 A20,15 0 1,0 50,35 A20,15 0 1,0 50,5'
    };
    var primitiveTableCodes = { 'ㅁ': 129, 'ㅅ': 130, 'ㅇ': 128, 'ㆍ': 2, 'ㅡ': 3, 'ㅣ': 1 };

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
        svg.setAttribute('viewBox', stage === 'opening' || stage === 'closing' ? '0 0 100 40' : '0 0 100 100');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('focusable', 'false');
        svg.classList.add('sound-letter-svg');
        if (glyph === '\u3163') svg.classList.add('sound-letter-vertical');
        if (glyph === '\u318d') svg.classList.add('sound-letter-dot');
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
            primitiveCode = primitiveTableCodes[glyph],
            syllable = typeof primitiveCode === 'number' ?
                ('ㆍㅡㅣ'.indexOf(glyph) >= 0 ? [0, primitiveCode, 0] : [primitiveCode, 0, 0]) :
                (typeof char2syllable === 'function' ? char2syllable(glyph.charCodeAt(0)) : null),
            paths = [], svg, closingTranslation;
        if (!syllable || syllable.length < 3 || typeof makeSVGPaths !== 'function') return null;
        closingTranslation = syllable[2] ? [0, 60] : [0, 0];
        function addLetterLayer(code, translation) {
            if (!code) return;
            // The old ieung has a stem above its circular body.
            var d = originalLetterPaths[code] || (code === 0x84 ?
                'M 50,0 v 7 M 50,7 A20,14 0 1,0 50,35 A20,14 0 1,0 50,7' : null);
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
        svg.setAttribute('viewBox', '0 0 100 100');
        paths.forEach(function (path) { svg.appendChild(path); });
        return svg;
    }

    function copyableHangul(text) {
        // Legacy font glyphs are decoded for copying, while their original
        // codes remain available to the sound player.
        var initials = {
            128: 'ᄋ', 129: 'ᄆ', 130: 'ᄉ', 131: 'ᄂ', 132: 'ᅌ',
            134: 'ᄇ', 135: 'ᄌ', 136: 'ᄃ', 137: 'ᄀ', 138: 'ᄒ',
            139: 'ᄑ', 140: 'ᄎ', 141: 'ᄐ', 142: 'ᄏ', 143: 'ᄅ'
        },
            vowels = { 1: 'ᅵ', 2: 'ᆞ', 3: 'ᅳ' },
            finals = { 193: 'ᆨ', 194: 'ᆩ', 195: 'ᆫ', 196: 'ᇰ', 207: 'ᆯ' };
        return Array.from(text).map(function (character) {
            var code = character.charCodeAt(0), syllable;
            if (code < 0xe000 || code > 0xf8ff || typeof char2syllable !== 'function') return character;
            syllable = char2syllable(code);
            if (!syllable || (syllable[0] && !initials[syllable[0]]) ||
                (syllable[1] && !vowels[syllable[1]]) || (syllable[2] && !finals[syllable[2]])) return character;
            return ((initials[syllable[0]] || '') + (vowels[syllable[1]] || '') +
                (finals[syllable[2]] || '')).normalize('NFC');
        }).join('');
    }

    function renderTableHangulAsSVG() {
        document.querySelectorAll('.article table .syltab').forEach(function (cell) {
            var text = (cell.textContent || '').trim(),
                chars, glyphs, hasSVG = false;
            if (!text || cell.dataset.svgLetterRendered === 'true') return;
            chars = Array.from(text);
            glyphs = document.createElement('span');
            glyphs.className = 'table-hangul-glyphs';
            chars.forEach(function (character) {
                var svg = makeTableLetterSVG(character);
                if (svg) {
                    if (cell.closest('.vowel-figure-label')) {
                        if (character === 'ㆍ') {
                            svg.setAttribute('viewBox', '40 40 20 20');
                            svg.classList.add('vowel-dot-label');
                        } else if (character === 'ㅗ' || character === 'ㅡ') {
                            svg.setAttribute('viewBox', '15 35 70 25');
                            svg.classList.add('vowel-horizontal-label');
                        } else {
                            svg.setAttribute('viewBox', '65 0 35 55');
                        }
                    }
                    glyphs.appendChild(svg);
                    hasSVG = true;
                } else {
                    glyphs.appendChild(document.createTextNode(character));
                }
            });
            if (!hasSVG) return;
            cell.dataset.originalText = text;
            cell.dataset.svgLetterRendered = 'true';
            cell.setAttribute('aria-label', copyableHangul(text));
            while (cell.firstChild) cell.removeChild(cell.firstChild);
            var copyText = document.createElement('span');
            copyText.className = 'hangul-copy-text';
            copyText.textContent = copyableHangul(text);
            glyphs.appendChild(copyText);
            cell.appendChild(glyphs);
        });
    }

    function renderInlineHangulAsSVG(article) {
        var walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT, null),
            nodes = [], node;
        while ((node = walker.nextNode())) {
            if (!node.parentElement.closest('.syltab, svg, script, style, .sr-only') &&
                /[ㄱ-ㆎ가-힣]/.test(node.nodeValue)) nodes.push(node);
        }
        nodes.forEach(function (textNode) {
            var fragment = document.createDocumentFragment();
            Array.from(textNode.nodeValue).forEach(function (character) {
                var svg = /[ㄱ-ㆎ가-힣]/.test(character) && makeTableLetterSVG(character), label;
                if (!svg) {
                    fragment.appendChild(document.createTextNode(character));
                    return;
                }
                if (/[ㄱ-ㆎ]/.test(character)) svg.setAttribute('viewBox', '15 -3 70 43');
                svg.classList.add('inline-hangul-svg');
                label = document.createElement('span');
                label.className = 'inline-hangul-letter';
                label.appendChild(svg);
                var copyText = document.createElement('span');
                copyText.className = 'hangul-copy-text';
                copyText.textContent = character;
                label.appendChild(copyText);
                fragment.appendChild(label);
            });
            textNode.parentNode.replaceChild(fragment, textNode);
        });
    }

    function enableHangulCopy() {
        document.addEventListener('copy', function (event) {
            var selection = window.getSelection();
            if (!selection || selection.isCollapsed || !selection.rangeCount || !event.clipboardData) return;
            var fragment = selection.getRangeAt(0).cloneContents();
            if (!fragment.querySelector('.hangul-copy-text, .table-hangul-svg')) return;
            fragment.querySelectorAll('svg').forEach(function (svg) { svg.remove(); });
            event.clipboardData.setData('text/plain', fragment.textContent);
            event.preventDefault();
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
        path.setAttribute('d', 'M 17.47,17.47 L 82.53,82.53 M 82.53,17.47 L 17.47,82.53');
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
        section.innerHTML = '<h2 id="sound-map-title"></h2><p class="sound-map-intro"></p><div class="sound-map-stage-row"></div><div class="sound-map-letter-area"><p class="sound-map-status" role="status" aria-live="polite"></p></div>';
        if (config.hideTitle) {
            section.querySelector('h2').remove();
            section.removeAttribute('aria-labelledby');
            section.setAttribute('aria-label', config.title);
        } else {
            section.querySelector('h2').textContent = config.title;
        }
        if (config.intro) {
            section.querySelector('.sound-map-intro').textContent = config.intro + (config.compactIntro ? '' : ' The side view animates the mouth and tongue during pronunciation.');
        } else {
            section.querySelector('.sound-map-intro').remove();
        }

        var stageRow = section.querySelector('.sound-map-stage-row');
        var stages = [
            ['opening', 'Opening sound'],
            ['lasting', 'Lasting sound'],
            ['closing', 'Closing sound']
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
                        addNoClosingCross(unavailable.querySelector('.sound-glyph'));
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
        if (article.dataset.soundMap === 'basic-consonants') renderInlineHangulAsSVG(article);
        enableHangulCopy();
        var config = maps[article.dataset.soundMap];
        if (!config) return;
        if (config.hidePanel) return;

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
