/** @odoo-module **/

import { describe, expect, test } from "@odoo/hoot";
import {
    adaptEmailBackgroundColor,
    adaptEmailTextColor,
    contrastRatio,
    DEFAULT_DARK_SURFACE,
    DEFAULT_EMAIL_PALETTE,
    escapeCssAttrValue,
    parseCssColor,
    parseInlineStyleColors,
    relativeLuminance,
} from "@web_darkmode_improvements/js/darkmode_color_utils";

describe("web_darkmode_improvements - darkmode_color_utils", () => {
    test("parses hex, bare hex, rgb, rgba, hsl, named and Outlook system colors", () => {
        expect(parseCssColor("#000")).toEqual({ r: 0, g: 0, b: 0, a: 1 });
        expect(parseCssColor("#112233")).toEqual({ r: 17, g: 34, b: 51, a: 1 });
        expect(parseCssColor("ffffff", { allowBareHex: true })).toEqual({
            r: 255,
            g: 255,
            b: 255,
            a: 1,
        });
        expect(parseCssColor("ffffff")).toBe(null);
        expect(parseCssColor("rgb(34, 34, 34)")).toEqual({ r: 34, g: 34, b: 34, a: 1 });
        expect(parseCssColor("rgba(255, 255, 255, 0.5)")).toEqual({
            r: 255,
            g: 255,
            b: 255,
            a: 0.5,
        });
        expect(parseCssColor("hsl(0, 100%, 50%)")).toEqual({ r: 255, g: 0, b: 0, a: 1 });
        expect(parseCssColor("windowtext")).toEqual({ r: 0, g: 0, b: 0, a: 1 });
        expect(parseCssColor("window")).toEqual({ r: 255, g: 255, b: 255, a: 1 });
        expect(parseCssColor("navy")).toEqual({ r: 0, g: 0, b: 128, a: 1 });
        expect(parseCssColor("transparent")).toEqual({ r: 0, g: 0, b: 0, a: 0 });
        expect(parseCssColor("inherit")).toBe(null);
    });

    test("replaces black/dark-neutral text with default light text and preserves muted gray hierarchy", () => {
        expect(
            adaptEmailTextColor(parseCssColor("#000000"), DEFAULT_DARK_SURFACE)
        ).toBe(DEFAULT_EMAIL_PALETTE.text);

        expect(
            adaptEmailTextColor(parseCssColor("#333333"), DEFAULT_DARK_SURFACE)
        ).toBe(DEFAULT_EMAIL_PALETTE.text);

        // Medium signature gray -> muted light text (secondary visual hierarchy)
        expect(
            adaptEmailTextColor(parseCssColor("#666666"), DEFAULT_DARK_SURFACE)
        ).toBe(DEFAULT_EMAIL_PALETTE.textMuted);
    });

    test("lifts saturated dark colors while preserving hue and WCAG AA contrast", () => {
        // Outlook classic dark blue (#1F4E79)
        const liftedBlue = adaptEmailTextColor(parseCssColor("#1F4E79"), DEFAULT_DARK_SURFACE);
        expect(liftedBlue).not.toBe(null);
        expect(liftedBlue).not.toBe(DEFAULT_EMAIL_PALETTE.text);
        const parsed = parseCssColor(liftedBlue);
        const ratio = contrastRatio(
            relativeLuminance(parsed.r, parsed.g, parsed.b),
            relativeLuminance(
                DEFAULT_DARK_SURFACE.r,
                DEFAULT_DARK_SURFACE.g,
                DEFAULT_DARK_SURFACE.b
            )
        );
        expect(ratio).toBeGreaterThan(4.5);
        expect(parsed.b).toBeGreaterThan(parsed.r);
    });

    test("leaves already readable light/accent text untouched", () => {
        expect(adaptEmailTextColor(parseCssColor("#f0f0f0"), DEFAULT_DARK_SURFACE)).toBe(null);
        expect(adaptEmailTextColor(parseCssColor("#4ecdc4"), DEFAULT_DARK_SURFACE)).toBe(null);
    });

    test("maps dark link colors to accessible link color", () => {
        expect(
            adaptEmailTextColor(parseCssColor("#000080"), DEFAULT_DARK_SURFACE, { isLink: true })
        ).toBe(DEFAULT_EMAIL_PALETTE.link);
    });

    test("adapts white/light-gray backgrounds to transparent, tints highlights, preserves dark CTAs", () => {
        // Pure white email wrapper -> transparent
        const whiteBg = adaptEmailBackgroundColor(parseCssColor("#ffffff"));
        expect(whiteBg.cssValue).toBe("transparent");

        // Off-white gray wrapper -> transparent
        const grayBg = adaptEmailBackgroundColor(parseCssColor("#f5f5f5"));
        expect(grayBg.cssValue).toBe("transparent");

        // Yellow highlighter -> subtle dark translucent tint
        const yellowBg = adaptEmailBackgroundColor(parseCssColor("#ffff00"), {
            isInlineHighlight: true,
        });
        expect(yellowBg.cssValue.startsWith("hsla(")).toBe(true);

        // Dark blue CTA button -> preserved (null)
        expect(adaptEmailBackgroundColor(parseCssColor("#1a56db"))).toBe(null);
    });

    test("parses inline style declarations including shorthand background and !important", () => {
        const parsed = parseInlineStyleColors(
            "font-size: 12px; color: #111 !important; background: #fff url(bg.png) no-repeat;"
        );
        expect(parsed.color).toEqual({ r: 17, g: 17, b: 17, a: 1 });
        expect(parsed.colorImportant).toBe(true);
        expect(parsed.backgroundColor).toEqual({ r: 255, g: 255, b: 255, a: 1 });
        expect(parsed.backgroundColorImportant).toBe(false);
    });

    test("escapes CSS attribute values safely", () => {
        expect(escapeCssAttrValue('font-family: "Arial", sans-serif; color: #000')).toBe(
            'font-family: \\"Arial\\", sans-serif; color: #000'
        );
    });
});
