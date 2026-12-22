import type { CelebrationThemeId } from "./themes";

export interface ParticlesEngine {
    available: boolean;
    stop: () => void;
    startFireworks: (palettes: readonly (readonly string[])[]) => void;
    startHighlights: (theme: CelebrationThemeId, colors: readonly string[]) => void;
}

interface Rocket {
    x: number;
    y: number;
    birth: number;
    span: number;
    size: number;
    drift: number;
    palette: readonly string[];
}

interface Spark {
    x: number;
    y: number;
    dx: number;
    dy: number;
    reach: number;
    birth: number;
    life: number;
    bend: number;
    color: string;
    width: number;
    glint: boolean;
    phase: number;
}

interface Bit {
    birth: number;
    side: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    spread: number;
    size: number;
    angle: number;
    color: string;
    life: number;
}

export function createParticlesEngine(
    canvas: HTMLCanvasElement,
    canDraw: () => boolean,
): ParticlesEngine {
    const ctx = canvas.getContext("2d");
    let frame = 0;

    function startFireworks(palettes: readonly (readonly string[])[]): void {
        if (!ctx) return;
        const context = ctx;
        const random = (min: number, max: number) => min + Math.random() * (max - min);
        let w = 0;
        let h = 0;
        let rockets: Rocket[] = [];
        let sparks: Spark[] = [];
        let next = 0;
        let wave = 0;
        const begun = performance.now();

        function draw(time: number): void {
            if (!canDraw()) return;
            if (canvas.clientWidth !== w || canvas.clientHeight !== h) {
                w = canvas.clientWidth;
                h = canvas.clientHeight;
                const scale = Math.min(window.devicePixelRatio || 1, 2);
                canvas.width = Math.round(w * scale);
                canvas.height = Math.round(h * scale);
                context.setTransform(scale, 0, 0, scale, 0, 0);
            }
            const t = (time - begun) / 1000;
            const narrow = w < 600;
            if (t >= next) {
                const count = wave % 4 === 0 ? (narrow ? 3 : 4) : narrow ? 2 : 3;
                for (let j = 0; j < count; j++) {
                    const left = (j + wave) % 2 === 0;
                    const x = left ? random(0.05, 0.29) : random(0.71, 0.95);
                    const y = j < 2 ? random(0.12, 0.36) : random(0.54, 0.81);
                    const palette = palettes[(j + 2 * wave) % palettes.length];
                    rockets.push({
                        x,
                        y,
                        birth: t + j * 0.21,
                        span: random(0.94, 1.32),
                        size: j < 2 ? random(0.9, 1.17) : random(0.58, 0.87),
                        drift: random(-0.085, 0.085),
                        palette,
                    });
                }
                wave++;
                next = t + random(1.33, 1.8);
            }
            context.clearRect(0, 0, w, h);
            rockets = rockets.filter((rocket) => {
                const age = (t - rocket.birth) / rocket.span;
                if (age < 0) return true;
                if (age < 1) {
                    const y = h * (rocket.y + (1 - rocket.y) * (1 - age) ** 2);
                    const x = w * (rocket.x + rocket.drift * (1 - age));
                    context.strokeStyle = rocket.palette[1];
                    context.globalAlpha = 0.8;
                    context.lineWidth = 1.6;
                    context.beginPath();
                    context.moveTo(x - w * rocket.drift * 0.02, y + 13 + (1 - age) * 25);
                    context.lineTo(x, y);
                    context.stroke();
                    return true;
                }
                if (age > 1.35) return false;
                const total = narrow ? 23 : 32;
                const rotation = random(0, Math.PI * 2);
                const bend = random(-0.2, 0.2);
                const scale = Math.min(w, h) * rocket.size;
                for (let j = 0; j < total; j++) {
                    const angle = rotation + j * ((Math.PI * 2) / total) + random(-0.054, 0.054);
                    sparks.push({
                        x: rocket.x,
                        y: rocket.y,
                        dx: Math.cos(angle),
                        dy: Math.sin(angle),
                        reach: scale * random(0.24, narrow ? 0.54 : 0.49),
                        birth: t,
                        life: random(2.05, 2.8),
                        bend: bend + random(-0.07, 0.07),
                        color: rocket.palette[j % rocket.palette.length],
                        width: Math.max(0.8, scale * random(0.0018, 0.0062)),
                        glint: j % 4 === 0,
                        phase: random(0, 6),
                    });
                }
                return false;
            });
            sparks = sparks.filter((p) => {
                const a = t - p.birth;
                if (a >= p.life) return false;
                const u = a / p.life;
                const grow = 1 - (1 - u) ** 2.35;
                const reach = p.reach * grow;
                const inner = 0.05 + 0.73 * u ** 1.6;
                const x = p.x * w;
                const y = p.y * h;
                const curve = (r: number) => ({
                    x: x + p.dx * reach * r - p.dy * p.bend * reach * r * r,
                    y: y + p.dy * reach * r + (p.dx * p.bend * reach + 24 * a * a) * r * r,
                });
                const root = curve(inner);
                const mid = curve(0.73 + 0.16 * u);
                const tip = curve(1);
                const girth = p.width * Math.min(1, a * 5) * (1 - 0.56 * u);
                const nx = -p.dy * girth;
                const ny = p.dx * girth;
                const fade = Math.min(1, a * 9) * (1 - u ** 1.55);
                context.fillStyle = p.color;
                context.globalAlpha = fade * 0.92;
                context.beginPath();
                context.moveTo(root.x, root.y);
                context.quadraticCurveTo(mid.x + nx, mid.y + ny, tip.x, tip.y);
                context.quadraticCurveTo(mid.x - nx, mid.y - ny, root.x, root.y);
                context.fill();
                if (p.glint && u > 0.24) {
                    const glint = curve(1.12 + 0.13 * u);
                    const sz =
                        Math.max(1.1, p.width * 0.88) *
                        (0.66 + 0.66 * Math.sin(17 * a + p.phase) ** 2);
                    context.globalAlpha = fade * 0.78;
                    context.beginPath();
                    context.moveTo(glint.x - sz * 2.4, glint.y);
                    context.quadraticCurveTo(glint.x, glint.y - sz * 0.38, glint.x, glint.y - sz * 2.4);
                    context.quadraticCurveTo(glint.x + sz * 0.38, glint.y, glint.x + sz * 2.4, glint.y);
                    context.quadraticCurveTo(glint.x, glint.y + sz * 0.38, glint.x, glint.y + sz * 2.4);
                    context.quadraticCurveTo(glint.x - sz * 0.38, glint.y, glint.x - sz * 2.4, glint.y);
                    context.fill();
                }
                return true;
            });
            context.globalAlpha = 1;
            frame = requestAnimationFrame(draw);
        }
        frame = requestAnimationFrame(draw);
    }

    function startHighlights(theme: CelebrationThemeId, colors: readonly string[]): void {
        if (!ctx) return;
        const context = ctx;
        const narrow = window.innerWidth < 600;
        const scale = Math.min(window.devicePixelRatio || 1, 2);
        let w = 0;
        let h = 0;

        function resize(): void {
            w = canvas.clientWidth;
            h = canvas.clientHeight;
            canvas.width = Math.round(w * scale);
            canvas.height = Math.round(h * scale);
            context.setTransform(scale, 0, 0, scale, 0, 0);
        }

        resize();
        const random = (a: number, b: number) => a + Math.random() * (b - a);
        const pickColor = () => colors[Math.floor(Math.random() * colors.length)];
        const bits: Bit[] = [];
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
                color: pickColor(),
                life: random(1.8, 3.1),
            });
        }

        const begun = performance.now();
        function draw(time: number): void {
            if (!canDraw()) return;
            if (canvas.clientWidth !== w || canvas.clientHeight !== h) resize();
            const t = (time - begun) / 1000;
            context.clearRect(0, 0, w, h);
            if (t > 5.3) return;
            for (const p of bits) {
                const a = t - p.birth;
                if (a < 0 || a >= p.life) continue;
                context.globalAlpha =
                    Math.min(1, a * 7, (p.life - a) * 1.4) * (theme === "anniversary" ? 0.62 : 1);
                context.fillStyle = p.color;
                if (theme === "birthday") {
                    const x = (p.side === 1 ? -0.03 : 1.03) * w + p.side * p.vx * a;
                    context.save();
                    context.translate(x, h * 0.53 + p.vy * a + 77 * a * a);
                    context.rotate(p.angle + a * 4 * p.side);
                    context.fillRect(0, 0, p.size, 2 + p.size * 0.5);
                    context.restore();
                } else {
                    const x = (p.side === -1 ? 1 - p.x : p.x) * w + Math.sin(p.angle + a) * p.spread;
                    const y = h * p.y - a * p.spread;
                    context.beginPath();
                    context.arc(x, y, p.size * 0.64, 0, 2 * Math.PI);
                    context.fill();
                }
            }
            context.globalAlpha = 1;
            frame = requestAnimationFrame(draw);
        }
        frame = requestAnimationFrame(draw);
    }

    function stop(): void {
        cancelAnimationFrame(frame);
        if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    return {
        available: !!ctx,
        stop,
        startFireworks,
        startHighlights,
    };
}
