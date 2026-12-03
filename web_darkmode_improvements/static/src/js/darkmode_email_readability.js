import { cookie } from "@web/core/browser/cookie";
import { registry } from "@web/core/registry";
import {
    DEFAULT_DARK_SURFACE,
    DEFAULT_EMAIL_PALETTE,
    adaptEmailBackgroundColor,
    adaptEmailTextColor,
    escapeCssAttrValue,
    parseCssColor,
    parseInlineStyleColors,
} from "./darkmode_color_utils";

// Selectors identifying outgoing email composers, email templates, and mass
// mailing editors that must NEVER be altered so outgoing emails remain 100%
// unaffected.
const EXCLUDED_CONTAINER_SELECTOR = [
    ".o_mail_composer_form_view",
    ".o_mail_composer_form",
    ".o_mail_composer_message",
    ".o_field_html_composer_message",
    ".o_mail_template_form_view",
    ".o_field_html_mail",
    ".o_mass_mailing_form_view",
    ".o_field_mass_mailing_html",
    ".o-mail-Composer",
    ".o-mail-Message.o-editing",
].join(", ");

// Light-DOM scopes where incoming email HTML is displayed in Odoo 19.
const LIGHT_DOM_SCOPES = [
    ".o-mail-Message:not(.o-editing) .o-mail-Message-richBody",
    ".o-mail-Message:not(.o-editing) .o-mail-Message-body",
    ".o_web_client .o_form_view:not(.o_mail_composer_form_view):not(.o_mail_composer_form):not(.o_mail_template_form_view):not(.o_mass_mailing_form_view) .o_field_html:not(.o_mail_composer_message):not(.o_field_html_composer_message):not(.o_field_html_mail):not(.o_field_mass_mailing_html) .o_readonly",
    ".o_web_client .o_form_view:not(.o_mail_composer_form_view):not(.o_mail_composer_form):not(.o_mail_template_form_view):not(.o_mass_mailing_form_view) .o_field_html:not(.o_mail_composer_message):not(.o_field_html_composer_message):not(.o_field_html_mail):not(.o_field_mass_mailing_html) .note-editable",
];

const INLINE_HIGHLIGHT_TAGS = new Set(["SPAN", "MARK", "FONT", "B", "STRONG", "EM", "I", "U", "SMALL"]);
const MAX_ATTR_SELECTOR_LENGTH = 1024;

/**
 * Read the live dark-mode email palette from CSS custom properties declared in
 * `_variables.dark.scss`, falling back to `DEFAULT_EMAIL_PALETTE`.
 */
function readPaletteFromCss() {
    const computed = getComputedStyle(document.documentElement);
    const readVar = (name, fallback) => computed.getPropertyValue(name).trim() || fallback;
    const surfaceColor =
        parseCssColor(readVar("--wdi-surface-bg", "")) || DEFAULT_DARK_SURFACE;

    return {
        surface: surfaceColor,
        text: readVar("--wdi-email-text", DEFAULT_EMAIL_PALETTE.text),
        textMuted: readVar("--wdi-email-text-muted", DEFAULT_EMAIL_PALETTE.textMuted),
        link: readVar("--wdi-email-link", DEFAULT_EMAIL_PALETTE.link),
        linkHover: readVar("--wdi-email-link-hover", DEFAULT_EMAIL_PALETTE.linkHover),
        linkVisited: readVar("--wdi-email-link-visited", DEFAULT_EMAIL_PALETTE.linkVisited),
        border: readVar("--wdi-email-border", DEFAULT_EMAIL_PALETTE.border),
        codeBg: readVar("--wdi-email-code-bg", DEFAULT_EMAIL_PALETTE.codeBg),
        quoteBorder: readVar("--wdi-email-quote-border", DEFAULT_EMAIL_PALETTE.quoteBorder),
        ellipsisBg: readVar("--wdi-email-ellipsis-bg", DEFAULT_EMAIL_PALETTE.ellipsisBg),
        ellipsisBgHover: readVar("--wdi-email-ellipsis-bg-hover", DEFAULT_EMAIL_PALETTE.ellipsisBgHover),
    };
}

/**
 * Return `true` when `el` belongs to an excluded outgoing email composer,
 * email template editor, or mass mailing view.
 */
function isInExcludedContext(el) {
    return Boolean(el?.closest?.(EXCLUDED_CONTAINER_SELECTOR));
}

/**
 * Return `true` when `el` is inside an active editable HTML area (`contenteditable`).
 * Nodes inside editable areas are NEVER mutated in the DOM so Odoo's editor
 * history, dirty tracking, and saved database HTML remain 100% untouched.
 */
function isInsideEditableArea(el) {
    return Boolean(el?.closest?.('[contenteditable="true"]'));
}

/**
 * Check whether an element is a link or sits inside an `<a>` tag.
 */
function isLinkElement(el) {
    return el.tagName === "A" || Boolean(el.closest?.("a"));
}

/**
 * Build the base stylesheet injected into Chatter email Shadow DOMs and
 * sandboxed readonly `HtmlViewer` iframes.
 */
function buildIsolatedBaseCss(palette, { isShadowDom = false } = {}) {
    const ellipsisBlock = isShadowDom
        ? `
        .o-mail-ellipsis {
            display: inline-flex !important;
            align-items: center;
            justify-content: center;
            background-color: ${palette.ellipsisBg} !important;
            color: ${palette.text} !important;
            border: 1px solid ${palette.border} !important;
            border-radius: 50rem;
            padding: 1px 6px;
            line-height: 1.2;
        }
        .o-mail-ellipsis:hover {
            background-color: ${palette.ellipsisBgHover} !important;
        }`
        : `
        html, body {
            background-color: transparent !important;
            color: ${palette.text} !important;
        }`;

    return `
        :host, body {
            color: ${palette.text} !important;
            background-color: transparent !important;
        }
        * {
            color: ${palette.text} !important;
        }
        *:not(.o-mail-ellipsis) {
            background-color: transparent !important;
        }
        a, a * {
            color: ${palette.link} !important;
        }
        a:hover, a *:hover {
            color: ${palette.linkHover} !important;
        }
        a:visited, a:visited * {
            color: ${palette.linkVisited} !important;
        }
        table, th, td {
            border-color: ${palette.border} !important;
        }
        blockquote {
            border-inline-start: 3px solid ${palette.quoteBorder} !important;
            padding-inline-start: 0.75rem;
            color: ${palette.textMuted} !important;
        }
        hr {
            border-color: ${palette.border} !important;
            opacity: 0.6;
        }
        pre, code {
            background-color: ${palette.codeBg} !important;
            border-color: ${palette.border} !important;
            color: ${palette.text} !important;
        }
        img {
            max-width: 100%;
        }
        ${ellipsisBlock}
    `;
}

/**
 * Analyze an element's explicit inline color/background declarations and
 * legacy `color`/`bgcolor` HTML attributes, returning what dark-mode visual
 * adjustments (if any) are needed.
 */
function analyzeElementColors(el, effectiveParentBg, palette) {
    const styleAttr = el.getAttribute("style") || "";
    const parsedStyle = parseInlineStyleColors(styleAttr);

    const legacyColorAttr = el.getAttribute("color");
    const legacyBgAttr = el.getAttribute("bgcolor");

    const declaredBg =
        parsedStyle.backgroundColor ||
        (legacyBgAttr ? parseCssColor(legacyBgAttr, { allowBareHex: true }) : null);
    const declaredFg =
        parsedStyle.color ||
        (legacyColorAttr ? parseCssColor(legacyColorAttr, { allowBareHex: true }) : null);

    let bgAdjustment = null;
    let effectiveBg = effectiveParentBg;
    let preservedBgCss = null;

    if (declaredBg && declaredBg.a >= 0.05) {
        const isInlineHighlight = INLINE_HIGHLIGHT_TAGS.has(el.tagName);
        const adapted = adaptEmailBackgroundColor(declaredBg, {
            surface: palette.surface,
            isInlineHighlight,
        });
        if (adapted) {
            bgAdjustment = adapted.cssValue;
            effectiveBg = adapted.effectiveBg;
        } else {
            // Original background is dark/medium (e.g. colored CTA button) -> preserve
            effectiveBg = declaredBg;
            preservedBgCss = `rgba(${declaredBg.r}, ${declaredBg.g}, ${declaredBg.b}, ${declaredBg.a})`;
        }
    }

    let fgAdjustment = null;
    let preservedFgCss = null;
    if (declaredFg && declaredFg.a >= 0.05) {
        const isLink = isLinkElement(el);
        const adaptedFg = adaptEmailTextColor(declaredFg, effectiveBg, { isLink, palette });
        if (adaptedFg) {
            fgAdjustment = adaptedFg;
        } else {
            // Original foreground already has good contrast -> preserve inside Shadow DOM
            preservedFgCss = `rgba(${declaredFg.r}, ${declaredFg.g}, ${declaredFg.b}, ${declaredFg.a})`;
        }
    }

    return {
        styleAttr,
        legacyColorAttr,
        legacyBgAttr,
        bgAdjustment,
        fgAdjustment,
        preservedBgCss,
        preservedFgCss,
        effectiveBg,
        colorImportant: parsedStyle.colorImportant,
        backgroundColorImportant: parsedStyle.backgroundColorImportant,
    };
}

/**
 * Walk ancestors within `root` to find the nearest effective background color
 * (e.g. a preserved dark CTA button or callout box) for accurate contrast checks.
 */
function resolveAncestorEffectiveBg(el, root, palette, bgCache) {
    let parent = el.parentElement;
    while (parent && parent !== root) {
        if (bgCache.has(parent)) {
            return bgCache.get(parent);
        }
        const styleAttr = parent.getAttribute("style") || "";
        const legacyBgAttr = parent.getAttribute("bgcolor");
        if (styleAttr || legacyBgAttr) {
            const parsed = parseInlineStyleColors(styleAttr);
            const bg =
                parsed.backgroundColor ||
                (legacyBgAttr ? parseCssColor(legacyBgAttr, { allowBareHex: true }) : null);
            if (bg && bg.a >= 0.05) {
                const adapted = adaptEmailBackgroundColor(bg, {
                    surface: palette.surface,
                    isInlineHighlight: INLINE_HIGHLIGHT_TAGS.has(parent.tagName),
                });
                const resolved = adapted ? adapted.effectiveBg : bg;
                bgCache.set(parent, resolved);
                return resolved;
            }
        }
        parent = parent.parentElement;
    }
    return palette.surface;
}

/**
 * Service controller that dynamically keeps incoming HTML emails readable in
 * Odoo 19 Enterprise dark mode across:
 *   1. Chatter email Shadow DOMs (`message.message_type.includes("email")`)
 *   2. Chatter non-shadow rich HTML bodies (`.o-mail-Message-richBody`)
 *   3. Readonly HTML viewers (`div.o_readonly` and sandboxed `iframe.o_readonly`)
 *   4. Editable HTML fields such as Helpdesk ticket descriptions (`.note-editable`)
 *      using non-mutating scoped CSS rules so database HTML is never modified.
 */
class DarkModeEmailReadabilityManager {
    constructor() {
        this.palette = readPaletteFromCss();
        this.emittedRuleKeys = new Set();
        this.observedShadowRoots = new WeakSet();
        this.observedIframes = new WeakSet();
        this.pendingNodes = new Set();
        this.rafId = null;
        this.styleEl = null;
        this.observer = null;
    }

    start() {
        this.ensureGlobalStyleElement();
        this.queueNode(document.body);

        this.observer = new MutationObserver((mutations) => {
            for (const mutation of mutations) {
                if (mutation.target === this.styleEl) {
                    continue;
                }
                for (const node of mutation.addedNodes) {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        this.queueNode(node);
                    }
                }
                if (
                    mutation.type === "attributes" &&
                    mutation.target.nodeType === Node.ELEMENT_NODE
                ) {
                    this.queueNode(mutation.target);
                }
            }
        });

        this.observer.observe(document.body, {
            childList: true,
            subtree: true,
        });
    }

    destroy() {
        if (this.rafId !== null) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
        this.observer?.disconnect();
        this.observer = null;
        this.styleEl?.remove();
        this.styleEl = null;
        this.emittedRuleKeys.clear();
        this.pendingNodes.clear();
    }

    ensureGlobalStyleElement() {
        if (this.styleEl && this.styleEl.isConnected) {
            return this.styleEl;
        }
        const existing = document.getElementById("wdi-darkmode-email-rules");
        if (existing) {
            this.styleEl = existing;
            return existing;
        }
        const styleEl = document.createElement("style");
        styleEl.id = "wdi-darkmode-email-rules";
        styleEl.setAttribute("data-wdi-darkmode", "1");
        document.head.appendChild(styleEl);
        this.styleEl = styleEl;
        return styleEl;
    }

    appendGlobalCssRule(ruleKey, cssRule) {
        if (this.emittedRuleKeys.has(ruleKey)) {
            return;
        }
        this.emittedRuleKeys.add(ruleKey);
        this.ensureGlobalStyleElement().appendChild(document.createTextNode(`${cssRule}\n`));
    }

    queueNode(node) {
        if (!node || node.nodeType !== Node.ELEMENT_NODE || node === this.styleEl) {
            return;
        }
        this.pendingNodes.add(node);
        if (this.rafId === null) {
            this.rafId = requestAnimationFrame(() => this.flushQueue());
        }
    }

    flushQueue() {
        this.rafId = null;
        const nodes = Array.from(this.pendingNodes);
        this.pendingNodes.clear();

        for (const node of nodes) {
            if (!node.isConnected) {
                continue;
            }
            this.processSubtree(node);
        }
    }

    processSubtree(root) {
        if (isInExcludedContext(root)) {
            return;
        }

        // 1. Chatter message bodies (handles both Shadow DOM emails & light DOM richBody)
        const messageBodies = [];
        if (root.matches?.(".o-mail-Message-body, .o-mail-Message-richBody")) {
            messageBodies.push(root);
        } else if (root.closest?.(".o-mail-Message-body, .o-mail-Message-richBody")) {
            messageBodies.push(root.closest(".o-mail-Message-body, .o-mail-Message-richBody"));
        }
        for (const el of root.querySelectorAll?.(".o-mail-Message-body, .o-mail-Message-richBody") || []) {
            messageBodies.push(el);
        }
        for (const bodyEl of new Set(messageBodies)) {
            if (isInExcludedContext(bodyEl)) {
                continue;
            }
            this.processChatterBody(bodyEl);
        }

        // 2. HTML fields (Helpdesk descriptions, CRM leads, Project tasks, etc.)
        const htmlContainers = [];
        if (root.matches?.(".o_field_html")) {
            htmlContainers.push(root);
        } else if (root.closest?.(".o_field_html")) {
            htmlContainers.push(root.closest(".o_field_html"));
        }
        for (const el of root.querySelectorAll?.(".o_field_html") || []) {
            htmlContainers.push(el);
        }
        for (const fieldEl of new Set(htmlContainers)) {
            if (isInExcludedContext(fieldEl)) {
                continue;
            }
            this.processHtmlField(fieldEl);
        }
    }

    processChatterBody(bodyEl) {
        // Check for Odoo 19 Shadow DOM email container (`t-ref="shadowBody"`)
        for (const el of bodyEl.querySelectorAll("div")) {
            if (el.shadowRoot) {
                this.enhanceShadowRoot(el.shadowRoot);
            }
        }
        // Also handle light-DOM chatter content (`o-mail-Message-richBody` etc.)
        this.processLightDomContainer(bodyEl, { readOnly: true });
    }

    processHtmlField(fieldEl) {
        // Sandboxed readonly iframe (`HtmlViewer` for emails with `<head><style>`)
        for (const iframe of fieldEl.querySelectorAll("iframe.o_readonly")) {
            this.enhanceReadonlyIframe(iframe);
        }
        // Readonly div (`HtmlViewer` without iframe)
        for (const readonlyDiv of fieldEl.querySelectorAll("div.o_readonly")) {
            this.processLightDomContainer(readonlyDiv, { readOnly: true });
        }
        // Editable WYSIWYG area (`HtmlField` -> `.note-editable`): NEVER mutate DOM!
        for (const editableEl of fieldEl.querySelectorAll(".note-editable, .odoo-editor-editable")) {
            this.processLightDomContainer(editableEl, { readOnly: false });
        }
    }

    /**
     * Scan a light-DOM container for elements with inline `style`, `color`, or
     * `bgcolor` attributes and emit deduplicated scoped CSS rules into
     * `#wdi-darkmode-email-rules`.
     *
     * When `readOnly` is `false` (editable fields), ZERO DOM mutations occur.
     */
    processLightDomContainer(container, { readOnly }) {
        const elements = container.querySelectorAll("[style], [color], [bgcolor]");
        if (!elements.length) {
            return;
        }

        const bgCache = new WeakMap();
        const editable = !readOnly || isInsideEditableArea(container);

        for (const el of elements) {
            if (el.classList?.contains("o-mail-ellipsis")) {
                continue;
            }
            const parentBg = resolveAncestorEffectiveBg(el, container, this.palette, bgCache);
            const info = analyzeElementColors(el, parentBg, this.palette);
            bgCache.set(el, info.effectiveBg);

            if (!info.bgAdjustment && !info.fgAdjustment) {
                continue;
            }

            // Strictly read-only fallback when an incoming email explicitly
            // placed `!important` inside an inline `style="..."` attribute
            // (stylesheet `!important` cannot override inline `!important`).
            if (!editable) {
                if (info.bgAdjustment && info.backgroundColorImportant) {
                    el.style.setProperty("background-color", info.bgAdjustment, "important");
                }
                if (info.fgAdjustment && info.colorImportant) {
                    el.style.setProperty("color", info.fgAdjustment, "important");
                }
            }

            // Emit non-mutating CSS rules for both editable and readonly scopes
            this.emitRulesForElement(el, info);
        }
    }

    emitRulesForElement(el, info) {
        const declarations = [];
        if (info.bgAdjustment) {
            declarations.push(`background-color: ${info.bgAdjustment} !important;`);
        }
        if (info.fgAdjustment) {
            declarations.push(`color: ${info.fgAdjustment} !important;`);
        }
        if (!declarations.length) {
            return;
        }
        const declBlock = declarations.join(" ");
        const inLink = isLinkElement(el);

        if (info.styleAttr && info.styleAttr.length <= MAX_ATTR_SELECTOR_LENGTH) {
            const escaped = escapeCssAttrValue(info.styleAttr);
            const attrSelectors = inLink
                ? [`a[style="${escaped}"]`, `a [style="${escaped}"]`]
                : [`[style="${escaped}"]`];
            const ruleKey = `style|${inLink ? "a" : ""}|${info.styleAttr}|${declBlock}`;
            const selectorList = LIGHT_DOM_SCOPES.flatMap((scope) =>
                attrSelectors.map((sel) => `${scope} ${sel}`)
            ).join(",\n");
            this.appendGlobalCssRule(ruleKey, `${selectorList} { ${declBlock} }`);
        }

        if (info.legacyColorAttr && info.fgAdjustment) {
            const escaped = escapeCssAttrValue(info.legacyColorAttr);
            const attrSelectors = inLink
                ? [`a[color="${escaped}"]`, `a [color="${escaped}"]`]
                : [`[color="${escaped}"]`];
            const ruleKey = `color|${inLink ? "a" : ""}|${info.legacyColorAttr}|${info.fgAdjustment}`;
            const selectorList = LIGHT_DOM_SCOPES.flatMap((scope) =>
                attrSelectors.map((sel) => `${scope} ${sel}`)
            ).join(",\n");
            this.appendGlobalCssRule(
                ruleKey,
                `${selectorList} { color: ${info.fgAdjustment} !important; }`
            );
        }

        if (info.legacyBgAttr && info.bgAdjustment) {
            const escaped = escapeCssAttrValue(info.legacyBgAttr);
            const attrSel = `[bgcolor="${escaped}"]`;
            const ruleKey = `bgcolor|${info.legacyBgAttr}|${info.bgAdjustment}`;
            const selectorList = LIGHT_DOM_SCOPES.map((scope) => `${scope} ${attrSel}`).join(",\n");
            this.appendGlobalCssRule(
                ruleKey,
                `${selectorList} { background-color: ${info.bgAdjustment} !important; }`
            );
        }
    }

    /**
     * Enhance an Odoo 19 Chatter email Shadow DOM (`mode: "open"`):
     * - Replaces Odoo's low-contrast dark-purple link color (`#66598f`) with an
     *   accessible dark-mode link color.
     * - Softens harsh `#ffffff` text to comfortable `#e6eaf0`.
     * - Fixes Odoo's broken `.o-mail-ellipsis` rule.
     * - Restores high-contrast semantic colors (red/green/amber/CTA buttons)
     *   and secondary signature grays that Odoo's blanket `* { color: white }`
     *   flattens.
     */
    enhanceShadowRoot(shadowRoot) {
        if (!this.observedShadowRoots.has(shadowRoot)) {
            this.observedShadowRoots.add(shadowRoot);
            const shadowObserver = new MutationObserver((mutations) => {
                const hasRelevantChange = mutations.some((m) =>
                    [...m.addedNodes, ...m.removedNodes].some(
                        (n) => !(n.nodeType === Node.ELEMENT_NODE && n.matches?.('style[data-wdi-isolated="1"]'))
                    )
                );
                if (hasRelevantChange) {
                    this.applyIsolatedRootStyles(shadowRoot, { isShadowDom: true });
                }
            });
            shadowObserver.observe(shadowRoot, { childList: true });
        }
        this.applyIsolatedRootStyles(shadowRoot, { isShadowDom: true });
    }

    /**
     * Enhance a sandboxed readonly `HtmlViewer` iframe (`iframe.o_readonly`),
     * used by Odoo 19 whenever an incoming email contains `<head><style>` tags.
     */
    enhanceReadonlyIframe(iframe) {
        const applyToIframe = () => {
            let doc;
            try {
                doc = iframe.contentDocument;
            } catch {
                // Cross-origin iframe; ignore safely
                return;
            }
            if (!doc || !doc.head || !doc.body) {
                return;
            }
            this.applyIsolatedRootStyles(doc, { isShadowDom: false });
        };

        if (!this.observedIframes.has(iframe)) {
            this.observedIframes.add(iframe);
            iframe.addEventListener("load", applyToIframe);
        }
        applyToIframe();
    }

    /**
     * Build and attach/update a single `<style data-wdi-isolated="1">` inside a
     * ShadowRoot or readonly iframe Document.
     */
    applyIsolatedRootStyles(rootOrDoc, { isShadowDom }) {
        const queryRoot = isShadowDom ? rootOrDoc : rootOrDoc.body;
        const styleHost = isShadowDom ? rootOrDoc : rootOrDoc.head;
        const ownerDoc = isShadowDom ? document : rootOrDoc;
        if (!queryRoot || !styleHost) {
            return;
        }

        const extraRules = [];
        const seenRules = new Set();
        const bgCache = new WeakMap();
        const elements = queryRoot.querySelectorAll("[style], [color], [bgcolor]");

        for (const el of elements) {
            if (el.classList?.contains("o-mail-ellipsis")) {
                continue;
            }
            const parentBg = resolveAncestorEffectiveBg(el, queryRoot, this.palette, bgCache);
            const info = analyzeElementColors(el, parentBg, this.palette);
            bgCache.set(el, info.effectiveBg);

            const decls = [];
            if (info.bgAdjustment) {
                decls.push(`background-color: ${info.bgAdjustment} !important;`);
                if (info.backgroundColorImportant) {
                    el.style.setProperty("background-color", info.bgAdjustment, "important");
                }
            } else if (info.preservedBgCss) {
                // Restore dark/medium CTA button or callout backgrounds that
                // the base `*:not(.o-mail-ellipsis) { background-color: transparent }`
                // would otherwise strip.
                decls.push(`background-color: ${info.preservedBgCss} !important;`);
            }

            if (info.fgAdjustment) {
                decls.push(`color: ${info.fgAdjustment} !important;`);
                if (info.colorImportant) {
                    el.style.setProperty("color", info.fgAdjustment, "important");
                }
            } else if (info.preservedFgCss) {
                // Restore readable semantic colors (e.g. red/green/white-on-blue)
                // that the base `* { color: ... }` would otherwise flatten.
                decls.push(`color: ${info.preservedFgCss} !important;`);
            }

            if (!decls.length) {
                continue;
            }
            const declBlock = decls.join(" ");
            const inLink = isLinkElement(el);

            if (info.styleAttr && info.styleAttr.length <= MAX_ATTR_SELECTOR_LENGTH) {
                const escaped = escapeCssAttrValue(info.styleAttr);
                // Prefix with tag/descendant to outrank base `*` and `a, a *`
                const selector = inLink
                    ? `a[style="${escaped}"], a [style="${escaped}"]`
                    : `${el.tagName.toLowerCase()}[style="${escaped}"]`;
                const ruleKey = `${selector}|${declBlock}`;
                if (!seenRules.has(ruleKey)) {
                    seenRules.add(ruleKey);
                    extraRules.push(`${selector} { ${declBlock} }`);
                }
            } else if (info.legacyColorAttr && (info.fgAdjustment || info.preservedFgCss)) {
                const escaped = escapeCssAttrValue(info.legacyColorAttr);
                const colorVal = info.fgAdjustment || info.preservedFgCss;
                const selector = inLink
                    ? `a[color="${escaped}"], a [color="${escaped}"]`
                    : `[color="${escaped}"]`;
                const ruleKey = `${selector}|${colorVal}`;
                if (!seenRules.has(ruleKey)) {
                    seenRules.add(ruleKey);
                    extraRules.push(`${selector} { color: ${colorVal} !important; }`);
                }
            }
        }

        const cssText = `${buildIsolatedBaseCss(this.palette, { isShadowDom })}\n${extraRules.join("\n")}`;

        let styleEl = styleHost.querySelector('style[data-wdi-isolated="1"]');
        if (!styleEl) {
            styleEl = ownerDoc.createElement("style");
            styleEl.setAttribute("data-wdi-isolated", "1");
            styleHost.appendChild(styleEl);
        } else if (styleHost.lastElementChild !== styleEl) {
            // Keep our stylesheet at the end so it always wins cascade order
            styleHost.appendChild(styleEl);
        }
        if (styleEl.textContent !== cssText) {
            styleEl.textContent = cssText;
        }
    }
}

export const darkModeEmailReadabilityService = {
    start() {
        // Strict dark-mode guard: do nothing in Light Mode.
        if (cookie.get("color_scheme") !== "dark") {
            return { active: false };
        }

        const manager = new DarkModeEmailReadabilityManager();
        if (document.body) {
            manager.start();
        } else {
            document.addEventListener("DOMContentLoaded", () => manager.start(), { once: true });
        }

        return {
            active: true,
            destroy: () => manager.destroy(),
        };
    },
};

registry
    .category("services")
    .add("web_darkmode_improvements.email_readability", darkModeEmailReadabilityService);
