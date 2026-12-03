// Pure color parsing, WCAG 2.1 contrast calculation, and inline-CSS analysis
// utilities for dark-mode incoming HTML email readability.
// Zero external dependencies so this module can be tested both in Odoo Hoot
// and standalone Node.js test suites.

export const DEFAULT_DARK_SURFACE = Object.freeze({ r: 38, g: 42, b: 54, a: 1 });

export const DEFAULT_EMAIL_PALETTE = Object.freeze({
    surface: DEFAULT_DARK_SURFACE,
    text: "#e6eaf0",
    textMuted: "#b4bcc8",
    link: "#7cc4fa",
    linkHover: "#a8d5ff",
    linkVisited: "#c4b5fd",
    border: "#4d5260",
    codeBg: "#393e4a",
    quoteBorder: "rgba(1, 126, 132, 0.55)",
    ellipsisBg: "#444957",
    ellipsisBgHover: "#545a6b",
});

// Common CSS named colors plus Microsoft Outlook / Word system keywords.
const NAMED_COLORS = Object.freeze({
    transparent: [0, 0, 0, 0],
    // Outlook / MS Word HTML email legacy system keywords
    windowtext: [0, 0, 0, 1],
    canvastext: [0, 0, 0, 1],
    buttontext: [0, 0, 0, 1],
    captiontext: [0, 0, 0, 1],
    infotext: [0, 0, 0, 1],
    menutext: [0, 0, 0, 1],
    window: [255, 255, 255, 1],
    canvas: [255, 255, 255, 1],
    // Standard CSS named colors commonly emitted by mail clients
    black: [0, 0, 0, 1],
    white: [255, 255, 255, 1],
    gray: [128, 128, 128, 1],
    grey: [128, 128, 128, 1],
    dimgray: [105, 105, 105, 1],
    dimgrey: [105, 105, 105, 1],
    darkgray: [169, 169, 169, 1],
    darkgrey: [169, 169, 169, 1],
    silver: [192, 192, 192, 1],
    lightgray: [211, 211, 211, 1],
    lightgrey: [211, 211, 211, 1],
    gainsboro: [220, 220, 220, 1],
    whitesmoke: [245, 245, 245, 1],
    snow: [255, 250, 250, 1],
    ivory: [255, 255, 240, 1],
    floralwhite: [255, 250, 240, 1],
    ghostwhite: [248, 248, 255, 1],
    aliceblue: [240, 248, 255, 1],
    azure: [240, 255, 255, 1],
    mintcream: [245, 255, 250, 1],
    honeydew: [240, 255, 240, 1],
    seashell: [255, 245, 238, 1],
    beige: [245, 245, 220, 1],
    linen: [250, 240, 230, 1],
    oldlace: [253, 245, 230, 1],
    cornsilk: [255, 248, 220, 1],
    lightyellow: [255, 255, 224, 1],
    lemonchiffon: [255, 250, 205, 1],
    papayawhip: [255, 239, 213, 1],
    lavender: [230, 230, 250, 1],
    lavenderblush: [255, 240, 245, 1],
    mistyrose: [255, 228, 225, 1],
    antiquewhite: [250, 235, 215, 1],
    wheat: [245, 222, 179, 1],
    navy: [0, 0, 128, 1],
    darkblue: [0, 0, 139, 1],
    mediumblue: [0, 0, 205, 1],
    blue: [0, 0, 255, 1],
    midnightblue: [25, 25, 112, 1],
    darkslateblue: [72, 61, 139, 1],
    royalblue: [65, 105, 225, 1],
    steelblue: [70, 130, 180, 1],
    dodgerblue: [30, 144, 255, 1],
    deepskyblue: [0, 191, 255, 1],
    skyblue: [135, 206, 235, 1],
    lightblue: [173, 216, 230, 1],
    indigo: [75, 0, 130, 1],
    purple: [128, 0, 128, 1],
    darkmagenta: [139, 0, 139, 1],
    darkviolet: [148, 0, 211, 1],
    violet: [238, 130, 238, 1],
    maroon: [128, 0, 0, 1],
    darkred: [139, 0, 0, 1],
    firebrick: [178, 34, 34, 1],
    crimson: [220, 20, 60, 1],
    red: [255, 0, 0, 1],
    tomato: [255, 99, 71, 1],
    coral: [255, 127, 80, 1],
    salmon: [250, 128, 114, 1],
    pink: [255, 192, 203, 1],
    lightpink: [255, 182, 193, 1],
    darkgreen: [0, 100, 0, 1],
    green: [0, 128, 0, 1],
    forestgreen: [34, 139, 34, 1],
    seagreen: [46, 139, 87, 1],
    mediumseagreen: [60, 179, 113, 1],
    limegreen: [50, 205, 50, 1],
    lime: [0, 255, 0, 1],
    lightgreen: [144, 238, 144, 1],
    olive: [128, 128, 0, 1],
    darkolivegreen: [85, 107, 47, 1],
    darkslategray: [47, 79, 79, 1],
    darkslategrey: [47, 79, 79, 1],
    slategray: [112, 128, 144, 1],
    slategrey: [112, 128, 144, 1],
    teal: [0, 128, 128, 1],
    darkcyan: [0, 139, 139, 1],
    cyan: [0, 255, 255, 1],
    aqua: [0, 255, 255, 1],
    turquoise: [64, 224, 208, 1],
    saddlebrown: [139, 69, 19, 1],
    sienna: [160, 82, 45, 1],
    brown: [165, 42, 42, 1],
    chocolate: [210, 105, 30, 1],
    darkorange: [255, 140, 0, 1],
    orange: [255, 165, 0, 1],
    gold: [255, 215, 0, 1],
    yellow: [255, 255, 0, 1],
    magenta: [255, 0, 255, 1],
    fuchsia: [255, 0, 255, 1],
});

const IGNORED_KEYWORDS = new Set(["inherit", "initial", "unset", "revert", "currentcolor", "none", "auto"]);

function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

function parseRgbChannel(token) {
    const trimmed = token.trim();
    if (trimmed.endsWith("%")) {
        const pct = parseFloat(trimmed.slice(0, -1));
        return Number.isFinite(pct) ? clamp(Math.round((pct / 100) * 255), 0, 255) : null;
    }
    const num = parseFloat(trimmed);
    return Number.isFinite(num) ? clamp(Math.round(num), 0, 255) : null;
}

function parseAlpha(token) {
    if (token === undefined || token === null) {
        return 1;
    }
    const trimmed = token.trim();
    if (trimmed.endsWith("%")) {
        const pct = parseFloat(trimmed.slice(0, -1));
        return Number.isFinite(pct) ? clamp(pct / 100, 0, 1) : null;
    }
    const num = parseFloat(trimmed);
    return Number.isFinite(num) ? clamp(num, 0, 1) : null;
}

function parseHue(token) {
    const trimmed = token.trim().toLowerCase();
    let deg;
    if (trimmed.endsWith("deg")) {
        deg = parseFloat(trimmed.slice(0, -3));
    } else if (trimmed.endsWith("rad")) {
        deg = (parseFloat(trimmed.slice(0, -3)) * 180) / Math.PI;
    } else if (trimmed.endsWith("turn")) {
        deg = parseFloat(trimmed.slice(0, -4)) * 360;
    } else if (trimmed.endsWith("grad")) {
        deg = parseFloat(trimmed.slice(0, -4)) * 0.9;
    } else {
        deg = parseFloat(trimmed);
    }
    if (!Number.isFinite(deg)) {
        return null;
    }
    return ((deg % 360) + 360) % 360;
}

/**
 * Parse a CSS color string into `{ r, g, b, a }`.
 * Returns `null` for keywords like `inherit`, `currentColor`, CSS vars, or
 * unrecognized values.
 *
 * @param {string} rawValue
 * @param {Object} [options]
 * @param {boolean} [options.allowBareHex=false] Accept 3/6-digit hex without `#`
 *   (legacy HTML `color`/`bgcolor` attributes).
 * @returns {{ r: number, g: number, b: number, a: number } | null}
 */
export function parseCssColor(rawValue, { allowBareHex = false } = {}) {
    if (!rawValue || typeof rawValue !== "string") {
        return null;
    }
    const cleaned = rawValue.replace(/!important\s*$/i, "").trim().toLowerCase();
    if (!cleaned || IGNORED_KEYWORDS.has(cleaned) || cleaned.startsWith("var(")) {
        return null;
    }

    if (Object.prototype.hasOwnProperty.call(NAMED_COLORS, cleaned)) {
        const [r, g, b, a] = NAMED_COLORS[cleaned];
        return { r, g, b, a };
    }

    // Hex: #rgb, #rgba, #rrggbb, #rrggbbaa (or bare hex for legacy attributes)
    const hexMatch = allowBareHex
        ? cleaned.match(/^#?([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/)
        : cleaned.match(/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/);
    if (hexMatch) {
        const hex = hexMatch[1];
        if (hex.length === 3 || hex.length === 4) {
            const r = parseInt(hex[0] + hex[0], 16);
            const g = parseInt(hex[1] + hex[1], 16);
            const b = parseInt(hex[2] + hex[2], 16);
            const a = hex.length === 4 ? parseInt(hex[3] + hex[3], 16) / 255 : 1;
            return { r, g, b, a };
        }
        const r = parseInt(hex.slice(0, 2), 16);
        const g = parseInt(hex.slice(2, 4), 16);
        const b = parseInt(hex.slice(4, 6), 16);
        const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
        return { r, g, b, a };
    }

    // rgb() / rgba()
    const rgbMatch = cleaned.match(/^rgba?\(\s*([^)]+)\s*\)$/);
    if (rgbMatch) {
        const inner = rgbMatch[1].trim();
        let parts;
        let alphaToken;
        if (inner.includes(",")) {
            parts = inner.split(",").map((p) => p.trim());
            if (parts.length === 4) {
                alphaToken = parts[3];
            } else if (parts.length !== 3) {
                return null;
            }
        } else {
            const slashSplit = inner.split("/");
            if (slashSplit.length > 2) {
                return null;
            }
            parts = slashSplit[0].trim().split(/\s+/);
            if (parts.length !== 3) {
                return null;
            }
            if (slashSplit.length === 2) {
                alphaToken = slashSplit[1].trim();
            }
        }
        const r = parseRgbChannel(parts[0]);
        const g = parseRgbChannel(parts[1]);
        const b = parseRgbChannel(parts[2]);
        const a = parseAlpha(alphaToken);
        if (r === null || g === null || b === null || a === null) {
            return null;
        }
        return { r, g, b, a };
    }

    // hsl() / hsla()
    const hslMatch = cleaned.match(/^hsla?\(\s*([^)]+)\s*\)$/);
    if (hslMatch) {
        const inner = hslMatch[1].trim();
        let parts;
        let alphaToken;
        if (inner.includes(",")) {
            parts = inner.split(",").map((p) => p.trim());
            if (parts.length === 4) {
                alphaToken = parts[3];
            } else if (parts.length !== 3) {
                return null;
            }
        } else {
            const slashSplit = inner.split("/");
            if (slashSplit.length > 2) {
                return null;
            }
            parts = slashSplit[0].trim().split(/\s+/);
            if (parts.length !== 3) {
                return null;
            }
            if (slashSplit.length === 2) {
                alphaToken = slashSplit[1].trim();
            }
        }
        const h = parseHue(parts[0]);
        if (!parts[1].endsWith("%") || !parts[2].endsWith("%")) {
            return null;
        }
        const s = clamp(parseFloat(parts[1].slice(0, -1)) / 100, 0, 1);
        const l = clamp(parseFloat(parts[2].slice(0, -1)) / 100, 0, 1);
        const a = parseAlpha(alphaToken);
        if (h === null || !Number.isFinite(s) || !Number.isFinite(l) || a === null) {
            return null;
        }
        const { r, g, b } = hslToRgb(h, s, l);
        return { r, g, b, a };
    }

    return null;
}

/**
 * Compute WCAG 2.1 relative luminance for an sRGB triple (0..255).
 */
export function relativeLuminance(r, g, b) {
    const linearize = (channel) => {
        const s = channel / 255;
        return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

/**
 * Compute WCAG 2.1 contrast ratio between two luminance values (1..21).
 */
export function contrastRatio(lum1, lum2) {
    const lighter = Math.max(lum1, lum2);
    const darker = Math.min(lum1, lum2);
    return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Alpha-composite `fg` over opaque `bg`.
 */
export function compositeOver(fg, bg = DEFAULT_DARK_SURFACE) {
    const alpha = clamp(fg.a ?? 1, 0, 1);
    return {
        r: Math.round(fg.r * alpha + bg.r * (1 - alpha)),
        g: Math.round(fg.g * alpha + bg.g * (1 - alpha)),
        b: Math.round(fg.b * alpha + bg.b * (1 - alpha)),
        a: 1,
    };
}

export function rgbToHsl(r, g, b) {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const delta = max - min;
    const l = (max + min) / 2;

    if (delta === 0) {
        return { h: 0, s: 0, l };
    }

    const s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    let h;
    if (max === rn) {
        h = (gn - bn) / delta + (gn < bn ? 6 : 0);
    } else if (max === gn) {
        h = (bn - rn) / delta + 2;
    } else {
        h = (rn - gn) / delta + 4;
    }
    return { h: (h * 60) % 360, s, l };
}

export function hslToRgb(h, s, l) {
    const hue = ((h % 360) + 360) % 360;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
    const m = l - c / 2;

    let rn = 0;
    let gn = 0;
    let bn = 0;
    if (hue < 60) {
        [rn, gn, bn] = [c, x, 0];
    } else if (hue < 120) {
        [rn, gn, bn] = [x, c, 0];
    } else if (hue < 180) {
        [rn, gn, bn] = [0, c, x];
    } else if (hue < 240) {
        [rn, gn, bn] = [0, x, c];
    } else if (hue < 300) {
        [rn, gn, bn] = [x, 0, c];
    } else {
        [rn, gn, bn] = [c, 0, x];
    }

    return {
        r: Math.round((rn + m) * 255),
        g: Math.round((gn + m) * 255),
        b: Math.round((bn + m) * 255),
    };
}

export function rgbToHex(r, g, b) {
    const toHex = (n) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, "0");
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Decide whether an incoming email element's background color is unsuitable
 * for dark mode (e.g., white, off-white, pale pastel) and compute a harmonious
 * dark-mode replacement.
 *
 * Returns `null` when the original background is already dark/medium and should
 * be preserved (for example a dark blue CTA button).
 *
 * @param {{ r: number, g: number, b: number, a: number }} bgColor
 * @param {Object} [options]
 * @param {{ r: number, g: number, b: number, a: number }} [options.surface]
 * @param {boolean} [options.isInlineHighlight=false]
 * @returns {{ cssValue: string, effectiveBg: { r: number, g: number, b: number, a: number } } | null}
 */
export function adaptEmailBackgroundColor(
    bgColor,
    { surface = DEFAULT_DARK_SURFACE, isInlineHighlight = false } = {}
) {
    if (!bgColor || bgColor.a < 0.05) {
        return null;
    }

    const blended = compositeOver(bgColor, surface);
    const lum = relativeLuminance(blended.r, blended.g, blended.b);

    // Keep dark or medium-dark backgrounds (e.g., CTA buttons, dark headers)
    if (lum <= 0.35) {
        return null;
    }

    const { h, s } = rgbToHsl(bgColor.r, bgColor.g, bgColor.b);

    // Saturated inline text highlight (e.g. yellow <span style="background:#ff0">)
    if (isInlineHighlight && s >= 0.35) {
        const sat = Math.round(Math.min(s, 0.75) * 100);
        const hue = Math.round(h);
        const rgb = hslToRgb(hue, sat / 100, 0.55);
        return {
            cssValue: `hsla(${hue}, ${sat}%, 55%, 0.24)`,
            effectiveBg: compositeOver({ ...rgb, a: 0.24 }, surface),
        };
    }

    // Tinted info/warning/success callout box (e.g. light blue/amber/green banner)
    if (s >= 0.25) {
        const sat = Math.round(Math.min(s, 0.55) * 100);
        const hue = Math.round(h);
        const rgb = hslToRgb(hue, sat / 100, 0.42);
        return {
            cssValue: `hsla(${hue}, ${sat}%, 42%, 0.18)`,
            effectiveBg: compositeOver({ ...rgb, a: 0.18 }, surface),
        };
    }

    // Neutral white / off-white / light-gray background -> transparent
    return {
        cssValue: "transparent",
        effectiveBg: surface,
    };
}

/**
 * Decide whether an incoming email element's foreground text color has
 * sufficient WCAG AA contrast against its effective dark-mode background.
 *
 * Returns `null` if the original color is already accessible and should stay
 * unchanged; otherwise returns an accessible replacement CSS color string.
 *
 * @param {{ r: number, g: number, b: number, a: number }} fgColor
 * @param {{ r: number, g: number, b: number, a: number }} [effectiveBg]
 * @param {Object} [options]
 * @param {boolean} [options.isLink=false]
 * @param {Object} [options.palette]
 * @returns {string | null}
 */
export function adaptEmailTextColor(
    fgColor,
    effectiveBg = DEFAULT_DARK_SURFACE,
    { isLink = false, palette = DEFAULT_EMAIL_PALETTE } = {}
) {
    if (!fgColor || fgColor.a < 0.05) {
        return null;
    }

    const bgOpaque = effectiveBg.a < 1 ? compositeOver(effectiveBg, palette.surface) : effectiveBg;
    const fgOpaque = compositeOver(fgColor, bgOpaque);

    const lumBg = relativeLuminance(bgOpaque.r, bgOpaque.g, bgOpaque.b);
    const lumFg = relativeLuminance(fgOpaque.r, fgOpaque.g, fgOpaque.b);
    const ratio = contrastRatio(lumFg, lumBg);

    if (isLink) {
        // Keep links that already achieve WCAG AA (e.g. white text on blue CTA)
        if (ratio >= 4.5) {
            return null;
        }
        return lumBg < 0.2 ? palette.link : "#1d4ed8";
    }

    if (ratio >= 4.5) {
        return null;
    }

    if (lumBg < 0.2) {
        const { h, s, l } = rgbToHsl(fgOpaque.r, fgOpaque.g, fgOpaque.b);

        // Low-saturation neutrals (black, charcoal, dark/medium grays)
        if (s < 0.18) {
            // Preserve secondary hierarchy for muted grays (e.g., signatures)
            return l >= 0.35 ? palette.textMuted : palette.text;
        }

        // Saturated dark colors (dark navy, dark red, dark green, dark purple):
        // preserve hue while lifting lightness until contrast reaches >= 5.5:1.
        const targetSat = Math.min(s, 0.72);
        let low = Math.max(l, 0.35);
        let high = 0.94;
        let bestRgb = hslToRgb(h, targetSat, high);

        for (let i = 0; i < 12; i++) {
            const mid = (low + high) / 2;
            const candidate = hslToRgb(h, targetSat, mid);
            const candidateLum = relativeLuminance(candidate.r, candidate.g, candidate.b);
            if (contrastRatio(candidateLum, lumBg) >= 5.5) {
                bestRgb = candidate;
                high = mid;
            } else {
                low = mid;
            }
        }
        return rgbToHex(bestRgb.r, bestRgb.g, bestRgb.b);
    }

    // Rare fallback: text sits on a preserved medium-light surface
    const darkContrast = contrastRatio(relativeLuminance(17, 24, 39), lumBg);
    const lightContrast = contrastRatio(relativeLuminance(248, 250, 252), lumBg);
    return darkContrast >= lightContrast ? "#111827" : "#f8fafc";
}

/**
 * Split an inline CSS `style` attribute string into individual declarations
 * without splitting on semicolons inside quotes or parentheses.
 */
function splitCssDeclarations(styleAttr) {
    const declarations = [];
    let current = "";
    let quote = null;
    let parenDepth = 0;

    for (let i = 0; i < styleAttr.length; i++) {
        const ch = styleAttr[i];
        if (quote) {
            current += ch;
            if (ch === "\\" && i + 1 < styleAttr.length) {
                current += styleAttr[++i];
            } else if (ch === quote) {
                quote = null;
            }
            continue;
        }
        if (ch === '"' || ch === "'") {
            quote = ch;
            current += ch;
        } else if (ch === "(") {
            parenDepth++;
            current += ch;
        } else if (ch === ")") {
            parenDepth = Math.max(0, parenDepth - 1);
            current += ch;
        } else if (ch === ";" && parenDepth === 0) {
            if (current.trim()) {
                declarations.push(current.trim());
            }
            current = "";
        } else {
            current += ch;
        }
    }
    if (current.trim()) {
        declarations.push(current.trim());
    }
    return declarations;
}

/**
 * Extract a color value from a CSS `background` shorthand declaration
 * (e.g., `background: #ffffff none repeat scroll 0 0` or
 * `background: rgb(255, 255, 255) url(...)`).
 */
function extractColorFromBackgroundShorthand(value) {
    const cleaned = value.replace(/!important\s*$/i, "").trim();
    // Direct color match first
    const direct = parseCssColor(cleaned);
    if (direct) {
        return direct;
    }

    // Tokenize top-level whitespace-separated parts (keeping fn(...) intact)
    const tokens = [];
    let token = "";
    let depth = 0;
    for (let i = 0; i < cleaned.length; i++) {
        const ch = cleaned[i];
        if (ch === "(") {
            depth++;
            token += ch;
        } else if (ch === ")") {
            depth = Math.max(0, depth - 1);
            token += ch;
        } else if (/\s/.test(ch) && depth === 0) {
            if (token) {
                tokens.push(token);
                token = "";
            }
        } else {
            token += ch;
        }
    }
    if (token) {
        tokens.push(token);
    }

    for (const part of tokens) {
        if (part.toLowerCase().startsWith("url(") || part.toLowerCase().includes("gradient(")) {
            continue;
        }
        const parsed = parseCssColor(part);
        if (parsed) {
            return parsed;
        }
    }
    return null;
}

/**
 * Parse explicit foreground and background color declarations from an inline
 * HTML `style="..."` attribute.
 *
 * @param {string} styleAttr
 * @returns {{
 *   color: { r: number, g: number, b: number, a: number } | null,
 *   colorImportant: boolean,
 *   backgroundColor: { r: number, g: number, b: number, a: number } | null,
 *   backgroundColorImportant: boolean,
 * }}
 */
export function parseInlineStyleColors(styleAttr) {
    const result = {
        color: null,
        colorImportant: false,
        backgroundColor: null,
        backgroundColorImportant: false,
    };
    if (!styleAttr || typeof styleAttr !== "string") {
        return result;
    }

    for (const decl of splitCssDeclarations(styleAttr)) {
        const colonIdx = decl.indexOf(":");
        if (colonIdx === -1) {
            continue;
        }
        const prop = decl.slice(0, colonIdx).trim().toLowerCase();
        const rawVal = decl.slice(colonIdx + 1).trim();
        const isImportant = /!important\s*$/i.test(rawVal);

        if (prop === "color") {
            const parsed = parseCssColor(rawVal);
            if (parsed) {
                result.color = parsed;
                result.colorImportant = isImportant;
            }
        } else if (prop === "background-color") {
            const parsed = parseCssColor(rawVal);
            if (parsed) {
                result.backgroundColor = parsed;
                result.backgroundColorImportant = isImportant;
            }
        } else if (prop === "background") {
            const parsed = extractColorFromBackgroundShorthand(rawVal);
            if (parsed) {
                result.backgroundColor = parsed;
                result.backgroundColorImportant = isImportant;
            }
        }
    }
    return result;
}

/**
 * Safely escape an attribute value for inclusion inside a CSS quoted attribute
 * selector such as `[style="..."]`.
 */
export function escapeCssAttrValue(value) {
    return String(value)
        .replace(/\\/g, "\\\\")
        .replace(/"/g, '\\"')
        .replace(/\r/g, "\\d ")
        .replace(/\n/g, "\\a ");
}
