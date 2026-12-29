/* ==========================================================================
   Antigravity Enhance Script for Typora (1.x & 0.9.x 通用)
   功能：
   1. Mermaid 渲染内存级语法容错（绝不修改任何 Markdown 原文）：
      - Typora 1.x (Mermaid 10/11)：将时序图中常见的非标双向箭头 <--> / <->
        自动规范为原生双向箭头 <<->>（<-->> -> <<-->>），实时预览与导出同时生效。
      - Typora 0.9.x (旧版 Mermaid)：额外兼容 autonumber / par 等语法降级。
   2. 仅在启用 Antigravity 主题时（--antigravity-enabled: 1）：
      - 兼容 Typora 0.9.x 渲染 5 色 GitHub Alerts（自动跳过 Typora 1.8+ 原生 .md-alert）；
      - 代码块右上角极简复制按钮 + 侧栏边缘拖拽调宽。
   ========================================================================== */
(function () {
    'use strict';
    if (window.__antigravityEnhance) return;
    window.__antigravityEnhance = true;

    var ZERO_WIDTH_RE = /[\u200B-\u200D\uFEFF]/g;
    var ALERT_LINE_RE = /^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/i;
    var ALERT_EXACT_RE = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]$/i;

    function cleanText(s) {
        return (s || '').replace(ZERO_WIDTH_RE, '');
    }

    /* ----------------------------------------------------------------------
       1. Mermaid 渲染内存级语法容错（原地包裹 mermaidAPI.render / parse）
       ---------------------------------------------------------------------- */
    function isModernMermaidEngine(api) {
        try {
            // Typora 1.x 内置 Mermaid 10/11：存在 window.mermaid.render 或 api.render 为 async 函数
            if (window.mermaid && typeof window.mermaid.render === 'function') return true;
            if (api && typeof api.render === 'function') {
                var fnStr = Function.prototype.toString.call(api.render);
                if (fnStr.indexOf('async') === 0 || fnStr.indexOf('Promise') >= 0) return true;
            }
        } catch (e) {}
        return false;
    }

    function normalizeMermaidCode(raw, isModern) {
        if (!raw || typeof raw !== 'string') return raw;
        var code = raw.replace(ZERO_WIDTH_RE, '');
        var trimmed = code.replace(/^\s+/, '');

        if (/^sequenceDiagram\b/i.test(trimmed)) {
            if (isModern) {
                // Mermaid 10/11 原生支持 <<->> (实线双向) 和 <<-->> (虚线双向)
                // 仅把非标 <--> / <-> / <-->> 自动规范为合法双向箭头
                code = code.replace(
                    /^([ \t]*[^\s<>:\-][^\r\n<>:\-]*?)[ \t]*(<-->>)[ \t]*([^\s<>:\-][^\r\n:]*?)[ \t]*:[ \t]*(.*)$/gm,
                    function (_, a, _op, b, msg) {
                        return a + '<<-->>' + b + ': ' + msg;
                    }
                );
                code = code.replace(
                    /^([ \t]*[^\s<>:\-][^\r\n<>:\-]*?)[ \t]*(<-->|<->)[ \t]*([^\s<>:\-][^\r\n:]*?)[ \t]*:[ \t]*(.*)$/gm,
                    function (_, a, _op, b, msg) {
                        return a + '<<->>' + b + ': ' + msg;
                    }
                );
            } else {
                // 兼容 Typora 0.9.x 旧版 Mermaid 引擎
                code = code.replace(/^[ \t]*autonumber[ \t]*$/gim, '');
                code = code.replace(/^([ \t]*)par\b/gim, '$1opt');
                code = code.replace(/^([ \t]*)and\b/gim, '$1else');
                code = code.replace(
                    /^([ \t]*[^\s<>:\-][^\r\n<>:\-]*?)[ \t]*(<<?-->>|<-->>)[ \t]*([^\s<>:\-][^\r\n:]*?)[ \t]*:[ \t]*(.*)$/gm,
                    function (_, a, _op, b, msg) {
                        return a + '-->>' + b + ': \u21c4 ' + msg;
                    }
                );
                code = code.replace(
                    /^([ \t]*[^\s<>:\-][^\r\n<>:\-]*?)[ \t]*(<<?->>|<-->|<->)[ \t]*([^\s<>:\-][^\r\n:]*?)[ \t]*:[ \t]*(.*)$/gm,
                    function (_, a, _op, b, msg) {
                        return a + '->>' + b + ': \u21c4 ' + msg;
                    }
                );
            }
        }
        return code;
    }

    function isDarkModeNow() {
        try {
            var v = getComputedStyle(document.documentElement).getPropertyValue('--is-dark').trim().toLowerCase();
            if (v === 'true' || v === '1') return true;
            if (v === 'false' || v === '0') return false;
        } catch (e) {}
        return false;
    }

    function isAgEnabledNow() {
        try {
            return getComputedStyle(document.documentElement).getPropertyValue('--antigravity-enabled').trim() === '1';
        } catch (e) {
            return false;
        }
    }

    function enhanceMermaidInitConfig(cfg) {
        if (!isAgEnabledNow()) return cfg;
        var dark = isDarkModeNow();
        var fontSans = '"Inter","Segoe UI","Microsoft YaHei UI","Microsoft YaHei","PingFang SC",sans-serif';
        var next = {};
        if (cfg && typeof cfg === 'object') {
            for (var k in cfg) {
                if (Object.prototype.hasOwnProperty.call(cfg, k)) next[k] = cfg[k];
            }
        }
        next.theme = 'base';
        next.fontFamily = fontSans;
        // 启用 Mermaid 11 内置 ELK 正交分层布局引擎，1:1 复刻 Antigravity 横平竖直专业架构图质感
        next.layout = 'elk';
        next.elk = {
            mergeEdges: false,
            straightenEdges: true,
            lineHops: false,
            nodePlacementStrategy: 'NETWORK_SIMPLEX'
        };
        var prevFlow = (next.flowchart && typeof next.flowchart === 'object') ? next.flowchart : {};
        var nextFlow = {};
        for (var fk in prevFlow) {
            if (Object.prototype.hasOwnProperty.call(prevFlow, fk)) nextFlow[fk] = prevFlow[fk];
        }
        // 解除 Typora 默认 flowchart.layout="dagre" 和 120px 窄节点折行限制，启用 ELK 正交横平竖直布局
        nextFlow.layout = 'elk';
        nextFlow.htmlLabels = true;
        nextFlow.useMaxWidth = true;
        nextFlow.wrappingWidth = 600;
        nextFlow.padding = 16;
        nextFlow.nodeSpacing = 40;
        nextFlow.rankSpacing = 52;
        nextFlow.subGraphTitleMargin = { top: 8, bottom: 12 };
        next.flowchart = nextFlow;
        next.themeVariables = dark ? {
            darkMode: true,
            background: '#121213',
            fontFamily: fontSans,
            fontSize: '13px',
            primaryColor: '#1f2024',
            primaryTextColor: '#e6e7eb',
            primaryBorderColor: '#353841',
            secondaryColor: '#1a1b1f',
            secondaryTextColor: '#e6e7eb',
            secondaryBorderColor: '#2c2f37',
            tertiaryColor: '#16171a',
            tertiaryTextColor: '#e6e7eb',
            tertiaryBorderColor: '#2c2f37',
            lineColor: '#767a86',
            textColor: '#e6e7eb',
            mainBkg: '#1f2024',
            nodeBorder: '#353841',
            clusterBkg: '#16171a',
            clusterBorder: '#2c2f37',
            defaultLinkColor: '#767a86',
            titleColor: '#eef0f3',
            edgeLabelBackground: '#121213',
            actorBkg: '#1f2024',
            actorBorder: '#353841',
            actorTextColor: '#e6e7eb',
            actorLineColor: '#484b54',
            signalColor: '#8d919d',
            signalTextColor: '#e6e7eb',
            labelBoxBkgColor: '#1f2024',
            labelBoxBorderColor: '#353841',
            labelTextColor: '#e6e7eb',
            loopTextColor: '#c8cbd2',
            noteBkgColor: '#262218',
            noteBorderColor: '#7a622a',
            noteTextColor: '#efe0b9',
            activationBkgColor: '#252932',
            activationBorderColor: '#4a5060',
            sequenceNumberColor: '#111214'
        } : {
            darkMode: false,
            background: '#f8f9fb',
            fontFamily: fontSans,
            fontSize: '13px',
            primaryColor: '#ffffff',
            primaryTextColor: '#1f2328',
            primaryBorderColor: '#cfd7e3',
            secondaryColor: '#f4f6f9',
            secondaryTextColor: '#1f2328',
            secondaryBorderColor: '#cbd5e1',
            tertiaryColor: '#f8fafc',
            tertiaryTextColor: '#1f2328',
            tertiaryBorderColor: '#cbd5e1',
            lineColor: '#64748b',
            textColor: '#1f2328',
            mainBkg: '#ffffff',
            nodeBorder: '#cfd7e3',
            clusterBkg: '#f4f6f9',
            clusterBorder: '#cbd5e1',
            defaultLinkColor: '#64748b',
            titleColor: '#111114',
            edgeLabelBackground: '#f8f9fb',
            actorBkg: '#ffffff',
            actorBorder: '#cfd7e3',
            actorTextColor: '#1f2328',
            actorLineColor: '#94a3b8',
            signalColor: '#475569',
            signalTextColor: '#1f2328',
            labelBoxBkgColor: '#ffffff',
            labelBoxBorderColor: '#cfd7e3',
            labelTextColor: '#1f2328',
            loopTextColor: '#334155',
            noteBkgColor: '#fef9e7',
            noteBorderColor: '#e5c97b',
            noteTextColor: '#4a3b00',
            sequenceNumberColor: '#ffffff'
        };
        return next;
    }

    function wrapMermaidApi(api) {
        if (!api || typeof api !== 'object' || api.__agMermaidWrapped) return api;
        var modern = isModernMermaidEngine(api);

        // 使用空壳对象 {} 作为 Proxy target，彻底绕过冻结对象 (non-configurable & read-only) 的 Proxy 不变量限制
        if (typeof Proxy === 'function') {
            var renderCache = null;
            var parseCache = null;
            var initCache = null;
            var shell = Object.create(null);
            return new Proxy(shell, {
                get: function (_target, prop) {
                    if (prop === '__agMermaidWrapped') return true;
                    if (prop === 'initialize' && typeof api.initialize === 'function') {
                        if (!initCache) {
                            initCache = function (cfg) {
                                return api.initialize.call(api, enhanceMermaidInitConfig(cfg));
                            };
                        }
                        return initCache;
                    }
                    if (prop === 'render' && typeof api.render === 'function') {
                        if (!renderCache) {
                            renderCache = function () {
                                var args = Array.prototype.slice.call(arguments);
                                if (args.length >= 2 && typeof args[1] === 'string') {
                                    args[1] = normalizeMermaidCode(args[1], modern);
                                }
                                return api.render.apply(api, args);
                            };
                        }
                        return renderCache;
                    }
                    if (prop === 'parse' && typeof api.parse === 'function') {
                        if (!parseCache) {
                            parseCache = function () {
                                var args = Array.prototype.slice.call(arguments);
                                if (args.length >= 1 && typeof args[0] === 'string') {
                                    args[0] = normalizeMermaidCode(args[0], modern);
                                }
                                return api.parse.apply(api, args);
                            };
                        }
                        return parseCache;
                    }
                    var val = api[prop];
                    return typeof val === 'function' ? val.bind(api) : val;
                },
                set: function (_target, prop, value) {
                    try { api[prop] = value; } catch (e) { shell[prop] = value; }
                    return true;
                },
                has: function (_target, prop) {
                    return prop in api || prop in shell;
                },
                ownKeys: function () {
                    return Object.keys(api);
                },
                getOwnPropertyDescriptor: function (_target, prop) {
                    if (prop in api) {
                        return { configurable: true, enumerable: true, value: api[prop] };
                    }
                    return undefined;
                }
            });
        }

        // 兼容无 Proxy 的极旧环境：原地包裹
        try {
            if (typeof api.render === 'function') {
                var origRender = api.render;
                api.render = function () {
                    var args = Array.prototype.slice.call(arguments);
                    if (args.length >= 2 && typeof args[1] === 'string') {
                        args[1] = normalizeMermaidCode(args[1], modern);
                    }
                    return origRender.apply(this, args);
                };
            }
            if (typeof api.parse === 'function') {
                var origParse = api.parse;
                api.parse = function () {
                    var args = Array.prototype.slice.call(arguments);
                    if (args.length >= 1 && typeof args[0] === 'string') {
                        args[0] = normalizeMermaidCode(args[0], modern);
                    }
                    return origParse.apply(this, args);
                };
            }
            api.__agMermaidWrapped = true;
        } catch (e) {}
        return api;
    }

    function installMermaidHook() {
        var currentApi = window.mermaidAPI ? wrapMermaidApi(window.mermaidAPI) : undefined;
        try {
            Object.defineProperty(window, 'mermaidAPI', {
                configurable: true,
                enumerable: true,
                get: function () {
                    return currentApi;
                },
                set: function (val) {
                    currentApi = val ? wrapMermaidApi(val) : val;
                }
            });
        } catch (e) {
            // 兜底：若无法 defineProperty，则定时检查包裹
            var tries = 0;
            var timer = setInterval(function () {
                if (window.mermaidAPI) wrapMermaidApi(window.mermaidAPI);
                if (++tries > 40) clearInterval(timer);
            }, 300);
        }
    }

    installMermaidHook();

    /* ----------------------------------------------------------------------
       2. GitHub Alerts (0.9.x) + 代码复制 + 侧栏拖拽（仅 Antigravity 主题生效）
       ---------------------------------------------------------------------- */
    function firstDirectP(bq) {
        var ch = bq.children;
        for (var i = 0; i < ch.length; i++) {
            if (ch[i].tagName === 'P') return ch[i];
        }
        return null;
    }

    function start() {
        var write = document.getElementById('write');
        var reader = document.querySelector('content');
        if (!write || !reader) return;

        var refreshTimer = null;
        var alertTimer = null;
        var seen = [];

        function enabled() {
            try {
                return getComputedStyle(document.documentElement)
                    .getPropertyValue('--antigravity-enabled')
                    .trim() === '1';
            } catch (e) {
                return false;
            }
        }

        function isSelectionInside(el) {
            try {
                var sel = window.getSelection && window.getSelection();
                if (!sel || !sel.rangeCount) return false;
                var node = sel.anchorNode;
                return !!(node && el.contains(node));
            } catch (e) {
                return false;
            }
        }

        function clearAlertMarks(bq) {
            if (bq.hasAttribute('data-ag-alert')) bq.removeAttribute('data-ag-alert');
            if (bq.classList.contains('ag-alert-editing')) bq.classList.remove('ag-alert-editing');
            var srcs = bq.querySelectorAll('[data-ag-alert-src], [data-ag-alert-firstline]');
            for (var i = 0; i < srcs.length; i++) {
                srcs[i].removeAttribute('data-ag-alert-src');
                srcs[i].removeAttribute('data-ag-alert-firstline');
            }
        }

        function clearAllAlerts() {
            var bqs = write.querySelectorAll('blockquote[data-ag-alert], blockquote.ag-alert-editing');
            for (var i = 0; i < bqs.length; i++) clearAlertMarks(bqs[i]);
        }

        function markAlertSrc(firstP) {
            var old = firstP.querySelectorAll('[data-ag-alert-src]');
            for (var i = 0; i < old.length; i++) old[i].removeAttribute('data-ag-alert-src');
            if (firstP.hasAttribute('data-ag-alert-src')) firstP.removeAttribute('data-ag-alert-src');
            if (firstP.hasAttribute('data-ag-alert-firstline')) firstP.removeAttribute('data-ag-alert-firstline');

            if (ALERT_EXACT_RE.test(cleanText(firstP.textContent).trim())) {
                firstP.setAttribute('data-ag-alert-src', '1');
                return;
            }

            var br = firstP.querySelector('br');
            if (br) {
                var brTop = br;
                while (brTop && brTop.parentNode !== firstP) brTop = brTop.parentNode;
                if (brTop) {
                    var acc = '';
                    var elems = [];
                    var cur = firstP.firstChild;
                    var safe = true;
                    while (cur && cur !== brTop) {
                        var rawTxt = cleanText(cur.textContent);
                        acc += rawTxt;
                        if (cur.nodeType === 1) elems.push(cur);
                        else if (rawTxt.trim() !== '') safe = false;
                        cur = cur.nextSibling;
                    }
                    var brTopText = cleanText(brTop.textContent);
                    if (safe && ALERT_EXACT_RE.test(acc.trim()) && elems.length > 0) {
                        for (var k = 0; k < elems.length; k++) elems[k].setAttribute('data-ag-alert-src', '1');
                        if (brTopText.trim() === '') brTop.setAttribute('data-ag-alert-src', '1');
                        else br.setAttribute('data-ag-alert-src', '1');
                        return;
                    }
                }
            }

            firstP.setAttribute('data-ag-alert-firstline', '1');
        }

        function scanAlerts() {
            if (!enabled()) {
                clearAllAlerts();
                return;
            }
            var bqs = write.querySelectorAll('blockquote');
            for (var i = 0; i < bqs.length; i++) {
                var bq = bqs[i];
                // 跳过 Typora 1.8+ 已原生渲染为 .md-alert 的节点
                if (bq.classList.contains('md-alert') || (bq.closest && bq.closest('.md-alert'))) {
                    clearAlertMarks(bq);
                    continue;
                }
                var firstP = firstDirectP(bq);
                if (!firstP) {
                    clearAlertMarks(bq);
                    continue;
                }
                var text = cleanText(firstP.textContent);
                var m = text.match(ALERT_LINE_RE);
                if (!m) {
                    clearAlertMarks(bq);
                    continue;
                }
                var kind = m[1].toLowerCase();
                if (bq.getAttribute('data-ag-alert') !== kind) {
                    bq.setAttribute('data-ag-alert', kind);
                }
                var editing = bq.classList.contains('md-focus') ||
                    !!bq.querySelector('.md-focus') ||
                    isSelectionInside(bq);
                if (editing) {
                    if (!bq.classList.contains('ag-alert-editing')) bq.classList.add('ag-alert-editing');
                } else {
                    if (bq.classList.contains('ag-alert-editing')) bq.classList.remove('ag-alert-editing');
                }
                markAlertSrc(firstP);
            }
        }

        function scheduleAlerts() {
            clearTimeout(alertTimer);
            alertTimer = setTimeout(scanAlerts, 40);
        }

        /* CodeMirror 刷新 */
        function refresh(force) {
            if (!enabled()) return;
            seen = seen.filter(function (cm) { return document.documentElement.contains(cm.getWrapperElement()); });
            Array.prototype.forEach.call(write.querySelectorAll('.CodeMirror'), function (element) {
                var cm = element.CodeMirror;
                if (cm && (force || seen.indexOf(cm) < 0)) {
                    if (seen.indexOf(cm) < 0) seen.push(cm);
                    cm.refresh();
                }
            });
            placeCopy();
        }

        function scheduleRefresh(force) {
            clearTimeout(refreshTimer);
            refreshTimer = setTimeout(function () { refresh(force); }, 100);
        }

        /* 侧栏拖拽调宽 */
        var handle = document.createElement('div');
        handle.id = 'ag-sidebar-resizer';
        handle.setAttribute('role', 'separator');
        handle.setAttribute('aria-label', '拖动调整侧边栏宽度');
        handle.setAttribute('aria-orientation', 'vertical');
        handle.title = '拖动调节侧栏宽度；双击恢复默认';
        document.body.appendChild(handle);

        function limits() { return { min: 196, max: Math.max(196, Math.min(560, innerWidth - 360)) }; }
        function currentWidth() {
            return parseInt(getComputedStyle(document.documentElement).getPropertyValue('--sidebar-width'), 10) || 260;
        }
        function setWidth(value, persist) {
            var range = limits();
            value = Math.round(Math.max(range.min, Math.min(range.max, value)));
            var library = window.File && window.File.editor && window.File.editor.library;
            if (library && library.setSidebarWidth) library.setSidebarWidth(value, !!persist);
            else document.documentElement.style.setProperty('--sidebar-width', value + 'px');
            if (persist) { try { localStorage.setItem('ag-sidebar-width', String(value)); } catch (ignore) {} }
            window.dispatchEvent(new Event('resize'));
            scheduleRefresh(true);
        }

        var dragging = false, pending, rafId;
        function onMove(ev) {
            if (!dragging) return;
            ev.preventDefault();
            pending = ev.clientX;
            if (!rafId) {
                rafId = requestAnimationFrame(function () {
                    rafId = null;
                    if (dragging) setWidth(pending, false);
                });
            }
        }
        function onUp() {
            if (!dragging) return;
            dragging = false;
            if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
            document.body.classList.remove('ag-sidebar-resizing');
            document.removeEventListener('mousemove', onMove, true);
            document.removeEventListener('mouseup', onUp, true);
            window.removeEventListener('blur', onUp);
            setWidth(pending, true);
        }
        handle.addEventListener('mousedown', function (ev) {
            if (ev.button || !enabled()) return;
            ev.preventDefault();
            dragging = true;
            pending = currentWidth();
            document.body.classList.add('ag-sidebar-resizing');
            document.addEventListener('mousemove', onMove, true);
            document.addEventListener('mouseup', onUp, true);
            window.addEventListener('blur', onUp);
        });
        handle.addEventListener('dblclick', function () { setWidth(260, true); });

        /* 代码块右上角极简复制按钮（普通代码块显示；已渲染的 Mermaid 图表交给专用图表工具条） */
        var copyBtn = document.createElement('button');
        copyBtn.id = 'ag-code-copy';
        copyBtn.type = 'button';
        copyBtn.textContent = '复制';
        copyBtn.setAttribute('aria-label', '复制代码');
        copyBtn.hidden = true;
        document.body.appendChild(copyBtn);

        function isRenderedMermaidFence(fence) {
            if (!fence || fence.getAttribute('lang') !== 'mermaid') return false;
            var svg = fence.querySelector('.md-diagram-panel svg');
            return !!svg;
        }

        var activeFence = null, hideTimer = null, labelTimer = null;
        function fenceOf(target) {
            while (target && target !== write) {
                if (target.nodeType === 1 && target.classList.contains('md-fences')) return target;
                target = target.parentNode;
            }
            return null;
        }
        function placeCopy() {
            if (!activeFence || !document.documentElement.contains(activeFence) || !enabled() || isRenderedMermaidFence(activeFence)) {
                copyBtn.hidden = true;
                return;
            }
            var rect = activeFence.getBoundingClientRect();
            var area = reader.getBoundingClientRect();
            if (rect.top < area.top || rect.top + 34 > area.bottom) {
                copyBtn.hidden = true;
                return;
            }
            var tooltip = activeFence.querySelector('.code-tooltip');
            var editingLang = tooltip && getComputedStyle(tooltip).display !== 'none' && getComputedStyle(tooltip).visibility !== 'hidden';
            copyBtn.style.top = (rect.top + 6) + 'px';
            copyBtn.style.left = Math.max(rect.left + 72, rect.right - (editingLang ? 176 : 58)) + 'px';
            copyBtn.hidden = false;
        }
        function showFence(fence) {
            clearTimeout(hideTimer);
            if (isRenderedMermaidFence(fence)) {
                activeFence = null;
                copyBtn.hidden = true;
                return;
            }
            if (activeFence !== fence) {
                copyBtn.textContent = '复制';
                clearTimeout(labelTimer);
            }
            activeFence = fence;
            placeCopy();
        }
        function hideSoon() {
            clearTimeout(hideTimer);
            hideTimer = setTimeout(function () {
                activeFence = null;
                copyBtn.hidden = true;
            }, 180);
        }
        write.addEventListener('mouseover', function (ev) { var f = fenceOf(ev.target); if (f) showFence(f); });
        write.addEventListener('mouseout', function (ev) {
            var f = fenceOf(ev.target);
            if (f && !f.contains(ev.relatedTarget) && ev.relatedTarget !== copyBtn) hideSoon();
        });
        write.addEventListener('focusin', function (ev) { var f = fenceOf(ev.target); if (f) showFence(f); });
        copyBtn.addEventListener('mouseenter', function () { clearTimeout(hideTimer); });
        copyBtn.addEventListener('mouseleave', hideSoon);
        reader.addEventListener('scroll', placeCopy);
        copyBtn.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
        copyBtn.addEventListener('click', function () {
            if (!activeFence) return;
            var wrapper = activeFence.querySelector('.CodeMirror');
            var cm = wrapper && wrapper.CodeMirror;
            if (!cm || typeof cm.getValue !== 'function') return;
            var text = cm.getValue();
            var ok = false;
            try {
                if (typeof window.reqnode === 'function') {
                    var cb = window.reqnode('electron').clipboard;
                    if (cb && cb.writeText) { cb.writeText(text); ok = true; }
                }
            } catch (ignore) {}
            if (!ok) {
                var ta = document.createElement('textarea');
                ta.value = text;
                ta.style.cssText = 'position:fixed;top:-10000px;left:0;';
                document.body.appendChild(ta);
                ta.select();
                try { ok = document.execCommand('copy'); } catch (ignore) {}
                document.body.removeChild(ta);
            }
            copyBtn.textContent = ok ? '已复制' : '失败';
            clearTimeout(labelTimer);
            labelTimer = setTimeout(function () { copyBtn.textContent = '复制'; }, 1600);
        });

        /* ==================================================================
           Mermaid 图表增强：Ctrl+滚轮缩放 + 全屏看大图 + 白底高清 2x 复制/导出 PNG
           ================================================================== */
        var dgToolbar = document.createElement('div');
        dgToolbar.id = 'ag-diagram-toolbar';
        dgToolbar.hidden = true;
        dgToolbar.innerHTML =
            '<button type="button" data-act="zoom-out" title="缩小 (Ctrl + 滚轮下)">−</button>' +
            '<button type="button" data-act="zoom-reset" class="ag-dg-zoom-val" title="点击重置为 100%">100%</button>' +
            '<button type="button" data-act="zoom-in" title="放大 (Ctrl + 滚轮上)">+</button>' +
            '<span class="ag-dg-sep"></span>' +
            '<button type="button" data-act="fullscreen" title="全屏看大图（支持滚轮缩放与鼠标拖拽）">看大图</button>' +
            '<button type="button" data-act="copy-img" title="复制为浅色白底高清 PNG 图片">复制图</button>' +
            '<button type="button" data-act="export-png" title="导出为浅色白底高清 PNG 文件">导出PNG</button>';
        document.body.appendChild(dgToolbar);

        var dgModal = document.createElement('div');
        dgModal.id = 'ag-diagram-modal';
        dgModal.hidden = true;
        dgModal.innerHTML =
            '<div class="ag-modal-card">' +
                '<div class="ag-modal-title-pill" id="ag-modal-title-text">Mermaid 图表预览</div>' +
                '<div class="ag-modal-floating-bar">' +
                    '<button type="button" data-mact="zoom-out" title="缩小">−</button>' +
                    '<button type="button" data-mact="zoom-fit" id="ag-modal-zoom-val" title="点击自适应全览">100%</button>' +
                    '<button type="button" data-mact="zoom-in" title="放大">+</button>' +
                    '<button type="button" data-mact="zoom-100" title="原始 1:1 尺寸">1:1</button>' +
                    '<span class="ag-dg-sep"></span>' +
                    '<button type="button" data-mact="copy-img" class="ag-modal-primary" title="复制浅色白底 2x 高清 PNG">复制白底图</button>' +
                    '<button type="button" data-mact="export-png" title="导出浅色白底 2x 高清 PNG 文件">导出PNG</button>' +
                    '<span class="ag-dg-sep"></span>' +
                    '<button type="button" data-mact="close" title="关闭 (Esc)">✕</button>' +
                '</div>' +
                '<div class="ag-modal-stage" id="ag-modal-stage">' +
                    '<div class="ag-modal-canvas" id="ag-modal-canvas"></div>' +
                '</div>' +
                '<div class="ag-modal-hint-pill">滚轮缩放 · 按住左键拖拽 · 双击自适应 · 点击空白或按 Esc 退出</div>' +
            '</div>';
        document.body.appendChild(dgModal);

        var modalStage = dgModal.querySelector('#ag-modal-stage');
        var modalCanvas = dgModal.querySelector('#ag-modal-canvas');
        var modalTitleText = dgModal.querySelector('#ag-modal-title-text');
        var modalZoomVal = dgModal.querySelector('#ag-modal-zoom-val');

        var activeDgFence = null;
        var dgHideTimer = null;
        var modalFence = null;
        var modalScale = 1;
        var modalX = 0;
        var modalY = 0;
        var modalNaturalW = 800;
        var modalNaturalH = 400;
        var modalDragging = false;
        var modalDragStartX = 0;
        var modalDragStartY = 0;
        var modalOriginX = 0;
        var modalOriginY = 0;

        function getSvgDimensions(svg) {
            var vb = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/);
            var w = 0, h = 0;
            if (vb.length === 4) {
                w = parseFloat(vb[2]) || 0;
                h = parseFloat(vb[3]) || 0;
            }
            if (!(w > 0 && h > 0)) {
                w = parseFloat(svg.getAttribute('width')) || 0;
                h = parseFloat(svg.getAttribute('height')) || 0;
            }
            if (!(w > 0 && h > 0)) {
                var r = svg.getBoundingClientRect();
                w = r.width || 800;
                h = r.height || 400;
            }
            return { width: w, height: h };
        }

        function findNearestHeadingText(fence) {
            var cur = fence ? fence.previousElementSibling : null;
            var steps = 0;
            while (cur && steps < 12) {
                if (/^H[1-6]$/.test(cur.tagName)) {
                    var t = cleanText(cur.textContent).trim();
                    if (t) return t;
                }
                cur = cur.previousElementSibling;
                steps++;
            }
            return 'mermaid-diagram';
        }

        function sanitizeFilename(name) {
            var safe = (name || 'mermaid-diagram')
                .replace(/[\\/:*?"<>|]+/g, '-')
                .replace(/\s+/g, '-')
                .replace(/-+/g, '-')
                .replace(/^-|-$/g, '');
            if (safe.length > 64) safe = safe.slice(0, 64);
            return (safe || 'mermaid-diagram') + '.png';
        }

        function getPanelZoom(panel) {
            return (panel && typeof panel.__agZoom === 'number' && !isNaN(panel.__agZoom)) ? panel.__agZoom : 1;
        }

        function updateToolbarZoomLabel(panel) {
            var btn = dgToolbar.querySelector('.ag-dg-zoom-val');
            if (btn) btn.textContent = Math.round(getPanelZoom(panel) * 100) + '%';
        }

        function applyPanelZoom(panel, newZoom) {
            if (!panel) return;
            var svg = panel.querySelector('svg');
            if (!svg) return;
            var z = Math.max(0.4, Math.min(4.0, Math.round(newZoom * 100) / 100));
            if (Math.abs(z - 1) < 0.03) z = 1;
            panel.__agZoom = z;

            if (z === 1) {
                panel.removeAttribute('data-ag-zoomed');
                svg.style.removeProperty('width');
                svg.style.removeProperty('max-width');
            } else {
                var dim = getSvgDimensions(svg);
                var availW = Math.max(240, panel.clientWidth - 36);
                var availH = Math.max(240, window.innerHeight - 180);
                var fitScale = Math.min(1, availW / Math.max(1, dim.width), availH / Math.max(1, dim.height));
                var baseW = dim.width * fitScale;
                panel.setAttribute('data-ag-zoomed', '1');
                svg.style.maxWidth = 'none';
                svg.style.width = Math.round(baseW * z) + 'px';
            }
            updateToolbarZoomLabel(panel);
        }

        function placeDgToolbar() {
            if (!activeDgFence || !document.documentElement.contains(activeDgFence) || !enabled() || !isRenderedMermaidFence(activeDgFence)) {
                dgToolbar.hidden = true;
                return;
            }
            var rect = activeDgFence.getBoundingClientRect();
            var area = reader.getBoundingClientRect();
            if (rect.bottom < area.top + 36 || rect.top > area.bottom - 20) {
                dgToolbar.hidden = true;
                return;
            }
            var panel = activeDgFence.querySelector('.md-diagram-panel');
            updateToolbarZoomLabel(panel);
            dgToolbar.hidden = false;
            var tbW = dgToolbar.offsetWidth || 276;
            var topPos = Math.max(area.top + 10, rect.top + 10);
            var leftPos = Math.max(rect.left + 14, rect.right - tbW - 12);
            dgToolbar.style.top = topPos + 'px';
            dgToolbar.style.left = leftPos + 'px';
        }

        function showDgFence(fence) {
            clearTimeout(dgHideTimer);
            activeDgFence = fence;
            placeDgToolbar();
        }

        function hideDgSoon() {
            clearTimeout(dgHideTimer);
            dgHideTimer = setTimeout(function () {
                activeDgFence = null;
                dgToolbar.hidden = true;
            }, 220);
        }

        write.addEventListener('mouseover', function (ev) {
            var f = fenceOf(ev.target);
            if (f && isRenderedMermaidFence(f)) showDgFence(f);
        });
        write.addEventListener('mouseout', function (ev) {
            var f = fenceOf(ev.target);
            if (f && f === activeDgFence && !f.contains(ev.relatedTarget) && !dgToolbar.contains(ev.relatedTarget)) {
                hideDgSoon();
            }
        });
        dgToolbar.addEventListener('mouseenter', function () { clearTimeout(dgHideTimer); });
        dgToolbar.addEventListener('mouseleave', hideDgSoon);
        dgToolbar.addEventListener('mousedown', function (ev) { ev.preventDefault(); ev.stopPropagation(); });
        reader.addEventListener('scroll', placeDgToolbar);

        // 行内 Ctrl + 滚轮缩放 Mermaid 图表（阻止冒泡，不触发 Typora 全局缩放）
        document.addEventListener('wheel', function (ev) {
            if (!ev.ctrlKey || !enabled()) return;
            if (!dgModal.hidden) return;
            var target = ev.target;
            var panel = null;
            while (target && target !== document.body) {
                if (target.nodeType === 1 && target.classList.contains('md-diagram-panel')) {
                    panel = target;
                    break;
                }
                target = target.parentNode;
            }
            if (!panel || !panel.querySelector('svg')) return;
            ev.preventDefault();
            ev.stopPropagation();
            var cur = getPanelZoom(panel);
            var factor = ev.deltaY < 0 ? 1.15 : (1 / 1.15);
            applyPanelZoom(panel, cur * factor);
            var f = fenceOf(panel);
            if (f) showDgFence(f);
        }, { passive: false, capture: true });

        /* ---- SVG ID 重命名（避免弹窗/导出 SVG 与正文 SVG 共享 marker/clipPath ID） ---- */
        function cloneSvgWithUniqueIds(origSvg, prefix) {
            var clone = origSvg.cloneNode(true);
            var oldRootId = clone.getAttribute('id') || '';
            var idMap = {};
            var allWithId = clone.querySelectorAll('[id]');
            if (oldRootId) {
                idMap[oldRootId] = prefix + oldRootId;
                clone.setAttribute('id', idMap[oldRootId]);
            }
            for (var i = 0; i < allWithId.length; i++) {
                var oldId = allWithId[i].getAttribute('id');
                if (oldId) {
                    var newId = prefix + oldId;
                    idMap[oldId] = newId;
                    allWithId[i].setAttribute('id', newId);
                }
            }
            // 更新所有 style 标签与 url(#...) / href="#..." 引用
            var styles = clone.querySelectorAll('style');
            for (var s = 0; s < styles.length; s++) {
                var css = styles[s].textContent || '';
                if (oldRootId) {
                    css = css.split('#' + oldRootId).join('#' + idMap[oldRootId]);
                }
                styles[s].textContent = css;
            }
            var elems = clone.querySelectorAll('*');
            var urlAttrs = ['marker-start', 'marker-mid', 'marker-end', 'clip-path', 'mask', 'filter', 'fill', 'stroke'];
            for (var j = 0; j < elems.length; j++) {
                var el = elems[j];
                for (var a = 0; a < urlAttrs.length; a++) {
                    var av = el.getAttribute(urlAttrs[a]);
                    if (av && av.indexOf('url(#') >= 0) {
                        el.setAttribute(urlAttrs[a], av.replace(/url\(#([^)]+)\)/g, function (m, refId) {
                            return idMap[refId] ? 'url(#' + idMap[refId] + ')' : m;
                        }));
                    }
                }
                var href = el.getAttribute('href') || el.getAttribute('xlink:href');
                if (href && href.charAt(0) === '#') {
                    var ref = href.slice(1);
                    if (idMap[ref]) {
                        if (el.hasAttribute('href')) el.setAttribute('href', '#' + idMap[ref]);
                        if (el.hasAttribute('xlink:href')) el.setAttribute('xlink:href', '#' + idMap[ref]);
                    }
                }
            }
            return clone;
        }

        /* ---- 固定浅色白底高清 2x PNG 渲染管线（自动防 Tainted Canvas） ---- */
        function buildLightExportStyle(rootId) {
            var p = rootId ? ('#' + rootId) : 'svg';
            var font = '"Inter","Segoe UI","Microsoft YaHei UI","Microsoft YaHei","PingFang SC",sans-serif';
            return [
                p + ' { background: #ffffff !important; font-family: ' + font + ' !important; font-size: 12.5px !important; line-height: 1.35 !important; letter-spacing: 0 !important; }',
                p + ' foreignObject { overflow: visible !important; }',
                p + ' .node rect, ' + p + ' .node circle, ' + p + ' .node ellipse, ' + p + ' .node polygon, ' + p + ' .node path { fill: #f5f8fc !important; stroke: #8aaad4 !important; stroke-width: 1.2px !important; }',
                p + ' .label, ' + p + ' .nodeLabel, ' + p + ' .node text, ' + p + ' .node tspan, ' + p + ' .node foreignObject, ' + p + ' .node foreignObject div, ' + p + ' .node foreignObject span, ' + p + ' .node foreignObject p { color: #1f2328 !important; fill: #1f2328 !important; font-family: ' + font + ' !important; font-size: 12.5px !important; line-height: 1.32 !important; letter-spacing: 0 !important; }',
                p + ' .edgePath .path, ' + p + ' .flowchart-link, ' + p + ' .relation, ' + p + ' .transition { stroke: #475569 !important; stroke-width: 1.35px !important; fill: none !important; }',
                p + ' marker path, ' + p + ' #arrowhead, ' + p + ' .arrowheadPath, ' + p + ' #crosshead path { fill: #475569 !important; stroke: #475569 !important; }',
                p + ' .edgeLabel, ' + p + ' .edgeLabel rect, ' + p + ' .edgeLabel span, ' + p + ' .edgeLabel div, ' + p + ' .edgeLabel p { background-color: #ffffff !important; fill: #ffffff !important; color: #1f2328 !important; font-family: ' + font + ' !important; font-size: 11.5px !important; line-height: 1.3 !important; letter-spacing: 0 !important; }',
                p + ' .edgeLabel text { fill: #1f2328 !important; font-size: 11.5px !important; }',
                p + ' .cluster rect { fill: #f8fafc !important; stroke: #cbd5e1 !important; stroke-width: 1.1px !important; }',
                p + ' .cluster text, ' + p + ' .cluster span, ' + p + ' .cluster div, ' + p + ' .cluster-label span, ' + p + ' .cluster-label div, ' + p + ' .cluster-label p { fill: #0f172a !important; color: #0f172a !important; font-family: ' + font + ' !important; font-size: 12.5px !important; line-height: 1.3 !important; letter-spacing: 0 !important; font-weight: 600 !important; }',
                p + ' .actor { fill: #f5f8fc !important; stroke: #8aaad4 !important; stroke-width: 1.2px !important; }',
                p + ' text.actor, ' + p + ' text.actor > tspan { fill: #1f2328 !important; stroke: none !important; font-size: 12.5px !important; }',
                p + ' .actor-line { stroke: #94a3b8 !important; }',
                p + ' .messageLine0, ' + p + ' .messageLine1 { stroke: #475569 !important; stroke-width: 1.35px !important; }',
                p + ' .messageText, ' + p + ' .loopText, ' + p + ' .loopText > tspan, ' + p + ' .titleText { fill: #1f2328 !important; stroke: none !important; font-size: 12.5px !important; }',
                p + ' .labelBox { fill: #f5f8fc !important; stroke: #8aaad4 !important; }',
                p + ' .labelText, ' + p + ' .labelText > tspan { fill: #1f2328 !important; stroke: none !important; font-size: 12px !important; }',
                p + ' .loopLine { stroke: #94a3b8 !important; stroke-width: 1.2px !important; }',
                p + ' .note { fill: #fef9e7 !important; stroke: #d4a72c !important; }',
                p + ' .noteText, ' + p + ' .noteText > tspan { fill: #4a3b00 !important; stroke: none !important; font-size: 12px !important; }',
                p + ' text.sequenceNumber { fill: #ffffff !important; stroke: none !important; font-weight: 700 !important; font-size: 11px !important; }',
                p + ' .activation0, ' + p + ' .activation1, ' + p + ' .activation2 { fill: #dbeafe !important; stroke: #60a5fa !important; }',
                p + ' .sectionTitle, ' + p + ' .taskText, ' + p + ' .taskTextOutsideRight, ' + p + ' .taskTextOutsideLeft { fill: #1f2328 !important; }',
                p + ' .task0, ' + p + ' .task1, ' + p + ' .task2, ' + p + ' .task3 { fill: #dbeafe !important; stroke: #8aaad4 !important; }'
            ].join('\n');
        }

        // 将含 HTML 的 foreignObject 转为纯 SVG <text>/<tspan>（仅在 Canvas 污染报错时作为自动兜底）
        function convertForeignObjectsToSvgText(svgRoot) {
            var ns = 'http://www.w3.org/2000/svg';
            var fos = svgRoot.querySelectorAll('foreignObject');
            for (var i = fos.length - 1; i >= 0; i--) {
                var fo = fos[i];
                var fw = parseFloat(fo.getAttribute('width')) || 120;
                var fh = parseFloat(fo.getAttribute('height')) || 24;
                var fx = parseFloat(fo.getAttribute('x')) || 0;
                var fy = parseFloat(fo.getAttribute('y')) || 0;
                var rawHtml = fo.innerHTML || '';
                var textStr = rawHtml
                    .replace(/<br\s*\/?>/gi, '\n')
                    .replace(/<\/(p|div|li)>/gi, '\n')
                    .replace(/<[^>]+>/g, '')
                    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ');
                var lines = textStr.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(function (l) { return l.length > 0; });
                if (!lines.length) {
                    if (fo.parentNode) fo.parentNode.removeChild(fo);
                    continue;
                }
                var textEl = document.createElementNS(ns, 'text');
                textEl.setAttribute('x', String(fx + fw / 2));
                var lineH = 17;
                var startY = fy + (fh - (lines.length - 1) * lineH) / 2 + 4;
                textEl.setAttribute('y', String(startY));
                textEl.setAttribute('text-anchor', 'middle');
                textEl.setAttribute('fill', '#1f2328');
                textEl.setAttribute('font-size', '13');
                textEl.setAttribute('font-family', '"Inter","Segoe UI","Microsoft YaHei UI",sans-serif');
                for (var k = 0; k < lines.length; k++) {
                    var tspan = document.createElementNS(ns, 'tspan');
                    tspan.setAttribute('x', String(fx + fw / 2));
                    if (k > 0) tspan.setAttribute('dy', String(lineH));
                    tspan.textContent = lines[k];
                    textEl.appendChild(tspan);
                }
                if (fo.parentNode) fo.parentNode.replaceChild(textEl, fo);
            }
        }

        function renderSvgToLightPngDataUrl(origSvg, stripForeignObject, callback) {
            var dim = getSvgDimensions(origSvg);
            var w = Math.ceil(dim.width);
            var h = Math.ceil(dim.height);
            var pad = 28;
            var scale = 2;
            // 超大图限制单边最大像素，避免爆显存
            if (Math.max(w + pad * 2, h + pad * 2) * scale > 8192) {
                scale = Math.max(1, Math.floor(8192 / Math.max(w + pad * 2, h + pad * 2)));
            }

            var clone = cloneSvgWithUniqueIds(origSvg, 'agexp_');
            clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
            clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
            clone.setAttribute('width', String(w));
            clone.setAttribute('height', String(h));
            if (!clone.getAttribute('viewBox')) {
                clone.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
            }
            clone.style.removeProperty('width');
            clone.style.removeProperty('height');
            clone.style.removeProperty('max-width');
            clone.style.background = '#ffffff';

            // 同步修正 autonumber 实心圆颜色，使其在白底上清晰可见
            var seqCircles = clone.querySelectorAll('circle, marker circle');
            for (var c = 0; c < seqCircles.length; c++) {
                var fillVal = (seqCircles[c].getAttribute('fill') || '').toLowerCase();
                if (fillVal === '#e6edf3' || fillVal === '#ffffff' || fillVal === 'white' || fillVal === '#f4f4f4') {
                    seqCircles[c].setAttribute('fill', '#475569');
                }
            }

            if (stripForeignObject) {
                convertForeignObjectsToSvgText(clone);
            }

            var styleEl = document.createElementNS('http://www.w3.org/2000/svg', 'style');
            styleEl.textContent = buildLightExportStyle(clone.getAttribute('id'));
            clone.appendChild(styleEl);

            var xml = new XMLSerializer().serializeToString(clone);
            var dataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);

            var img = new Image();
            img.onload = function () {
                try {
                    var canvas = document.createElement('canvas');
                    canvas.width = (w + pad * 2) * scale;
                    canvas.height = (h + pad * 2) * scale;
                    var ctx = canvas.getContext('2d');
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(0, 0, canvas.width, canvas.height);
                    ctx.scale(scale, scale);
                    ctx.drawImage(img, pad, pad, w, h);
                    var pngUrl = canvas.toDataURL('image/png');
                    callback(null, pngUrl);
                } catch (err) {
                    if (!stripForeignObject) {
                        renderSvgToLightPngDataUrl(origSvg, true, callback);
                    } else {
                        callback(err, null);
                    }
                }
            };
            img.onerror = function (err) {
                if (!stripForeignObject) {
                    renderSvgToLightPngDataUrl(origSvg, true, callback);
                } else {
                    callback(err || new Error('SVG image load failed'), null);
                }
            };
            img.src = dataUrl;
        }

        function flashBtnText(btn, msg) {
            if (!btn) return;
            if (!btn.__agOrigText) btn.__agOrigText = btn.textContent;
            btn.textContent = msg;
            clearTimeout(btn.__agTimer);
            btn.__agTimer = setTimeout(function () {
                btn.textContent = btn.__agOrigText;
            }, 1800);
        }

        function copyDiagramAsLightPng(fence, btn) {
            var svg = fence && fence.querySelector('.md-diagram-panel svg');
            if (!svg) return;
            flashBtnText(btn, '生成中...');
            renderSvgToLightPngDataUrl(svg, false, function (err, pngUrl) {
                if (err || !pngUrl) {
                    flashBtnText(btn, '复制失败');
                    return;
                }
                // 优先 Electron 原生剪贴板（零权限拦截，100% 稳定）
                try {
                    if (typeof window.reqnode === 'function') {
                        var electron = window.reqnode('electron');
                        if (electron && electron.clipboard && electron.nativeImage) {
                            var img = electron.nativeImage.createFromDataURL(pngUrl);
                            electron.clipboard.writeImage(img);
                            flashBtnText(btn, '已复制');
                            return;
                        }
                    }
                } catch (ignore) {}

                // 回退 Web Clipboard API
                try {
                    var b64 = pngUrl.split(',')[1];
                    var bin = atob(b64);
                    var arr = new Uint8Array(bin.length);
                    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
                    var blob = new Blob([arr], { type: 'image/png' });
                    if (navigator.clipboard && window.ClipboardItem) {
                        navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]).then(
                            function () { flashBtnText(btn, '已复制'); },
                            function () { flashBtnText(btn, '复制受限'); }
                        );
                        return;
                    }
                } catch (ignore) {}
                flashBtnText(btn, '复制受限');
            });
        }

        function exportDiagramAsLightPng(fence, btn) {
            var svg = fence && fence.querySelector('.md-diagram-panel svg');
            if (!svg) return;
            flashBtnText(btn, '导出中...');
            var filename = sanitizeFilename(findNearestHeadingText(fence));
            renderSvgToLightPngDataUrl(svg, false, function (err, pngUrl) {
                if (err || !pngUrl) {
                    flashBtnText(btn, '导出失败');
                    return;
                }
                var a = document.createElement('a');
                a.href = pngUrl;
                a.download = filename;
                a.style.display = 'none';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                flashBtnText(btn, '已导出');
            });
        }

        /* ---- 全屏看大图弹窗控制 ---- */
        function applyModalTransform() {
            modalCanvas.style.transform = 'translate(' + Math.round(modalX) + 'px,' + Math.round(modalY) + 'px) scale(' + modalScale + ')';
            modalZoomVal.textContent = Math.round(modalScale * 100) + '%';
        }

        function fitModalToStage() {
            var sw = modalStage.clientWidth || window.innerWidth;
            var sh = modalStage.clientHeight || (window.innerHeight - 52);
            var pad = 48;
            var sx = (sw - pad * 2) / Math.max(1, modalNaturalW);
            var sy = (sh - pad * 2) / Math.max(1, modalNaturalH);
            modalScale = Math.max(0.25, Math.min(1.6, Math.min(sx, sy)));
            modalX = (sw - modalNaturalW * modalScale) / 2;
            modalY = (sh - modalNaturalH * modalScale) / 2;
            applyModalTransform();
        }

        function zoomModalAt(newScale, pivotX, pivotY) {
            var clamped = Math.max(0.25, Math.min(5.0, newScale));
            var ratio = clamped / modalScale;
            modalX = pivotX - (pivotX - modalX) * ratio;
            modalY = pivotY - (pivotY - modalY) * ratio;
            modalScale = clamped;
            applyModalTransform();
        }

        function openDiagramModal(fence) {
            var origSvg = fence && fence.querySelector('.md-diagram-panel svg');
            if (!origSvg) return;
            modalFence = fence;
            modalTitleText.textContent = findNearestHeadingText(fence);

            var dim = getSvgDimensions(origSvg);
            modalNaturalW = dim.width;
            modalNaturalH = dim.height;

            var cloned = cloneSvgWithUniqueIds(origSvg, 'agmodal_');
            cloned.style.removeProperty('width');
            cloned.style.removeProperty('max-width');
            cloned.style.width = Math.ceil(modalNaturalW) + 'px';
            cloned.style.height = Math.ceil(modalNaturalH) + 'px';

            modalCanvas.innerHTML = '';
            modalCanvas.appendChild(cloned);
            dgModal.hidden = false;
            dgToolbar.hidden = true;
            fitModalToStage();
            requestAnimationFrame(fitModalToStage);
        }

        function closeDiagramModal() {
            dgModal.hidden = true;
            modalCanvas.innerHTML = '';
            modalFence = null;
        }

        dgToolbar.addEventListener('click', function (ev) {
            var btn = ev.target && ev.target.closest ? ev.target.closest('button[data-act]') : null;
            if (!btn || !activeDgFence) return;
            var act = btn.getAttribute('data-act');
            var panel = activeDgFence.querySelector('.md-diagram-panel');
            if (act === 'zoom-in') applyPanelZoom(panel, getPanelZoom(panel) * 1.2);
            else if (act === 'zoom-out') applyPanelZoom(panel, getPanelZoom(panel) / 1.2);
            else if (act === 'zoom-reset') applyPanelZoom(panel, 1);
            else if (act === 'fullscreen') openDiagramModal(activeDgFence);
            else if (act === 'copy-img') copyDiagramAsLightPng(activeDgFence, btn);
            else if (act === 'export-png') exportDiagramAsLightPng(activeDgFence, btn);
        });

        dgModal.addEventListener('click', function (ev) {
            // 点击悬浮卡片外部暗色遮罩直接关闭弹窗
            if (ev.target === dgModal) {
                closeDiagramModal();
                return;
            }
            var btn = ev.target && ev.target.closest ? ev.target.closest('button[data-mact]') : null;
            if (!btn) return;
            var act = btn.getAttribute('data-mact');
            var cx = (modalStage.clientWidth || 800) / 2;
            var cy = (modalStage.clientHeight || 600) / 2;
            if (act === 'close') closeDiagramModal();
            else if (act === 'zoom-in') zoomModalAt(modalScale * 1.25, cx, cy);
            else if (act === 'zoom-out') zoomModalAt(modalScale / 1.25, cx, cy);
            else if (act === 'zoom-fit') fitModalToStage();
            else if (act === 'zoom-100') {
                modalScale = 1;
                modalX = ((modalStage.clientWidth || 800) - modalNaturalW) / 2;
                modalY = ((modalStage.clientHeight || 600) - modalNaturalH) / 2;
                applyModalTransform();
            }
            else if (act === 'copy-img' && modalFence) copyDiagramAsLightPng(modalFence, btn);
            else if (act === 'export-png' && modalFence) exportDiagramAsLightPng(modalFence, btn);
        });

        modalStage.addEventListener('wheel', function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            var rect = modalStage.getBoundingClientRect();
            var px = ev.clientX - rect.left;
            var py = ev.clientY - rect.top;
            var factor = ev.deltaY < 0 ? 1.16 : (1 / 1.16);
            zoomModalAt(modalScale * factor, px, py);
        }, { passive: false });

        modalStage.addEventListener('mousedown', function (ev) {
            if (ev.button !== 0) return;
            ev.preventDefault();
            modalDragging = true;
            modalDragStartX = ev.clientX;
            modalDragStartY = ev.clientY;
            modalOriginX = modalX;
            modalOriginY = modalY;
            modalStage.classList.add('ag-dragging');
        });

        window.addEventListener('mousemove', function (ev) {
            if (!modalDragging) return;
            modalX = modalOriginX + (ev.clientX - modalDragStartX);
            modalY = modalOriginY + (ev.clientY - modalDragStartY);
            applyModalTransform();
        });

        window.addEventListener('mouseup', function () {
            if (!modalDragging) return;
            modalDragging = false;
            modalStage.classList.remove('ag-dragging');
        });

        modalStage.addEventListener('dblclick', function () {
            fitModalToStage();
        });

        document.addEventListener('keydown', function (ev) {
            if (dgModal.hidden) return;
            if (ev.key === 'Escape') {
                ev.preventDefault();
                closeDiagramModal();
            } else if (ev.key === '0') {
                ev.preventDefault();
                fitModalToStage();
            }
        });

        function paint() {
            var on = enabled();
            document.body.classList.toggle('ag-layout-enabled', on);
            if (on) {
                scanAlerts();
                placeCopy();
                placeDgToolbar();
            } else {
                clearAllAlerts();
                copyBtn.hidden = true;
                dgToolbar.hidden = true;
            }
        }

        new MutationObserver(function () {
            scheduleAlerts();
            scheduleRefresh(false);
            placeCopy();
        }).observe(write, {
            childList: true,
            subtree: true,
            characterData: true,
            attributes: true,
            attributeFilter: ['class', 'lang']
        });

        document.addEventListener('selectionchange', scheduleAlerts);
        write.addEventListener('mouseup', scheduleAlerts);
        write.addEventListener('keyup', scheduleAlerts);

        var themeLink = document.getElementById('theme_css');
        if (themeLink) {
            themeLink.addEventListener('load', function () {
                paint();
                scheduleRefresh(true);
            });
        }
        window.addEventListener('resize', function () {
            paint();
            scheduleRefresh(true);
        });

        try {
            var saved = parseInt(localStorage.getItem('ag-sidebar-width'), 10);
            if (enabled() && saved >= limits().min && saved <= limits().max) setWidth(saved, false);
        } catch (ignore) {}

        paint();
        scheduleRefresh(true);
        setTimeout(paint, 300);
        setTimeout(paint, 1000);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
}());
