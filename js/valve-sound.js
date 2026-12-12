(function () {
    'use strict';

    var demo = document.getElementById('valve-sound-demo'),
        valve = document.getElementById('valve-animation'),
        handle = document.getElementById('valve-handle'),
        airflow = document.getElementById('airflow'),
        airflowArrow = document.getElementById('airflow-arrow'),
        sound = document.getElementById('valve-sound'),
        status = document.getElementById('valve-sound-status'),
        playToken = 0;
    if (!demo || !valve || !handle || !airflow || !airflowArrow || !sound) return;

    function renderValve(token) {
        if (token !== playToken || sound.paused) return;

        var time = sound.currentTime,
            angle;
        if (time < 1.5) {
            angle = 90 * time / 1.5;
        } else if (time < 3) {
            angle = 90;
        } else if (time < 4.5) {
            angle = 90 * (1 - (time - 3) / 1.5);
        } else {
            angle = 0;
        }
        handle.setAttribute('transform', 'rotate(' + angle + ' 150 50)');
        airflow.setAttribute('opacity', angle / 90);
        airflowArrow.setAttribute('opacity', angle / 90);
        airflow.setAttribute('stroke-dashoffset', String(-time * 22));
        window.requestAnimationFrame(function () { renderValve(token); });
    }

    function startValveLoop() {
        var token, playback;
        sound.pause();
        sound.currentTime = 0;
        sound.volume = 0.1;
        sound.loop = true;
        handle.setAttribute('transform', 'rotate(0 150 50)');
        airflow.setAttribute('opacity', '0');
        airflowArrow.setAttribute('opacity', '0');
        token = ++playToken;
        try {
            playback = sound.play();
        } catch (error) {
            if (status) status.textContent = 'Sound playback failed. Click the valve to try again.';
            return;
        }
        if (playback && typeof playback.then === 'function') {
            playback.then(function () {
                if (token !== playToken) return;
                if (status) status.textContent = '';
                renderValve(token);
            }).catch(function () {
                if (token !== playToken) return;
                handle.setAttribute('transform', 'rotate(0 150 50)');
                airflow.setAttribute('opacity', '0');
                airflowArrow.setAttribute('opacity', '0');
                if (status) status.textContent = 'Sound was blocked. Click the valve to start the loop.';
            });
        } else {
            renderValve(token);
            if (status) status.textContent = '';
        }
    }

    startValveLoop();
    demo.addEventListener('click', startValveLoop);
    demo.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            startValveLoop();
        }
    });
}());
