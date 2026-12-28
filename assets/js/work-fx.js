/* Páginas de proyecto (solo desktop):
   1) Estela corta detrás del puntito del cursor (.fx-cursor), igual que en la home.
   2) Título del proyecto y LET'S BUILD del pie con el hover de "LET'S BUILD": al entrar a una letra, desde ese
      punto se vacía y queda en contorno; al salir se vuelve a llenar. */
(function () {
    if (window.innerWidth <= 768) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var NS = 'http://www.w3.org/2000/svg';
    var cur = document.querySelector('.fx-cursor');
    var mx = -1e4, my = -1e4;

    // Centro visible del puntito (sigue al mouse con su propio suavizado).
    function dotCenter() {
        // Se mide donde se VE (el puntito tiene además una transición propia de 150ms).
        if (cur) { var b = cur.getBoundingClientRect(); if (b.left > -50) return [b.left + b.width / 2, b.top + b.height / 2]; }
        return [mx, my];
    }
    function dotVisible() {
        if (!cur) return false;
        var s = parseFloat(cur.style.getPropertyValue('--s'));
        var cs = getComputedStyle(cur);
        return (isNaN(s) || s > 0.5) && cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.05;
    }

    // ── 1) Estela ──
    var trail = null;
    if (cur && !reduce) {
        var N = 14, EASE = 0.45, MAXSEG = 4;
        var svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('aria-hidden', 'true');
        svg.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483646;opacity:0;overflow:visible;';
        var segs = [];
        for (var k = 0; k < N; k++) { var l = document.createElementNS(NS, 'line'); l.setAttribute('stroke-linecap', 'round'); svg.appendChild(l); segs.push(l); }
        document.body.appendChild(svg);
        var pts = null, px = 0, py = 0, vx = 0, vy = 0, col = '';
        trail = function () {
            var p = dotCenter(), x = p[0], y = p[1];
            if (!pts) { pts = []; for (var i = 0; i <= N; i++) pts.push([x, y]); px = x; py = y; }
            vx += ((x - px) - vx) * 0.25; vy += ((y - py) - vy) * 0.25; px = x; py = y;
            var speed = Math.sqrt(vx * vx + vy * vy);
            pts[0][0] = x; pts[0][1] = y;
            var len = 0;
            for (var j = 1; j <= N; j++) {
                pts[j][0] += (pts[j - 1][0] - pts[j][0]) * EASE; pts[j][1] += (pts[j - 1][1] - pts[j][1]) * EASE;
                var dx = pts[j][0] - pts[j - 1][0], dy = pts[j][1] - pts[j - 1][1], dd = Math.sqrt(dx * dx + dy * dy);
                if (dd > MAXSEG) { pts[j][0] = pts[j - 1][0] + dx / dd * MAXSEG; pts[j][1] = pts[j - 1][1] + dy / dd * MAXSEG; }
                len += Math.abs(pts[j][0] - pts[j - 1][0]) + Math.abs(pts[j][1] - pts[j - 1][1]);
            }
            var c = getComputedStyle(cur).backgroundColor;
            if (c !== col) { col = c; for (var q = 0; q < N; q++) segs[q].setAttribute('stroke', col); }
            var w0 = cur.offsetWidth || 10;
            for (var m = 0; m < N; m++) {
                var sg = segs[m];
                sg.setAttribute('x1', pts[m][0].toFixed(1)); sg.setAttribute('y1', pts[m][1].toFixed(1));
                sg.setAttribute('x2', pts[m + 1][0].toFixed(1)); sg.setAttribute('y2', pts[m + 1][1].toFixed(1));
                sg.setAttribute('stroke-width', (w0 * (1 - m / N) * 0.95).toFixed(2));
            }
            svg.style.opacity = dotVisible() && len > 1.5 ? '1' : '0';
            return !(speed < 0.02 && len < 0.5);   // true: sigue moviéndose
        };
    }

    // ── 2) Título con hover letra por letra ──
    var CMP_STD = window.CSS && CSS.supports && CSS.supports('mask-composite', 'exclude');
    function setMask(el, img, size, pos, cmp) {
        el.style.webkitMaskImage = img; el.style.maskImage = img;
        el.style.webkitMaskSize = size; el.style.maskSize = size;
        el.style.webkitMaskPosition = pos; el.style.maskPosition = pos;
        el.style.webkitMaskRepeat = size ? 'no-repeat' : ''; el.style.maskRepeat = size ? 'no-repeat' : '';
        if (CMP_STD) el.style.maskComposite = cmp === 'exclude' ? 'exclude' : '';
        else el.style.webkitMaskComposite = cmp === 'exclude' ? 'xor' : '';
    }
    // Arma el hover sobre un <img> SVG con una letra por <path>. clip: contenedor que recorta
    // la entrada de las letras (el hover espera a que terminen de subir).
    function letterHover(img, clip) {
        var ink = null, L = null, masked = false;
        fetch(img.currentSrc || img.src).then(function (r) { return r.text(); }).then(function (txt) {
            var color = (txt.match(/fill="(#[0-9A-Fa-f]{3,8})"/) || [])[1] || '#222222';
            var n = document.createElement('div');
            n.setAttribute('aria-hidden', 'true');
            n.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:10;transform-origin:0 0;opacity:0;';
            n.innerHTML = txt.replace(/<defs>[\s\S]*?<\/defs>/, '').replace(/ clip-path="[^"]*"/g, '');
            var sv = n.querySelector('svg');
            if (!sv) return;
            sv.removeAttribute('width'); sv.removeAttribute('height');
            sv.setAttribute('preserveAspectRatio', 'none');
            sv.style.cssText = 'display:block;width:100%;height:100%;overflow:visible;';
            Array.prototype.forEach.call(sv.querySelectorAll('path'), function (p) {
                p.setAttribute('fill', 'none'); p.setAttribute('stroke', color);
                p.setAttribute('stroke-width', '1.5'); p.setAttribute('vector-effect', 'non-scaling-stroke');
            });
            setMask(n, 'linear-gradient(transparent, transparent)', '', '', '');
            document.body.appendChild(n);
            var vb = sv.viewBox && sv.viewBox.baseVal;
            if (!vb || !vb.width) { n.remove(); return; }
            L = Array.prototype.map.call(sv.querySelectorAll('path'), function (p) {
                var b = p.getBBox();
                return { fx: (b.x - vb.x) / vb.width, fy: (b.y - vb.y) / vb.height, fw: b.width / vb.width, fh: b.height / vb.height, r: 0, to: 0, ox: 0, oy: 0, hot: false };
            });
            ink = n;
        }).catch(function () {});
        return function () {
            if (!ink || !L) return false;
            var w = img.offsetWidth, h = img.offsetHeight;
            if (!w || !h) return false;
            var rc = img.getBoundingClientRect(), k = rc.width / w;
            var p = dotCenter();
            var near = p[0] > rc.left - 80 && p[0] < rc.right + 80 && p[1] > rc.top - 80 && p[1] < rc.bottom + 80;
            var busy = false;
            for (var z = 0; z < L.length; z++) if (L[z].hot || L[z].r > 0) { busy = true; break; }
            if (!near && !busy) return false;
            ink.style.left = rc.left.toFixed(2) + 'px'; ink.style.top = rc.top.toFixed(2) + 'px';
            ink.style.width = w + 'px'; ink.style.height = h + 'px';
            ink.style.transform = 'scale(' + k.toFixed(4) + ')';
            var op = parseFloat(getComputedStyle(img).opacity);
            ink.style.opacity = String(op);
            var ready = op > 0.9;
            if (clip) {
                var cr = clip.getBoundingClientRect();
                ready = ready && rc.top <= cr.top + rc.height * 0.2;
                // el contorno se recorta igual que las letras
                ink.style.clipPath = 'inset(' + Math.max(0, (cr.top - rc.top) / k).toFixed(1) + 'px 0 ' + Math.max(0, (rc.bottom - cr.bottom) / k).toFixed(1) + 'px 0)';
            }   // ya subieron (SOMETHING frena a unos px del final)
            var lx = (p[0] - rc.left) / k, ly = (p[1] - rc.top) / k;
            var lay = [], sz = [], ps = [], any = false;
            for (var i = 0; i < L.length; i++) {
                var c = L[i], bx = c.fx * w, by = c.fy * h, bw = c.fw * w, bh = c.fh * h;
                var hit = ready && lx >= bx - 3 && lx <= bx + bw + 3 && ly >= by - 3 && ly <= by + bh + 3;
                if (hit && !c.hot) {
                    c.hot = true;
                    c.ox = Math.min(bw, Math.max(0, lx - bx)); c.oy = Math.min(bh, Math.max(0, ly - by));
                    c.to = Math.hypot(Math.max(c.ox, bw - c.ox), Math.max(c.oy, bh - c.oy)) + 2;
                } else if (!hit && c.hot) { c.hot = false; c.to = 0; }
                c.r += (c.to - c.r) * (c.hot ? 0.14 : 0.08);
                if (!c.hot && c.r < 0.5) c.r = 0;
                if (c.r > 0.5) {
                    lay.push('radial-gradient(circle at ' + c.ox.toFixed(1) + 'px ' + c.oy.toFixed(1) + 'px, #000 ' + c.r.toFixed(1) + 'px, transparent ' + (c.r + 0.8).toFixed(1) + 'px)');
                    sz.push(bw.toFixed(1) + 'px ' + bh.toFixed(1) + 'px'); ps.push(bx.toFixed(1) + 'px ' + by.toFixed(1) + 'px');
                }
                if (c.hot || c.r > 0) any = true;
            }
            if (lay.length) {
                setMask(ink, lay.join(', '), sz.join(', '), ps.join(', '), '');
                setMask(img, lay.concat('linear-gradient(#000, #000)').join(', '), sz.concat('100% 100%').join(', '), ps.concat('0 0').join(', '), 'exclude');
                masked = true;
            } else if (masked) {
                masked = false;
                setMask(img, '', '', '', '');
                setMask(ink, 'linear-gradient(transparent, transparent)', '', '', '');
            }
            return any || near;
        };
    }
    var hovers = [];
    if (!reduce) {
        var title = document.querySelector('.work-title img[class*="title-desk"]');
        if (title) hovers.push(letterHover(title, null));
        ['lb-line1', 'lb-line2'].forEach(function (id) {
            var im = document.getElementById(id);
            if (im) hovers.push(letterHover(im, im.closest('.footer-lb-clip')));
        });
    }

    var raf = 0;
    function tick() {
        raf = 0;
        var a = trail ? trail() : false;
        var b = false;
        for (var q = 0; q < hovers.length; q++) if (hovers[q]()) b = true;
        if (a || b) raf = requestAnimationFrame(tick);
    }
    document.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
    window.addEventListener('wheel', function () { if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
})();
