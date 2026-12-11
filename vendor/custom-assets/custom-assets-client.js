// Channel 19 client: Icon-safe Global UI Font + 3-Tier Cascade + Native xterm Sync + Local custom.css Isolation
(function (root, factory) {
  const api = factory(root);
  if (root) root.__agPrismCustomAssets = api;
  if (typeof window !== 'undefined' && window && window !== root) {
    window.__agPrismCustomAssets = api;
  }
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window, function (G) {
  'use strict';

  const UI_FONT_STYLE_ID = 'ag-prism-ui-font-style';
  const USER_CSS_STYLE_ID = 'ag-prism-custom-css';
  const UI_FONT_ATTR = 'data-ag-cs-ui-font';
  const TERMINAL_FONT_ATTR = 'data-ag-cs-terminal-font';
  const USER_CSS_ATTR = 'data-ag-prism-custom-css';

  const DEFAULT_UI_FALLBACK =
    "'Google Sans Flex', 'Google Sans', 'Google Sans Text', 'Inter', 'Segoe UI Variable', 'PingFang SC', 'Noto Sans SC', 'Microsoft YaHei UI', system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  const TERMINAL_GLYPH_STACK_CSS =
    'html[data-ag-cs-style] .xterm-rows span:is([style*="letter-spacing:-"],[style*="letter-spacing: -"]){position:relative;z-index:1}';

  const UI_FONT_PRESETS = Object.freeze({
    default: '',
    'system-sans':
      "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI Variable', 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei UI', 'Noto Sans CJK SC', sans-serif",
    'noto-sans':
      "'Noto Sans SC', 'Noto Sans TC', 'Noto Sans JP', 'Noto Sans KR', 'Noto Sans', 'PingFang SC', 'Microsoft YaHei UI', system-ui, sans-serif",
    inter:
      "'Inter', 'PingFang SC', 'Noto Sans SC', 'Microsoft YaHei UI', system-ui, -apple-system, sans-serif",
    harmony:
      "'HarmonyOS Sans SC', 'HarmonyOS Sans', 'MiSans', 'PingFang SC', 'Noto Sans SC', 'Microsoft YaHei UI', system-ui, sans-serif",
  });

  function createInitialCustomCssState() {
    return {
      status: 'missing',
      css: '',
      bytes: 0,
      rawBytes: 0,
      maxBytes: 256 * 1024,
      sha256: '',
      blockedImports: 0,
      fileName: 'custom.css',
    };
  }

  let lastCfg = {};
  let lastCustomCssState = createInitialCustomCssState();

  function deepClone(val) {
    if (val === null || typeof val !== 'object') return val;
    if (Array.isArray(val)) return val.map(deepClone);
    const copy = {};
    const keys = Object.keys(val);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      copy[k] = deepClone(val[k]);
    }
    return copy;
  }

  function getCoreFontCustomizer() {
    return (typeof window !== 'undefined' && window.__agPrismFontCustomizer) || (G && G.__agPrismFontCustomizer) || null;
  }

  function getTerminalFontSync() {
    const fromGlobal =
      (typeof window !== 'undefined' && window.__agPrismTerminalFontSync) ||
      (G && G.__agPrismTerminalFontSync) ||
      null;
    if (fromGlobal) return fromGlobal;
    if (typeof module === 'object' && module.exports && typeof require === 'function') {
      try {
        return require('./terminal-font-sync.js');
      } catch {}
    }
    return null;
  }

  function sanitizeFontFamilyList(raw) {
    const termSync = getTerminalFontSync();
    if (termSync && typeof termSync.sanitizeFontFamilyList === 'function') {
      return termSync.sanitizeFontFamilyList(raw);
    }
    return { families: [], hadRejected: false };
  }

  function sanitizeFontFamilyInput(raw, kind = 'ui') {
    const termSync = getTerminalFontSync();
    if (termSync && typeof termSync.sanitizeFontFamilyInput === 'function') {
      return termSync.sanitizeFontFamilyInput(raw, kind);
    }
    return '';
  }

  function resolveUiFontStack(uiFont, uiFontCustom) {
    const mode = typeof uiFont === 'string' ? uiFont.trim() : 'default';
    if (!mode || mode === 'default') return '';
    if (mode === 'custom') {
      return sanitizeFontFamilyInput(uiFontCustom, 'ui');
    }
    return Object.prototype.hasOwnProperty.call(UI_FONT_PRESETS, mode) ? UI_FONT_PRESETS[mode] : '';
  }

  function resolveChatStackForExtraTargets(cfg) {
    const core = getCoreFontCustomizer();
    if (core && typeof core.resolveChatFontStack === 'function') {
      return core.resolveChatFontStack(cfg.chatFont, cfg.chatFontCustom);
    }
    return resolveUiFontStack(cfg.chatFont, cfg.chatFontCustom);
  }

  function resolveTerminalFontStack(cfg) {
    const termSync = getTerminalFontSync();
    if (termSync && typeof termSync.resolveTerminalFontStack === 'function') {
      return termSync.resolveTerminalFontStack(cfg);
    }
    return '';
  }

  // Build lightweight, icon-safe global UI font CSS (minimal selector cost; never sets .xterm font-family)
  function buildGlobalFontBridgeCss(cfg, hasActiveUserCss) {
    const conf = cfg && typeof cfg === 'object' ? cfg : {};
    const uiStack = resolveUiFontStack(conf.uiFont, conf.uiFontCustom);
    const chatStack = resolveChatStackForExtraTargets(conf);
    const terminalStack = resolveTerminalFontStack(conf);
    const rules = [];

    // 1) Global UI font layer (also activates variable hooks when custom.css defines --ag-prism-*-font)
    if (uiStack || hasActiveUserCss) {
      const uiExpr = uiStack ? `var(--ag-prism-ui-font, ${uiStack})` : 'var(--ag-prism-ui-font)';
      if (uiStack) {
        rules.push(
          `html:root[data-ag-cs-style]{--ag-prism-ui-font-resolved:${uiExpr};--font-sans:var(--ag-prism-ui-font-resolved) !important;--ag-sb-font-display:var(--ag-prism-ui-font-resolved) !important;}`
        );
        rules.push(
          `html[data-ag-cs-style],html[data-ag-cs-style] body,html[data-ag-cs-style] .agy-shell,html[data-ag-cs-style] [data-testid="sidebar-split"],html[data-ag-cs-style] [data-testid="main-content-body"],html[data-ag-cs-style] [data-testid="overview-panel-host"],html[data-ag-cs-style] [role="dialog"],html[data-ag-cs-style] [role="menu"],html[data-ag-cs-style] [role="listbox"],html[data-ag-cs-style] [data-radix-popper-content-wrapper],html[data-ag-cs-style] [data-base-ui-portal],html[data-ag-cs-style] .ag-cs-ctx-menu,html[data-ag-cs-style] .ag-cs-ctx-toast{font-family:var(--ag-prism-ui-font-resolved) !important;}`
        );
        rules.push(
          `html[data-ag-cs-style] :where(button,input,select,textarea):where(:not(.codicon):not([class*="codicon-"]):not(.octicon):not([data-icon-font])){font-family:var(--ag-prism-ui-font-resolved) !important;}`
        );
        if (!chatStack) {
          rules.push(
            `html[data-ag-cs-style] :is([data-testid="conversation-view"],[data-testid="planner-response-text"],[data-testid="agent-response"],[data-testid="user-message"],[data-testid="message-content"],[data-testid="artifact-view"],[data-testid="side-question-panel"],[data-testid="subagent-tab-conversation"],.ag-prism-thought-body,.ag-prism-thought-overlay,[data-testid="agent-input-box"] :is([data-lexical-editor="true"],[contenteditable="true"],textarea,input)){--font-sans:var(--ag-prism-chat-font,var(--ag-prism-ui-font-resolved));font-family:var(--ag-prism-chat-font,var(--ag-prism-ui-font-resolved)) !important;}`
          );
          rules.push(
            `html[data-ag-cs-style] :is([data-testid="planner-response-text"],[data-testid="agent-response"],[data-testid="user-message"],[data-testid="message-content"],[data-testid="artifact-view"],[data-testid="side-question-panel"],[data-testid="subagent-tab-conversation"],.ag-prism-thought-body) :is(p,li,blockquote,h1,h2,h3,h4,h5,h6,td,th,dt,dd,a,strong,em){font-family:var(--ag-prism-chat-font,var(--ag-prism-ui-font-resolved)) !important;}`
          );
        }
      } else if (hasActiveUserCss) {
        rules.push(
          `html:root[data-ag-cs-style]{--ag-prism-ui-font-resolved:var(--ag-prism-ui-font,${DEFAULT_UI_FALLBACK});--font-sans:var(--ag-prism-ui-font,${DEFAULT_UI_FALLBACK}) !important;--ag-sb-font-display:var(--ag-prism-ui-font,${DEFAULT_UI_FALLBACK}) !important;font-family:var(--ag-prism-ui-font,var(--font-sans));}`
        );
        rules.push(
          `html[data-ag-cs-style] body,html[data-ag-cs-style] .agy-shell,html[data-ag-cs-style] [data-testid="sidebar-split"],html[data-ag-cs-style] [data-testid="main-content-body"],html[data-ag-cs-style] [data-testid="overview-panel-host"],html[data-ag-cs-style] [role="dialog"],html[data-ag-cs-style] [role="menu"],html[data-ag-cs-style] [role="listbox"],html[data-ag-cs-style] [data-radix-popper-content-wrapper],html[data-ag-cs-style] [data-base-ui-portal],html[data-ag-cs-style] .ag-cs-ctx-menu,html[data-ag-cs-style] .ag-cs-ctx-toast{font-family:var(--ag-prism-ui-font,var(--font-sans));}`
        );
        rules.push(
          `html[data-ag-cs-style] :where(button,input,select,textarea):where(:not(.codicon):not([class*="codicon-"]):not(.octicon):not([data-icon-font])){font-family:var(--ag-prism-ui-font,inherit);}`
        );
        if (!chatStack) {
          rules.push(
            `html[data-ag-cs-style] :is([data-testid="conversation-view"],[data-testid="planner-response-text"],[data-testid="agent-response"],[data-testid="user-message"],[data-testid="message-content"],[data-testid="artifact-view"],[data-testid="side-question-panel"],[data-testid="subagent-tab-conversation"],.ag-prism-thought-body,.ag-prism-thought-overlay,[data-testid="agent-input-box"] :is([data-lexical-editor="true"],[contenteditable="true"],textarea,input)){--font-sans:var(--ag-prism-chat-font,var(--ag-prism-ui-font-resolved));font-family:var(--ag-prism-chat-font,var(--ag-prism-ui-font,var(--font-sans)));}`
          );
          rules.push(
            `html[data-ag-cs-style] :is([data-testid="planner-response-text"],[data-testid="agent-response"],[data-testid="user-message"],[data-testid="message-content"],[data-testid="artifact-view"],[data-testid="side-question-panel"],[data-testid="subagent-tab-conversation"],.ag-prism-thought-body) :is(p,li,blockquote,h1,h2,h3,h4,h5,h6,td,th,dt,dd,a,strong,em){font-family:var(--ag-prism-chat-font,var(--ag-prism-ui-font,var(--font-sans)));}`
          );
        }
      }

      // 2) Explicit icon-font immunity (codicon / octicon never turned into tofu boxes)
      rules.push(`html:root[data-ag-cs-style] :is(.codicon,[class*="codicon-"]){font-family:codicon !important;}`);
      rules.push(`html:root[data-ag-cs-style] .octicon{font-family:octicons !important;}`);
    }

    // 3) Cover extra prose surfaces (side-question & subagent panels) when chatFont is active
    if (chatStack) {
      const chatExpr = `var(--ag-prism-chat-font, ${chatStack})`;
      rules.push(
        `html[data-ag-cs-style] :is([data-testid="side-question-panel"],[data-testid="subagent-tab-conversation"]){--font-sans:${chatExpr};font-family:${chatExpr} !important;}`
      );
      rules.push(
        `html[data-ag-cs-style] :is([data-testid="side-question-panel"],[data-testid="subagent-tab-conversation"]) :is(p,li,blockquote,h1,h2,h3,h4,h5,h6,td,th,dt,dd,a,strong,em){font-family:${chatExpr} !important;}`
      );
    }

    // 4) Strict monospace code & inline-diff protection (never touches .xterm / .xterm-rows font-family)
    if (uiStack || chatStack || hasActiveUserCss) {
      if (hasActiveUserCss) {
        rules.push(
          `html:root[data-ag-cs-style]:not([data-ag-cs-code-font="custom"]){--ag-cs-mono-stack:var(--ag-prism-code-font,var(--editor-font-family,'Google Sans Code','Cascadia Code',Consolas,ui-monospace,monospace)) !important;}`
        );
        rules.push(
          `html:root[data-ag-cs-style][data-ag-cs-code-font="default"][data-ag-cs-ligatures="1"],html:root[data-ag-cs-style]:not([data-ag-cs-code-font])[data-ag-cs-ligatures="1"]{--ag-cs-mono-stack:var(--ag-prism-code-font,'JetBrains Mono','Cascadia Code','Fira Code','Google Sans Code',Consolas,ui-monospace,monospace) !important;}`
        );
        rules.push(
          `html:root[data-ag-cs-style][data-ag-cs-code-font="jetbrains"]{--ag-cs-mono-stack:var(--ag-prism-code-font,'JetBrains Mono','Cascadia Code','Fira Code',Consolas,ui-monospace,monospace) !important;}`
        );
        rules.push(
          `html:root[data-ag-cs-style][data-ag-cs-code-font="cascadia"]{--ag-cs-mono-stack:var(--ag-prism-code-font,'Cascadia Code','Cascadia Mono','Fira Code',Consolas,ui-monospace,monospace) !important;}`
        );
        rules.push(
          `html:root[data-ag-cs-style][data-ag-cs-code-font="sfmono"]{--ag-cs-mono-stack:var(--ag-prism-code-font,'SF Mono',SFMono-Regular,Menlo,Monaco,Consolas,ui-monospace,monospace) !important;}`
        );
      }
      rules.push(
        `html[data-ag-cs-style] :is(pre,code,.code-block,.code-line,kbd,[data-lexical-editor="true"] code,.monaco-editor .view-lines,.ag-cs-inline-diff-box pre,.ag-cs-inline-diff-box code,[data-testid="background-task-command"],.ag-prism-thought-code,.ag-prism-thought-pre){font-family:var(--ag-prism-code-font,var(--ag-cs-mono-stack)) !important;}`
      );
      rules.push(
        `html[data-ag-cs-style] :is(pre,code,.code-block,.code-line,.monaco-editor .view-lines,.ag-cs-inline-diff-box pre,.ag-cs-inline-diff-box code) :is(span,div){font-family:inherit !important;}`
      );
    }

    // 5) Negative letter-spacing glyph stacking fix when native xterm terminalFont is active (never sets font-family)
    if (terminalStack) {
      const termSync = getTerminalFontSync();
      const glyphCss =
        termSync && typeof termSync.buildTerminalGlyphStackCss === 'function'
          ? termSync.buildTerminalGlyphStackCss(true)
          : TERMINAL_GLYPH_STACK_CSS;
      if (glyphCss) rules.push(glyphCss);
    }

    return rules.join('\n');
  }

  function upsertManagedStyle(doc, id, cssText, keepLast) {
    const existing = typeof doc.getElementById === 'function' ? doc.getElementById(id) : null;
    if (!cssText) {
      if (existing) {
        try {
          existing.remove?.();
        } catch {}
      }
      return null;
    }
    const host = doc.head || doc.documentElement;
    if (!host) return null;
    let el = existing;
    if (!el) {
      el = doc.createElement('style');
      el.id = id;
      try {
        el.setAttribute?.('data-ag-prism-owned', '1');
      } catch {}
      host.appendChild(el);
    }
    if (el.textContent !== cssText) {
      el.textContent = cssText;
    }
    if (el.parentNode !== host || (keepLast && host.lastElementChild !== el)) {
      host.appendChild(el);
    }
    return el;
  }

  function ensureUserCssLast(doc) {
    if (!doc || typeof doc.getElementById !== 'function') return;
    const host = doc.head || doc.documentElement;
    const userEl = doc.getElementById(USER_CSS_STYLE_ID);
    if (host && userEl && host.lastElementChild !== userEl) {
      try {
        host.appendChild(userEl);
      } catch {}
    }
  }

  const PART_TIP_ID = 'ag-prism-part-portal-tip';
  const PART_TIP_SEL = '.ag-prism-part-add-btn[aria-label], .ag-prism-part-icon-btn[aria-label]';
  let tipBoundDoc = null;
  let tipCleanups = [];
  let tipEl = null;
  let tipAnchor = null;
  let tipTimer = 0;

  function clearTipTimer() {
    if (tipTimer) {
      clearTimeout(tipTimer);
      tipTimer = 0;
    }
  }

  function hidePartTip() {
    clearTipTimer();
    tipAnchor = null;
    if (tipEl) {
      try {
        tipEl.remove?.();
      } catch {}
      tipEl = null;
    }
  }

  function findPartTipBtn(node) {
    const el = node && node.nodeType === 1 ? node : node?.parentElement || null;
    if (!el || typeof el.closest !== 'function') return null;
    return el.closest(PART_TIP_SEL);
  }

  function showPartTip(doc, btn) {
    if (!doc || !doc.body || !btn || btn.isConnected === false) {
      hidePartTip();
      return;
    }
    const label = String(btn.getAttribute?.('aria-label') || '').trim();
    if (!label) {
      hidePartTip();
      return;
    }
    if (!tipEl) {
      tipEl = doc.createElement('div');
      tipEl.id = PART_TIP_ID;
      tipEl.className = 'ag-prism-part-portal-tip';
      tipEl.setAttribute('role', 'tooltip');
      tipEl.setAttribute('translate', 'no');
      tipEl.setAttribute('data-ag-owned', '1');
      tipEl.style.cssText =
        'position:fixed;z-index:2147483647;pointer-events:none;padding:4px 11px;white-space:nowrap;' +
        'font-family:var(--ag-prism-ui-font,var(--font-sans,inherit));font-size:12px;font-weight:400;line-height:1.35;letter-spacing:0.01em;' +
        'background:var(--ag-cs-popover-bg,var(--card,#faf9f7));' +
        'border:1px solid color-mix(in srgb,var(--foreground,#0f172a) 11%,transparent);' +
        'border-radius:9999px;color:var(--foreground,inherit);' +
        'box-shadow:0 2px 8px -2px rgba(15,23,42,.12),0 1px 2px rgba(15,23,42,.05);';
    }
    tipEl.textContent = label;
    if (tipEl.parentNode !== doc.body) {
      doc.body.appendChild(tipEl);
    }
    const win = doc.defaultView || (typeof window !== 'undefined' ? window : null);
    const vw = win?.innerWidth || 1280;
    const vh = win?.innerHeight || 800;
    const a = typeof btn.getBoundingClientRect === 'function' ? btn.getBoundingClientRect() : null;
    if (!a) return;
    tipEl.style.visibility = 'hidden';
    tipEl.style.left = '0px';
    tipEl.style.top = '0px';
    const r = typeof tipEl.getBoundingClientRect === 'function' ? tipEl.getBoundingClientRect() : { width: 72, height: 24 };
    const tipW = r.width || 72;
    const tipH = r.height || 24;
    const cx = a.left + (a.width || 0) / 2;
    const left = Math.max(8, Math.min(cx - tipW / 2, vw - tipW - 8));
    let top = a.top - tipH - 8;
    if (top < 8) top = Math.min(vh - tipH - 8, a.bottom + 8);
    tipEl.style.left = Math.round(left) + 'px';
    tipEl.style.top = Math.round(top) + 'px';
    tipEl.style.visibility = 'visible';
  }

  function schedulePartTip(doc, btn, delayMs) {
    if (!doc || !btn) return;
    if (tipAnchor === btn && tipEl && tipEl.isConnected !== false) return;
    clearTipTimer();
    tipAnchor = btn;
    if (delayMs <= 0) {
      showPartTip(doc, btn);
      return;
    }
    tipTimer = setTimeout(() => {
      tipTimer = 0;
      if (tipAnchor === btn) showPartTip(doc, btn);
    }, delayMs);
    tipTimer?.unref?.();
  }

  function unbindPartTips(doc) {
    hidePartTip();
    while (tipCleanups.length) {
      try {
        tipCleanups.pop()();
      } catch {}
    }
    tipBoundDoc = null;
    if (doc) {
      try {
        doc.getElementById?.(PART_TIP_ID)?.remove?.();
      } catch {}
    }
  }

  function bindPartTips(doc) {
    if (!doc || typeof doc.addEventListener !== 'function') return;
    if (tipBoundDoc === doc) return;
    unbindPartTips(tipBoundDoc);
    tipBoundDoc = doc;
    const win = doc.defaultView || (typeof window !== 'undefined' ? window : null);
    const onOver = (e) => {
      const btn = findPartTipBtn(e?.target);
      if (btn) schedulePartTip(doc, btn, 120);
    };
    const onOut = (e) => {
      if (!tipAnchor) return;
      const rel = e?.relatedTarget;
      if (rel && (tipAnchor === rel || tipAnchor.contains?.(rel))) return;
      hidePartTip();
    };
    const onFocusIn = (e) => {
      const btn = findPartTipBtn(e?.target);
      let vis = false;
      try {
        vis = Boolean(btn && typeof btn.matches === 'function' && btn.matches(':focus-visible'));
      } catch {}
      if (vis) schedulePartTip(doc, btn, 60);
    };
    const onKeyDown = (e) => {
      if (e?.key === 'Escape') hidePartTip();
    };
    const entries = [
      [doc, 'pointerover', onOver, true],
      [doc, 'pointerout', onOut, true],
      [doc, 'pointerdown', hidePartTip, true],
      [doc, 'scroll', hidePartTip, true],
      [doc, 'focusin', onFocusIn, true],
      [doc, 'focusout', hidePartTip, true],
      [doc, 'keydown', onKeyDown, true],
    ];
    if (win && typeof win.addEventListener === 'function') {
      entries.push([win, 'blur', hidePartTip, false]);
    }
    for (let i = 0; i < entries.length; i++) {
      const [t, ev, fn, cap] = entries[i];
      try {
        t.addEventListener(ev, fn, cap);
        tipCleanups.push(() => t.removeEventListener?.(ev, fn, cap));
      } catch {}
    }
  }

  function sync(cfgOverride, customCssPayload, docOverride) {
    const doc = docOverride || (typeof document !== 'undefined' ? document : null);
    if (cfgOverride && typeof cfgOverride === 'object') {
      lastCfg = Object.assign({}, lastCfg, cfgOverride);
    }
    if (customCssPayload && typeof customCssPayload === 'object') {
      lastCustomCssState = Object.assign({}, lastCustomCssState, customCssPayload);
    }
    const cssEnabled = lastCfg.customCss === 'on' || lastCfg.customCss === true;
    if (!doc) {
      return {
        ok: false,
        uiFontActive: false,
        terminalFontActive: false,
        customCssActive: false,
        customCssStatus: cssEnabled ? lastCustomCssState.status || 'missing' : 'disabled',
        terminalUpdated: 0,
      };
    }

    const de = doc.documentElement;
    const uiMode = typeof lastCfg.uiFont === 'string' && lastCfg.uiFont.trim() ? lastCfg.uiFont.trim() : 'default';
    const terminalMode =
      typeof lastCfg.terminalFont === 'string' && lastCfg.terminalFont.trim()
        ? lastCfg.terminalFont.trim()
        : 'default';
    const activeUserCss =
      cssEnabled && lastCustomCssState.status === 'active' && typeof lastCustomCssState.css === 'string'
        ? lastCustomCssState.css.replace(/\0/g, '').trim()
        : '';

    if (de) {
      try {
        if (uiMode !== 'default') {
          if (de.getAttribute?.(UI_FONT_ATTR) !== uiMode) de.setAttribute?.(UI_FONT_ATTR, uiMode);
        } else if (de.hasAttribute?.(UI_FONT_ATTR)) {
          de.removeAttribute?.(UI_FONT_ATTR);
        }
        if (terminalMode !== 'default') {
          if (de.getAttribute?.(TERMINAL_FONT_ATTR) !== terminalMode) {
            de.setAttribute?.(TERMINAL_FONT_ATTR, terminalMode);
          }
        } else if (de.hasAttribute?.(TERMINAL_FONT_ATTR)) {
          de.removeAttribute?.(TERMINAL_FONT_ATTR);
        }
        const cssAttrVal = !cssEnabled
          ? 'off'
          : activeUserCss
            ? 'active'
            : lastCustomCssState.status || 'missing';
        if (de.getAttribute?.(USER_CSS_ATTR) !== cssAttrVal) de.setAttribute?.(USER_CSS_ATTR, cssAttrVal);
      } catch {}
    }

    const uiCss = buildGlobalFontBridgeCss(lastCfg, Boolean(activeUserCss));
    upsertManagedStyle(doc, UI_FONT_STYLE_ID, uiCss, false);
    // Pin user custom.css as the absolute last style element in <head> for highest cascade priority
    upsertManagedStyle(doc, USER_CSS_STYLE_ID, activeUserCss, true);
    ensureUserCssLast(doc);
    bindPartTips(doc);

    const termSync = getTerminalFontSync();
    const termRes = termSync && typeof termSync.sync === 'function' ? termSync.sync(lastCfg, doc) : null;
    const terminalUpdated = termRes && typeof termRes.updated === 'number' ? termRes.updated : 0;

    return {
      ok: true,
      uiFontActive: Boolean(resolveUiFontStack(lastCfg.uiFont, lastCfg.uiFontCustom)),
      terminalFontActive: Boolean(resolveTerminalFontStack(lastCfg)),
      customCssActive: Boolean(activeUserCss),
      customCssStatus: cssEnabled ? lastCustomCssState.status || 'missing' : 'disabled',
      terminalUpdated,
    };
  }

  function getState() {
    return {
      cfg: deepClone(lastCfg),
      customCss: deepClone(lastCustomCssState),
    };
  }

  function destroy(docOverride) {
    const doc = docOverride || (typeof document !== 'undefined' ? document : null);
    unbindPartTips(doc);
    lastCfg = {};
    lastCustomCssState = createInitialCustomCssState();
    const termSync = getTerminalFontSync();
    if (termSync && typeof termSync.dispose === 'function') {
      try {
        termSync.dispose(doc);
      } catch {}
    }
    if (doc) {
      try {
        doc.getElementById?.(UI_FONT_STYLE_ID)?.remove?.();
      } catch {}
      try {
        doc.getElementById?.(USER_CSS_STYLE_ID)?.remove?.();
      } catch {}
      try {
        doc.documentElement?.removeAttribute?.(UI_FONT_ATTR);
      } catch {}
      try {
        doc.documentElement?.removeAttribute?.(TERMINAL_FONT_ATTR);
      } catch {}
      try {
        doc.documentElement?.removeAttribute?.(USER_CSS_ATTR);
      } catch {}
    }
  }

  return {
    UI_FONT_STYLE_ID,
    USER_CSS_STYLE_ID,
    UI_FONT_ATTR,
    TERMINAL_FONT_ATTR,
    USER_CSS_ATTR,
    UI_FONT_PRESETS,
    sanitizeFontFamilyList,
    sanitizeFontFamilyInput,
    resolveUiFontStack,
    resolveTerminalFontStack,
    buildGlobalFontBridgeCss,
    ensureUserCssLast,
    sync,
    getState,
    destroy,
  };
});
