(function () {
    'use strict';
    var ns = 'http://www.w3.org/2000/svg',
        contours = {
            center: { height: 124.11, x: 80, y: 42, rx: 13, ry: 10, label: 'ㆍ: centered' },
            out:  { height: 131.686, x: 124, y: 73, rx: 12, ry: 9, label: 'ㅏ: outward' },
            up:   { height: 124.11,  x: 95, y: 39, rx: 13, ry: 10, label: 'ㅗ: upward' },
            in:   { height: 120.784, x: 49, y: 49, rx: 16, ry: 10, label: 'ㅓ: inward' },
            down: { height: 120.394, x: 108, y: 76, rx: 14, ry: 10, label: 'ㅜ: downward' }
        };

    function element(tag, attributes) {
        var node = document.createElementNS(ns, tag);
        Object.keys(attributes).forEach(function (key) {
            node.setAttribute(key, attributes[key]);
        });
        return node;
    }

    document.querySelectorAll('img[data-airflow]').forEach(function (image) {
        var key = image.dataset.airflow, contour = contours[key], wrapper, overlay,
            defs, gradient, id = 'vowel-pressure-' + key;
        if (!contour) return;
        wrapper = document.createElement('span');
        wrapper.className = 'vowel-airflow';
        image.parentNode.insertBefore(wrapper, image);
        wrapper.appendChild(image);
        overlay = element('svg', {
            viewBox: '0 0 157.6 ' + contour.height,
            role: 'img',
            'aria-label': contour.label + ' air pressure contour'
        });
        defs = element('defs', {});
        gradient = element('radialGradient', { id: id });
        [
            ['0%', '#ff321b', '.99'],
            ['35%', '#ff4826', '.96'],
            ['70%', '#ff7033', '.78'],
            ['90%', '#ff9a50', '.32'],
            ['100%', '#ffb66a', '0']
        ].forEach(function (stop) {
            gradient.appendChild(element('stop', {
                offset: stop[0], 'stop-color': stop[1], 'stop-opacity': stop[2]
            }));
        });
        defs.appendChild(gradient);
        var halo = element('radialGradient', { id: id + '-halo' });
        halo.appendChild(element('stop', { offset: '65%', 'stop-color': '#ffffff', 'stop-opacity': '.8' }));
        halo.appendChild(element('stop', { offset: '100%', 'stop-color': '#ffffff', 'stop-opacity': '0' }));
        defs.appendChild(halo);
        overlay.appendChild(defs);
        overlay.appendChild(element('ellipse', {
            cx: contour.x, cy: contour.y, rx: contour.rx * 1.2, ry: contour.ry * 1.2,
            fill: 'url(#' + id + '-halo)'
        }));
        overlay.appendChild(element('ellipse', {
            cx: contour.x, cy: contour.y, rx: contour.rx, ry: contour.ry,
            fill: 'url(#' + id + ')'
        }));
        wrapper.appendChild(overlay);
    });
}());
