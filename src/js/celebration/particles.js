"use strict";
(function (app) {
    app.createParticles = (canvas, canDraw) => {
        const ctx = canvas.getContext("2d");
        let frame;

        function animateFireworks(palettes) {
            const random = (min, max) => min + Math.random() * (max - min);
            let w, h, rockets = [], sparks = [], next = 0, wave = 0;
            const begun = performance.now();
            function draw(time) {
                if (!canDraw()) return;
                if (canvas.clientWidth !== w || canvas.clientHeight !== h) {
                    w = canvas.clientWidth;
                    h = canvas.clientHeight;
                    const scale = Math.min(devicePixelRatio || 1, 2);
                    canvas.width = Math.round(w * scale);
                    canvas.height = Math.round(h * scale);
                    ctx.setTransform(scale, 0, 0, scale, 0, 0);
                }
                const t = (time - begun) / 1000, narrow = w < 600;
                if (t >= next) {
                    const count = wave % 4 === 0 ? (narrow ? 3 : 4) : (narrow ? 2 : 3);
                    for (let j = 0; j < count; j++) {
                        const left = (j + wave) % 2 === 0;
                        const x = left ? random(.05, .29) : random(.71, .95);
                        const y = j < 2 ? random(.12, .36) : random(.54, .81);
                        const palette = palettes[(j + 2 * wave) % palettes.length];
                        rockets.push({x, y, birth: t + j * .21, span: random(.94, 1.32),
                            size: j < 2 ? random(.9, 1.17) : random(.58, .87),
                            drift: random(-.085, .085), palette});
                    }
                    wave++;
                    next = t + random(1.33, 1.8);
                }
                ctx.clearRect(0, 0, w, h);
                rockets = rockets.filter(rocket => {
                    const age = (t - rocket.birth) / rocket.span;
                    if (age < 0) return true;
                    if (age < 1) {
                        const y = h * (rocket.y + (1 - rocket.y) * (1 - age) ** 2);
                        const x = w * (rocket.x + rocket.drift * (1 - age));
                        ctx.strokeStyle = rocket.palette[1];
                        ctx.globalAlpha = .8;
                        ctx.lineWidth = 1.6;
                        ctx.beginPath();
                        ctx.moveTo(x - w * rocket.drift * .02, y + 13 + (1 - age) * 25);
                        ctx.lineTo(x, y);
                        ctx.stroke();
                        return true;
                    }
                    // Skip expired launches after a background tab resumes.
                    if (age > 1.35) return false;
                    const total = narrow ? 23 : 32;
                    const rotation = random(0, Math.PI * 2), bend = random(-.20, .20);
                    const scale = Math.min(w, h) * rocket.size;
                    for (let j = 0; j < total; j++) {
                        const angle = rotation + j * (Math.PI * 2 / total) + random(-.054, .054);
                        sparks.push({x: rocket.x, y: rocket.y, dx: Math.cos(angle), dy: Math.sin(angle),
                            reach: scale * random(.24, narrow ? .54 : .49), birth: t,
                            life: random(2.05, 2.8), bend: bend + random(-.07, .07),
                            color: rocket.palette[j % rocket.palette.length],
                            width: Math.max(.8, scale * random(.0018, .0062)),
                            glint: j % 4 === 0, phase: random(0, 6)});
                    }
                    return false;
                });
                sparks = sparks.filter(p => {
                    const a = t - p.birth;
                    if (a >= p.life) return false;
                    const u = a / p.life, grow = 1 - (1 - u) ** 2.35;
                    const reach = p.reach * grow, inner = .05 + .73 * u ** 1.6;
                    const x = p.x * w, y = p.y * h;
                    const curve = (r) => ({
                        x: x + p.dx * reach * r - p.dy * p.bend * reach * r * r,
                        y: y + p.dy * reach * r + (p.dx * p.bend * reach + 24 * a * a) * r * r,
                    });
                    const root = curve(inner), mid = curve(.73 + .16 * u), tip = curve(1);
                    const girth = p.width * Math.min(1, a * 5) * (1 - .56 * u);
                    const nx = -p.dy * girth, ny = p.dx * girth;
                    const fade = Math.min(1, a * 9) * (1 - u ** 1.55);
                    ctx.fillStyle = p.color;
                    ctx.globalAlpha = fade * .92;
                    ctx.beginPath();
                    ctx.moveTo(root.x, root.y);
                    ctx.quadraticCurveTo(mid.x + nx, mid.y + ny, tip.x, tip.y);
                    ctx.quadraticCurveTo(mid.x - nx, mid.y - ny, root.x, root.y);
                    ctx.fill();
                    if (p.glint && u > .24) {
                        const glint = curve(1.12 + .13 * u);
                        const sz = Math.max(1.1, p.width * .88) * (.66 + .66 * Math.sin(17 * a + p.phase) ** 2);
                        ctx.globalAlpha = fade * .78;
                        ctx.beginPath();
                        ctx.moveTo(glint.x - sz * 2.4, glint.y);
                        ctx.quadraticCurveTo(glint.x, glint.y - sz * .38, glint.x, glint.y - sz * 2.4);
                        ctx.quadraticCurveTo(glint.x + sz * .38, glint.y, glint.x + sz * 2.4, glint.y);
                        ctx.quadraticCurveTo(glint.x, glint.y + sz * .38, glint.x, glint.y + sz * 2.4);
                        ctx.quadraticCurveTo(glint.x - sz * .38, glint.y, glint.x - sz * 2.4, glint.y);
                        ctx.fill();
                    }
                    return true;
                });
                ctx.globalAlpha = 1;
                frame = requestAnimationFrame(draw);
            }
            frame = requestAnimationFrame(draw);
        }
        function animate(theme, colors) {
            const narrow = innerWidth < 600;
            const scale = Math.min(devicePixelRatio || 1, 2);
            let w, h;
            function resize() {
                w = canvas.clientWidth;
                h = canvas.clientHeight;
                canvas.width = Math.round(w * scale);
                canvas.height = Math.round(h * scale);
                ctx.setTransform(scale, 0, 0, scale, 0, 0);
            }
            resize();
            const random = (a, b) => a + Math.random() * (b - a),
                color = () =>
                    colors[Math.floor(Math.random() * colors.length)];
            const bits = [];
            for (let j = 0; j < (narrow ? 57 : 103); j++) {
                    const side = j % 2 ? -1 : 1;
                    bits.push({
                        birth: random(0.18, 2.1),
                        side,
                        x: random(0.05, 0.3),
                        y: random(0.29, 0.88),
                        vx: random(75, 210),
                        vy: random(-200, -85),
                        spread: random(10, 44),
                        size: random(2, 7),
                        angle: random(0, 7),
                        color: color(),
                        life: random(1.8, 3.1),
                    });
            }
            const begun = performance.now();
            function draw(time) {
                if (!canDraw()) return;
                if (canvas.clientWidth !== w || canvas.clientHeight !== h)
                    resize();
                const t = (time - begun) / 1000;
                ctx.clearRect(0, 0, w, h);
                if (t > 5.3) return;
                for (const p of bits) {
                    const a = t - p.birth;
                    if (a < 0 || a >= p.life) continue;
                    ctx.globalAlpha =
                        Math.min(1, a * 7, (p.life - a) * 1.4) *
                        (theme === "anniversary" ? 0.62 : 1);
                    ctx.fillStyle = p.color;
                    if (theme === "birthday") {
                        const x =
                            (p.side === 1 ? -0.03 : 1.03) * w +
                            p.side * p.vx * a;
                        ctx.save();
                        ctx.translate(x, h * 0.53 + p.vy * a + 77 * a * a);
                        ctx.rotate(p.angle + a * 4 * p.side);
                        ctx.fillRect(0, 0, p.size, 2 + p.size * 0.5);
                        ctx.restore();
                    } else {
                        const x =
                            (p.side === -1 ? 1 - p.x : p.x) * w +
                            Math.sin(p.angle + a) * p.spread;
                        const y = h * p.y - a * p.spread;
                        ctx.beginPath();
                        ctx.arc(
                            x,
                            y,
                            p.size * 0.64,
                            0,
                            2 * Math.PI,
                        );
                        ctx.fill();
                    }
                }
                ctx.globalAlpha = 1;
                frame = requestAnimationFrame(draw);
            }
            frame = requestAnimationFrame(draw);
        }

        function stop() {
            cancelAnimationFrame(frame);
            if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
        }

        return {available: !!ctx, stop, startFireworks: animateFireworks, startHighlights: animate};
    };
})(window.Countdown);
