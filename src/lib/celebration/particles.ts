import type { ParticleLayerConfig } from "./themes";

export interface ParticlesEngine {
    available: boolean;
    stop: () => void;
    start: (layers: readonly ParticleLayerConfig[]) => void;
}

interface LayerRunner {
    draw: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number, dt: number) => boolean;
}

const random = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];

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

function createFireworksRunner(
    palettes: readonly (readonly string[])[],
    density: "normal" | "festive" = "normal",
): LayerRunner {
    let rockets: Rocket[] = [];
    let sparks: Spark[] = [];
    let next = 0;
    let wave = 0;

    return {
        draw(ctx, w, h, t) {
            const narrow = w < 600;
            if (t >= next) {
                const baseCount =
                    wave % 4 === 0 ? (narrow ? 3 : 4) : narrow ? 2 : density === "festive" ? 4 : 3;
                for (let j = 0; j < baseCount; j++) {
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
                next = t + random(density === "festive" ? 1.15 : 1.33, density === "festive" ? 1.6 : 1.8);
            }

            rockets = rockets.filter((rocket) => {
                const age = (t - rocket.birth) / rocket.span;
                if (age < 0) return true;
                if (age < 1) {
                    const y = h * (rocket.y + (1 - rocket.y) * (1 - age) ** 2);
                    const x = w * (rocket.x + rocket.drift * (1 - age));
                    ctx.strokeStyle = rocket.palette[1];
                    ctx.globalAlpha = 0.8;
                    ctx.lineWidth = 1.6;
                    ctx.beginPath();
                    ctx.moveTo(x - w * rocket.drift * 0.02, y + 13 + (1 - age) * 25);
                    ctx.lineTo(x, y);
                    ctx.stroke();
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
                ctx.fillStyle = p.color;
                ctx.globalAlpha = fade * 0.92;
                ctx.beginPath();
                ctx.moveTo(root.x, root.y);
                ctx.quadraticCurveTo(mid.x + nx, mid.y + ny, tip.x, tip.y);
                ctx.quadraticCurveTo(mid.x - nx, mid.y - ny, root.x, root.y);
                ctx.fill();
                if (p.glint && u > 0.24) {
                    const glint = curve(1.12 + 0.13 * u);
                    const sz =
                        Math.max(1.1, p.width * 0.88) *
                        (0.66 + 0.66 * Math.sin(17 * a + p.phase) ** 2);
                    ctx.globalAlpha = fade * 0.78;
                    ctx.beginPath();
                    ctx.moveTo(glint.x - sz * 2.4, glint.y);
                    ctx.quadraticCurveTo(glint.x, glint.y - sz * 0.38, glint.x, glint.y - sz * 2.4);
                    ctx.quadraticCurveTo(glint.x + sz * 0.38, glint.y, glint.x + sz * 2.4, glint.y);
                    ctx.quadraticCurveTo(glint.x, glint.y + sz * 0.38, glint.x, glint.y + sz * 2.4);
                    ctx.quadraticCurveTo(glint.x - sz * 0.38, glint.y, glint.x - sz * 2.4, glint.y);
                    ctx.fill();
                }
                return true;
            });

            return true;
        },
    };
}

interface Petal {
    x: number;
    y: number;
    size: number;
    vy: number;
    vx: number;
    swayAmp: number;
    swayFreq: number;
    phase: number;
    rot: number;
    vrot: number;
    tumbleFreq: number;
    color: string;
    alpha: number;
}

function createPetalsRunner(
    colors: readonly string[],
    shape: "blossom" | "rose" | "lotus" | "leaf",
    baseCount = 44,
): LayerRunner {
    let items: Petal[] | null = null;

    function init(w: number, h: number): Petal[] {
        const count = w < 600 ? Math.round(baseCount * 0.6) : baseCount;
        return Array.from({ length: count }, () => ({
            x: random(0, Math.max(w, 1)),
            y: random(-h * 0.2, Math.max(h, 1)),
            size: random(shape === "blossom" ? 5.5 : 6, shape === "lotus" ? 13 : 11),
            vy: random(26, 62),
            vx: random(-14, 18),
            swayAmp: random(16, 42),
            swayFreq: random(0.8, 1.8),
            phase: random(0, Math.PI * 2),
            rot: random(0, Math.PI * 2),
            vrot: random(-1.6, 1.6),
            tumbleFreq: random(1.1, 2.5),
            color: pick(colors),
            alpha: random(0.55, 0.92),
        }));
    }

    return {
        draw(ctx, w, h, t, dt) {
            if (!items) items = init(w, h);
            for (const p of items) {
                p.y += p.vy * dt;
                p.x += (p.vx + Math.sin(t * p.swayFreq + p.phase) * p.swayAmp) * dt;
                p.rot += p.vrot * dt;

                if (p.y > h + 24) {
                    p.y = -20;
                    p.x = random(0, w);
                }
                if (p.x < -30) p.x = w + 24;
                if (p.x > w + 30) p.x = -24;

                const tumble = 0.45 + 0.55 * Math.abs(Math.cos(t * p.tumbleFreq + p.phase));
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rot);
                ctx.scale(1, tumble);
                ctx.globalAlpha = p.alpha;
                ctx.fillStyle = p.color;

                if (shape === "blossom") {
                    const r = p.size * 0.46;
                    for (let k = 0; k < 5; k++) {
                        const a = (k * Math.PI * 2) / 5;
                        ctx.beginPath();
                        ctx.ellipse(
                            Math.cos(a) * r * 0.9,
                            Math.sin(a) * r * 0.9,
                            r * 0.72,
                            r * 0.48,
                            a,
                            0,
                            Math.PI * 2,
                        );
                        ctx.fill();
                    }
                    ctx.fillStyle = "#fff3b0";
                    ctx.beginPath();
                    ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
                    ctx.fill();
                } else if (shape === "lotus") {
                    const s = p.size;
                    ctx.beginPath();
                    ctx.moveTo(0, -s);
                    ctx.quadraticCurveTo(s * 0.65, -s * 0.1, 0, s * 0.9);
                    ctx.quadraticCurveTo(-s * 0.65, -s * 0.1, 0, -s);
                    ctx.fill();
                } else if (shape === "leaf") {
                    const s = p.size;
                    ctx.beginPath();
                    ctx.moveTo(0, -s);
                    ctx.bezierCurveTo(s * 0.55, -s * 0.4, s * 0.45, s * 0.5, 0, s);
                    ctx.bezierCurveTo(-s * 0.45, s * 0.5, -s * 0.55, -s * 0.4, 0, -s);
                    ctx.fill();
                } else {
                    const s = p.size;
                    ctx.beginPath();
                    ctx.moveTo(0, -s * 0.7);
                    ctx.bezierCurveTo(s * 0.9, -s, s * 0.95, s * 0.45, 0, s * 0.85);
                    ctx.bezierCurveTo(-s * 0.95, s * 0.45, -s * 0.9, -s, 0, -s * 0.7);
                    ctx.fill();
                }
                ctx.restore();
            }
            return true;
        },
    };
}

interface Lantern {
    x: number;
    y: number;
    size: number;
    vy: number;
    swayAmp: number;
    swayFreq: number;
    phase: number;
    color: string;
    alpha: number;
}

function createLanternsRunner(colors: readonly string[], baseCount = 24): LayerRunner {
    let items: Lantern[] | null = null;

    function init(w: number, h: number): Lantern[] {
        const count = w < 600 ? Math.round(baseCount * 0.62) : baseCount;
        return Array.from({ length: count }, () => ({
            x: random(0.04, 0.96) * Math.max(w, 1),
            y: random(0, Math.max(h, 1)),
            size: random(11, 23),
            vy: random(16, 36),
            swayAmp: random(8, 22),
            swayFreq: random(0.6, 1.3),
            phase: random(0, Math.PI * 2),
            color: pick(colors),
            alpha: random(0.55, 0.92),
        }));
    }

    return {
        draw(ctx, w, h, t, dt) {
            if (!items) items = init(w, h);
            for (const l of items) {
                l.y -= l.vy * dt;
                const x = l.x + Math.sin(t * l.swayFreq + l.phase) * l.swayAmp;
                if (l.y < -l.size * 3) {
                    l.y = h + l.size * 2;
                    l.x = random(0.04, 0.96) * w;
                }

                const pulse = 0.88 + 0.12 * Math.sin(t * 2.6 + l.phase);
                ctx.save();
                ctx.translate(x, l.y);

                // Warm outer glow
                ctx.globalAlpha = l.alpha * 0.22 * pulse;
                ctx.fillStyle = "#ffcf70";
                ctx.beginPath();
                ctx.arc(0, 0, l.size * 1.45, 0, Math.PI * 2);
                ctx.fill();

                // Lantern body
                ctx.globalAlpha = l.alpha * pulse;
                ctx.fillStyle = l.color;
                ctx.beginPath();
                ctx.ellipse(0, 0, l.size * 0.68, l.size * 0.92, 0, 0, Math.PI * 2);
                ctx.fill();

                // Inner warm flame core
                ctx.globalAlpha = l.alpha * 0.85;
                ctx.fillStyle = "#fff6cc";
                ctx.beginPath();
                ctx.ellipse(0, l.size * 0.12, l.size * 0.28, l.size * 0.42, 0, 0, Math.PI * 2);
                ctx.fill();

                // Top cap & bottom tassel
                ctx.fillStyle = "#5c2414";
                ctx.fillRect(-l.size * 0.3, -l.size * 0.96, l.size * 0.6, l.size * 0.16);
                ctx.strokeStyle = "#ffd166";
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(0, l.size * 0.92);
                ctx.lineTo(0, l.size * 1.38);
                ctx.stroke();

                ctx.restore();
            }
            return true;
        },
    };
}

interface Balloon {
    x: number;
    y: number;
    size: number;
    vy: number;
    swayAmp: number;
    swayFreq: number;
    phase: number;
    color: string;
    isStar: boolean;
}

function createBalloonsRunner(colors: readonly string[], baseCount = 28): LayerRunner {
    let items: Balloon[] | null = null;

    function init(w: number, h: number): Balloon[] {
        const count = w < 600 ? Math.round(baseCount * 0.65) : baseCount;
        return Array.from({ length: count }, (_, idx) => ({
            x: random(0.04, 0.96) * Math.max(w, 1),
            y: random(0, Math.max(h, 1)),
            size: idx % 3 === 0 ? random(5, 9) : random(13, 24),
            vy: random(22, 52),
            swayAmp: random(10, 26),
            swayFreq: random(0.8, 1.7),
            phase: random(0, Math.PI * 2),
            color: pick(colors),
            isStar: idx % 3 === 0,
        }));
    }

    return {
        draw(ctx, w, h, t, dt) {
            if (!items) items = init(w, h);
            for (const b of items) {
                b.y -= b.vy * dt;
                const x = b.x + Math.sin(t * b.swayFreq + b.phase) * b.swayAmp;
                if (b.y < -b.size * 3.5) {
                    b.y = h + b.size * 2.5;
                    b.x = random(0.04, 0.96) * w;
                }

                ctx.save();
                ctx.translate(x, b.y);
                if (b.isStar) {
                    ctx.rotate(t * 0.9 + b.phase);
                    ctx.globalAlpha = 0.65 + 0.3 * Math.sin(t * 3 + b.phase);
                    ctx.fillStyle = b.color;
                    ctx.beginPath();
                    for (let i = 0; i < 10; i++) {
                        const r = i % 2 === 0 ? b.size : b.size * 0.44;
                        const a = (i * Math.PI) / 5 - Math.PI / 2;
                        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
                        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
                    }
                    ctx.closePath();
                    ctx.fill();
                } else {
                    ctx.globalAlpha = 0.82;
                    ctx.fillStyle = b.color;
                    ctx.beginPath();
                    ctx.ellipse(0, 0, b.size * 0.78, b.size, 0, 0, Math.PI * 2);
                    ctx.fill();

                    // Highlight
                    ctx.globalAlpha = 0.35;
                    ctx.fillStyle = "#ffffff";
                    ctx.beginPath();
                    ctx.ellipse(
                        -b.size * 0.24,
                        -b.size * 0.32,
                        b.size * 0.16,
                        b.size * 0.32,
                        -0.3,
                        0,
                        Math.PI * 2,
                    );
                    ctx.fill();

                    // Waving string
                    ctx.globalAlpha = 0.45;
                    ctx.strokeStyle = "#fff4f3";
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(0, b.size);
                    ctx.quadraticCurveTo(
                        Math.sin(t * 2 + b.phase) * 7,
                        b.size + 14,
                        0,
                        b.size + 28,
                    );
                    ctx.stroke();
                }
                ctx.restore();
            }
            return true;
        },
    };
}

interface Snowflake {
    x: number;
    y: number;
    r: number;
    vy: number;
    vx: number;
    swayAmp: number;
    swayFreq: number;
    phase: number;
    color: string;
    alpha: number;
    crystal: boolean;
}

function createSnowRunner(colors: readonly string[], baseCount = 74): LayerRunner {
    let items: Snowflake[] | null = null;

    function init(w: number, h: number): Snowflake[] {
        const count = w < 600 ? Math.round(baseCount * 0.62) : baseCount;
        return Array.from({ length: count }, (_, idx) => {
            const near = idx % 3 === 0;
            return {
                x: random(0, Math.max(w, 1)),
                y: random(0, Math.max(h, 1)),
                r: near ? random(2.8, 5.2) : random(1.2, 2.6),
                vy: near ? random(38, 68) : random(18, 36),
                vx: random(-8, 12),
                swayAmp: random(10, 26),
                swayFreq: random(0.6, 1.5),
                phase: random(0, Math.PI * 2),
                color: pick(colors),
                alpha: near ? random(0.7, 0.95) : random(0.35, 0.65),
                crystal: near && idx % 6 === 0,
            };
        });
    }

    return {
        draw(ctx, w, h, t, dt) {
            if (!items) items = init(w, h);
            for (const f of items) {
                f.y += f.vy * dt;
                f.x += (f.vx + Math.sin(t * f.swayFreq + f.phase) * f.swayAmp) * dt;
                if (f.y > h + 10) {
                    f.y = -10;
                    f.x = random(0, w);
                }
                if (f.x < -12) f.x = w + 10;
                if (f.x > w + 12) f.x = -10;

                ctx.globalAlpha = f.alpha;
                if (f.crystal) {
                    ctx.save();
                    ctx.translate(f.x, f.y);
                    ctx.rotate(t * 0.5 + f.phase);
                    ctx.strokeStyle = f.color;
                    ctx.lineWidth = 1.1;
                    for (let k = 0; k < 3; k++) {
                        const a = (k * Math.PI) / 3;
                        ctx.beginPath();
                        ctx.moveTo(-Math.cos(a) * f.r * 1.4, -Math.sin(a) * f.r * 1.4);
                        ctx.lineTo(Math.cos(a) * f.r * 1.4, Math.sin(a) * f.r * 1.4);
                        ctx.stroke();
                    }
                    ctx.restore();
                } else {
                    ctx.fillStyle = f.color;
                    ctx.beginPath();
                    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            return true;
        },
    };
}

interface Ember {
    x: number;
    y: number;
    r: number;
    vy: number;
    swayAmp: number;
    swayFreq: number;
    phase: number;
    color: string;
    alpha: number;
}

function createEmbersRunner(colors: readonly string[], baseCount = 46): LayerRunner {
    let items: Ember[] | null = null;

    function init(w: number, h: number): Ember[] {
        const count = w < 600 ? Math.round(baseCount * 0.65) : baseCount;
        return Array.from({ length: count }, () => ({
            x: random(0, Math.max(w, 1)),
            y: random(0, Math.max(h, 1)),
            r: random(1.4, 4.2),
            vy: random(10, 28),
            swayAmp: random(8, 22),
            swayFreq: random(0.5, 1.3),
            phase: random(0, Math.PI * 2),
            color: pick(colors),
            alpha: random(0.35, 0.85),
        }));
    }

    return {
        draw(ctx, w, h, t, dt) {
            if (!items) items = init(w, h);
            for (const e of items) {
                e.y -= e.vy * dt;
                const x = e.x + Math.sin(t * e.swayFreq + e.phase) * e.swayAmp;
                if (e.y < -16) {
                    e.y = h + 16;
                    e.x = random(0, w);
                }
                const pulse = 0.5 + 0.5 * Math.sin(t * 2.4 + e.phase);
                ctx.globalAlpha = e.alpha * (0.55 + 0.45 * pulse);
                ctx.fillStyle = e.color;
                ctx.beginPath();
                ctx.arc(x, e.y, e.r, 0, Math.PI * 2);
                ctx.fill();
            }
            return true;
        },
    };
}

interface HighlightBit {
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

function createHighlightsRunner(
    mode: "confetti" | "bokeh",
    colors: readonly string[],
): LayerRunner {
    let bits: HighlightBit[] | null = null;

    function init(w: number): HighlightBit[] {
        const narrow = w < 600;
        const result: HighlightBit[] = [];
        for (let j = 0; j < (narrow ? 57 : 103); j++) {
            const side = j % 2 ? -1 : 1;
            result.push({
                birth: random(0.18, 2.1),
                side,
                x: random(0.05, 0.3),
                y: random(0.29, 0.88),
                vx: random(75, 210),
                vy: random(-200, -85),
                spread: random(10, 44),
                size: random(2, 7),
                angle: random(0, 7),
                color: pick(colors),
                life: random(1.8, 3.1),
            });
        }
        return result;
    }

    return {
        draw(ctx, w, h, t) {
            if (!bits) bits = init(w);
            if (t > 5.3) return false;
            for (const p of bits) {
                const a = t - p.birth;
                if (a < 0 || a >= p.life) continue;
                ctx.globalAlpha =
                    Math.min(1, a * 7, (p.life - a) * 1.4) * (mode === "bokeh" ? 0.62 : 1);
                ctx.fillStyle = p.color;
                if (mode === "confetti") {
                    const x = (p.side === 1 ? -0.03 : 1.03) * w + p.side * p.vx * a;
                    ctx.save();
                    ctx.translate(x, h * 0.53 + p.vy * a + 77 * a * a);
                    ctx.rotate(p.angle + a * 4 * p.side);
                    ctx.fillRect(0, 0, p.size, 2 + p.size * 0.5);
                    ctx.restore();
                } else {
                    const x =
                        (p.side === -1 ? 1 - p.x : p.x) * w + Math.sin(p.angle + a) * p.spread;
                    const y = h * p.y - a * p.spread;
                    ctx.beginPath();
                    ctx.arc(x, y, p.size * 0.64, 0, 2 * Math.PI);
                    ctx.fill();
                }
            }
            return true;
        },
    };
}

function buildRunner(layer: ParticleLayerConfig): LayerRunner {
    switch (layer.mode) {
        case "fireworks":
            return createFireworksRunner(layer.palettes, layer.density);
        case "petals":
            return createPetalsRunner(layer.colors, layer.shape, layer.count);
        case "lanterns":
            return createLanternsRunner(layer.colors, layer.count);
        case "balloons":
            return createBalloonsRunner(layer.colors, layer.count);
        case "snow":
            return createSnowRunner(layer.colors, layer.count);
        case "embers":
            return createEmbersRunner(layer.colors, layer.count);
        case "confetti":
            return createHighlightsRunner("confetti", layer.colors);
        case "bokeh":
            return createHighlightsRunner("bokeh", layer.colors);
    }
}

export function createParticlesEngine(
    canvas: HTMLCanvasElement,
    canDraw: () => boolean,
): ParticlesEngine {
    const ctx = canvas.getContext("2d");
    let frame = 0;

    function stop(): void {
        cancelAnimationFrame(frame);
        frame = 0;
        if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    function start(layers: readonly ParticleLayerConfig[]): void {
        stop();
        if (!ctx || layers.length === 0) return;

        const context = ctx;
        const runners = layers.map(buildRunner);
        let w = 0;
        let h = 0;
        const begun = performance.now();
        let lastTime = begun;

        function resize(): void {
            w = canvas.clientWidth;
            h = canvas.clientHeight;
            const scale = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.round(w * scale);
            canvas.height = Math.round(h * scale);
            context.setTransform(scale, 0, 0, scale, 0, 0);
        }

        resize();

        function draw(time: number): void {
            if (!canDraw()) return;
            if (canvas.clientWidth !== w || canvas.clientHeight !== h) {
                resize();
            }
            const t = (time - begun) / 1000;
            const dt = Math.min(0.05, Math.max(0.001, (time - lastTime) / 1000));
            lastTime = time;

            context.clearRect(0, 0, w, h);
            let anyAlive = false;
            for (const runner of runners) {
                if (runner.draw(context, w, h, t, dt)) {
                    anyAlive = true;
                }
                context.globalAlpha = 1;
            }
            if (anyAlive) {
                frame = requestAnimationFrame(draw);
            }
        }

        frame = requestAnimationFrame(draw);
    }

    return {
        available: !!ctx,
        stop,
        start,
    };
}
