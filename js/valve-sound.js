(function () {
    'use strict';

    var demo = document.getElementById('valve-sound-demo'),
        valve = document.getElementById('valve-animation'),
        handle = document.getElementById('valve-handle'),
        airflow = document.getElementById('airflow'),
        airflowLines = airflow ? airflow.querySelectorAll('path') : [],
        speechFigure = document.getElementById('speechSyllableFigure'),
        graphicFigure = document.getElementById('graphicSyllableFigure'),
        speechLabels = speechFigure ? speechFigure.querySelectorAll('.phase-label') : [],
        graphicFills = document.querySelectorAll('.graphic-lobe-reveal'),
        graphicParts = graphicFigure ? graphicFigure.querySelectorAll('.phase-part') : [],
        openingFill = document.getElementById('speech-opening-fill'),
        lastingFill = document.getElementById('speech-lasting-fill'),
        closingFill = document.getElementById('speech-closing-fill'),
        playSymbol = document.getElementById('valve-play-symbol'),
        sound = document.getElementById('valve-sound'),
        volumeButton = document.getElementById('valve-volume'),
        volumePanel = document.getElementById('valve-volume-panel'),
        volumeSlider = document.getElementById('valve-volume-slider'),
        volumeValue = document.getElementById('valve-volume-value'),
        muteButton = document.getElementById('valve-mute'),
        status = document.getElementById('valve-sound-status'),
        playToken = 0,
        currentPhase = null;
    if (!demo && document.querySelector('.syllable-playback-figure') &&
            speechFigure && graphicFigure && openingFill && lastingFill && closingFill) {
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        var started;
        function animateSyllables(now) {
            if (started === undefined) started = now;
            syncFigurePhases(((now - started) / 1000) % 4.5);
            window.requestAnimationFrame(animateSyllables);
        }
        window.requestAnimationFrame(animateSyllables);
        return;
    }
    if (!demo || !valve || !handle || !airflow || !speechFigure || !graphicFigure || !openingFill || !lastingFill || !closingFill || !playSymbol || !sound) return;

    function setPlayingState(playing) {
        demo.setAttribute('aria-pressed', String(playing));
        demo.setAttribute('aria-label', playing ? 'Pause valve and boat horn' : 'Play valve and boat horn');
        playSymbol.setAttribute('d', playing ? 'M20 17H25V33H20ZM29 17H34V33H29Z' : 'M23 17L35 25L23 33Z');
    }

    function paintFigurePhase(figure, selector, property, phase) {
        var groups, i, j, parts, active;
        if (!phase) return;
        groups = figure.querySelectorAll('.phase-part');
        for (i = 0; i < groups.length; i++) {
            active = groups[i].getAttribute('data-phase') === phase;
            groups[i].classList.toggle('is-active', active);
            if (!selector) continue;
            parts = groups[i].querySelectorAll(selector);
            for (j = 0; j < parts.length; j++) {
                parts[j].style.setProperty(property, active ? '#ff0000' : '#000000');
            }
        }
    }

    function syncFigurePhases(time) {
        var phase = time < 1.5 ? 'opening' : time < 3 ? 'lasting' : 'closing',
            openingProgress = Math.max(0, Math.min(1, time / 1.5));
        function revealAlongAxis(image, progress) {
            var p = Math.max(0, Math.min(1, progress)),
                flowMask, flowUrl;
            image.style.visibility = p > 0 ? 'visible' : 'hidden';
            if (p > 0 && p < 0.99) {
                flowMask = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 30">' +
                    '<defs><filter id="soft" x="-30%" y="-50%" width="160%" height="200%"><feGaussianBlur stdDeviation=".6"/></filter></defs>' +
                    '<path filter="url(#soft)" d="' + image.getAttribute('data-flow-path') + '" ' +
                    'pathLength="1" fill="none" stroke="white" stroke-width="12" stroke-linecap="round" ' +
                    'stroke-linejoin="round" stroke-dasharray="1 1" stroke-dashoffset="' + (1 - p) + '"/></svg>';
                flowUrl = 'url("data:image/svg+xml,' + encodeURIComponent(flowMask) + '")';
            } else {
                flowUrl = 'none';
            }
            image.style.maskImage = flowUrl;
            image.style.webkitMaskImage = flowUrl;
        }
        revealAlongAxis(openingFill, phase === 'opening' ? openingProgress : 0);
        revealAlongAxis(lastingFill, phase === 'lasting' ? (time - 1.5) / 1.5 : 0);
        revealAlongAxis(closingFill, phase === 'closing' && time < 4.5 ? (time - 3) / 1.5 : 0);
        for (var g = 0; g < graphicFills.length; g++) {
            var fillPhase = graphicFills[g].getAttribute('data-phase'),
                fillProgress = fillPhase === 'opening' ? time / 1.5 :
                    fillPhase === 'lasting' ? (time - 1.5) / 1.5 : (time - 3) / 1.5;
            revealAlongAxis(graphicFills[g], fillPhase === phase && time < 4.5 ? fillProgress : 0);
        }
        var graphicColors = { opening: '#00ffff', lasting: '#0015ff', closing: '#ffff00' };
        for (var j = 0; j < graphicParts.length; j++) {
            var partPhase = graphicParts[j].getAttribute('data-phase'),
                stroke = graphicParts[j].querySelector('.syllable-part');
            if (stroke) stroke.style.stroke = partPhase === phase && time < 4.5 ? graphicColors[partPhase] : '#000000';
        }
        // Shift each complementary hue as the advancing fill reaches its label.
        var labelColors = {
            opening: { base: [0, 255, 255], lit: [191, 255, 255], start: 0.55 },
            lasting: { base: [0, 0, 255], lit: [0, 0, 128], start: 0.40 },
            closing: { base: [255, 255, 0], lit: [255, 255, 160], start: 0.35 }
        };
        for (var i = 0; i < speechLabels.length; i++) {
            var label = speechLabels[i],
                labelPhase = label.getAttribute('data-phase'),
                colors = labelColors[labelPhase],
                progress = labelPhase === 'opening' ? openingProgress :
                    labelPhase === 'lasting' ? (time - 1.5) / 1.5 : (time - 3) / 1.5,
                blend = labelPhase === phase ? Math.max(0, Math.min(1, (progress - colors.start) / 0.25)) : 0;
            blend = blend * blend * (3 - 2 * blend);
            label.style.fill = 'rgb(' + colors.base.map(function (channel, index) {
                return Math.round(channel + (colors.lit[index] - channel) * blend);
            }).join(',') + ')';
        }
        if (phase === currentPhase) return;
        currentPhase = phase;
        paintFigurePhase(speechFigure, null, null, phase);

    }

    function renderValve(token) {
        if (token !== playToken || sound.paused) return;

        var time = sound.currentTime,
            angle,
            radians,
            i,
            line,
            startY,
            endX,
            cosine,
            sine,
            intersectionPosition,
            maxReach;
        if (time < 1.5) {
            angle = 90 * time / 1.5;
        } else if (time < 3) {
            angle = 90;
        } else if (time < 4.5) {
            angle = 90 * (1 - (time - 3) / 1.5);
        } else {
            angle = 0;
        }
        syncFigurePhases(time);
        handle.setAttribute('transform', 'rotate(' + angle + ' 150 50)');
        radians = angle * Math.PI / 180;
        cosine = Math.cos(radians);
        sine = Math.sin(radians);
        maxReach = 150 + 50 * sine;
        for (i = 0; i < airflowLines.length; i++) {
            line = airflowLines[i];
            startY = Number(line.getAttribute('data-start-y'));
            intersectionPosition = (50 - startY) / (50 * cosine);
            if (cosine > 0.000001 && intersectionPosition >= 0 && intersectionPosition <= 1) {
                endX = 150 + 50 * intersectionPosition * sine;
            } else {
                endX = maxReach;
            }
            line.setAttribute('d', 'M0 ' + startY + ' H' + endX.toFixed(2));
        }
        airflow.setAttribute('opacity', angle / 90);
        airflow.setAttribute('stroke-dashoffset', String(-time * 22));
        window.requestAnimationFrame(function () { renderValve(token); });
    }

    function toggleValvePlayback() {
        var token, playback;
        if (!sound.paused) {
            sound.pause();
            playToken++;
            setPlayingState(false);
            return;
        }
        sound.loop = true;
        airflow.setAttribute('opacity', '0');
        token = ++playToken;
        try {
            playback = sound.play();
        } catch (error) {
            setPlayingState(false);
            if (status) status.textContent = 'Sound playback failed. Click the valve to try again.';
            return;
        }
        if (playback && typeof playback.then === 'function') {
            playback.then(function () {
                if (token !== playToken) return;
                if (status) status.textContent = '';
                setPlayingState(true);
                renderValve(token);
            }).catch(function () {
                if (token !== playToken) return;
                setPlayingState(false);
                airflow.setAttribute('opacity', '0');
                if (status) status.textContent = 'Sound was blocked. Click the valve to start the loop.';
            });
        } else {
            setPlayingState(true);
            renderValve(token);
            if (status) status.textContent = '';
        }
    }

    sound.volume = 0.1;
    if (volumeButton && volumePanel && volumeSlider && volumeValue && muteButton) {
        var lastVolume = 0.1;
        function syncVolumeControls() {
            var level = sound.muted ? 0 : sound.volume;
            volumeSlider.value = String(Math.round(level * 100));
            volumeValue.textContent = volumeSlider.value + '%';
            volumeButton.dataset.muted = String(level === 0);
            muteButton.textContent = level === 0 ? 'Unmute' : 'Mute';
            if (level > 0) lastVolume = level;
        }
        function positionVolumePanel() {
            if (volumePanel.hidden) return;
            var anchor = volumeButton.getBoundingClientRect(),
                panel = volumePanel.getBoundingClientRect(),
                gap = 8,
                left = anchor.right + gap,
                top = anchor.top + (anchor.height - panel.height) / 2;
            if (left + panel.width > window.innerWidth - gap) {
                left = anchor.left + (anchor.width - panel.width) / 2;
                top = anchor.top - panel.height - gap;
                if (top < gap) top = anchor.bottom + gap;
            }
            left = Math.max(gap, Math.min(left, window.innerWidth - panel.width - gap));
            top = Math.max(gap, Math.min(top, window.innerHeight - panel.height - gap));
            volumePanel.style.left = left + 'px';
            volumePanel.style.top = top + 'px';
        }
        function closeVolumePanel(returnFocus) {
            volumePanel.hidden = true;
            volumeButton.setAttribute('aria-expanded', 'false');
            if (returnFocus) volumeButton.focus();
        }
        volumeButton.addEventListener('click', function () {
            if (!volumePanel.hidden) {
                closeVolumePanel(false);
            } else {
                volumePanel.hidden = false;
                volumeButton.setAttribute('aria-expanded', 'true');
                positionVolumePanel();
                volumeSlider.focus({ preventScroll: true });
            }
        });
        volumeSlider.addEventListener('input', function () {
            sound.volume = Number(volumeSlider.value) / 100;
            sound.muted = false;
            syncVolumeControls();
        });
        muteButton.addEventListener('click', function () {
            if (sound.muted || sound.volume === 0) {
                if (sound.volume === 0) sound.volume = lastVolume;
                sound.muted = false;
            } else {
                sound.muted = true;
            }
            syncVolumeControls();
        });
        document.addEventListener('click', function (event) {
            if (!volumePanel.contains(event.target) && !volumeButton.contains(event.target)) closeVolumePanel(false);
        });
        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && !volumePanel.hidden) closeVolumePanel(true);
        });
        window.addEventListener('resize', positionVolumePanel);
        window.addEventListener('scroll', positionVolumePanel, true);
        sound.addEventListener('volumechange', syncVolumeControls);
        syncVolumeControls();
    }
    sound.loop = true;
    toggleValvePlayback();
    demo.addEventListener('click', toggleValvePlayback);
    demo.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            toggleValvePlayback();
        }
    });
}());
