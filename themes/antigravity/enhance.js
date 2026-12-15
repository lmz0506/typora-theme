/* ==========================================================================
   Antigravity Enhance Script for Typora 0.9.41
   仅在启用 Antigravity Dark / Antigravity Light 主题时生效（--antigravity-enabled: 1）
   兼容老版 Chromium（不使用 :scope 等新选择器，自动过滤 Typora 零宽占位符）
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

        function isLineBreakNode(node) {
            if (!node || node.nodeType !== 1) return false;
            var tag = node.tagName;
            if (tag === 'BR') return true;
            var inlineType = node.getAttribute('md-inline') || '';
            if (inlineType === 'linebreak' || inlineType === 'softbreak') return true;
            if (tag === 'SPAN' && node.querySelector('br') && cleanText(node.textContent).trim() === '') return true;
            return false;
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

            // 情形 1：首段 <p> 本身只包含 [!NOTE]
            if (ALERT_EXACT_RE.test(cleanText(firstP.textContent).trim())) {
                firstP.setAttribute('data-ag-alert-src', '1');
                return;
            }

            // 情形 2：单段 <p> 内有显式 <br> 元素分隔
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

            // 情形 3：Typora 0.9.41 使用 white-space: pre-wrap 或合并文本节点换行，用 ::first-line 无损隐藏首行 [!NOTE]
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

        /* 代码块右上角极简复制按钮 */
        var copyBtn = document.createElement('button');
        copyBtn.id = 'ag-code-copy';
        copyBtn.type = 'button';
        copyBtn.textContent = '复制';
        copyBtn.setAttribute('aria-label', '复制代码');
        copyBtn.hidden = true;
        document.body.appendChild(copyBtn);

        var activeFence = null, hideTimer = null, labelTimer = null;
        function fenceOf(target) {
            while (target && target !== write) {
                if (target.nodeType === 1 && target.classList.contains('md-fences')) return target;
                target = target.parentNode;
            }
            return null;
        }
        function placeCopy() {
            if (!activeFence || !document.documentElement.contains(activeFence) || !enabled()) {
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

        function paint() {
            var on = enabled();
            document.body.classList.toggle('ag-layout-enabled', on);
            if (on) {
                scanAlerts();
                placeCopy();
            } else {
                clearAllAlerts();
                copyBtn.hidden = true;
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
