/* =================================================
   Draggable Widgets — Pointer Events + GPU Translate3d
   Zero-reflow 60-120fps dragging across Phone/iPad/Desktop
   ================================================= */
(() => {
    'use strict';

    function makeDraggable(elementId, handleId) {
        const el = document.getElementById(elementId);
        const handle = document.getElementById(handleId);
        if (!el || !handle) return;

        let startClientX = 0, startClientY = 0;
        let baseX = 0, baseY = 0;
        let offsetX = 0, offsetY = 0;
        let minDx = -9999, maxDx = 9999, minDy = -9999, maxDy = 9999;
        let isDragging = false;
        let rafId = 0;
        let activePointerId = null;

        function applyTransform(x, y) {
            const moved = x !== 0 || y !== 0;
            el.style.transform = moved ? `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)` : '';
            el.classList.toggle('has-drag-offset', moved);
        }

        function computeBounds() {
            const rect = el.getBoundingClientRect();
            const originLeft = rect.left - offsetX;
            const originTop = rect.top - offsetY;
            minDx = -originLeft + 6;
            maxDx = Math.max(minDx, window.innerWidth - rect.width - originLeft - 6);
            minDy = -originTop + 6;
            maxDy = Math.max(minDy, window.innerHeight - rect.height - originTop - 6);
        }

        handle.addEventListener('pointerdown', (e) => {
            if (window.innerWidth <= 720) return;
            if (e.target.closest('button, select, input, label, a, .no-drag')) return;
            if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;

            activePointerId = e.pointerId;
            try { handle.setPointerCapture?.(e.pointerId); } catch {}
            startClientX = e.clientX;
            startClientY = e.clientY;
            baseX = offsetX;
            baseY = offsetY;
            el.style.animation = 'none';
            computeBounds();
            isDragging = true;
            el.classList.add('is-dragging');
            el.style.willChange = 'transform';
            document.body.style.userSelect = 'none';
        });

        handle.addEventListener('pointermove', (e) => {
            if (!isDragging || e.pointerId !== activePointerId) return;
            const rawX = baseX + (e.clientX - startClientX);
            const rawY = baseY + (e.clientY - startClientY);
            offsetX = Math.max(minDx, Math.min(rawX, maxDx));
            offsetY = Math.max(minDy, Math.min(rawY, maxDy));

            if (!rafId) {
                rafId = requestAnimationFrame(() => {
                    rafId = 0;
                    if (isDragging) applyTransform(offsetX, offsetY);
                });
            }
        });

        function endDrag(e) {
            if (!isDragging || (e.pointerId !== undefined && e.pointerId !== activePointerId)) return;
            isDragging = false;
            activePointerId = null;
            if (rafId) {
                cancelAnimationFrame(rafId);
                rafId = 0;
            }
            applyTransform(offsetX, offsetY);
            el.classList.remove('is-dragging');
            el.style.willChange = 'auto';
            document.body.style.userSelect = '';
        }

        handle.addEventListener('pointerup', endDrag);
        handle.addEventListener('pointercancel', endDrag);

        function resetToDocked() {
            offsetX = 0;
            offsetY = 0;
            applyTransform(0, 0);
        }

        handle.addEventListener('dblclick', (e) => {
            if (e.target.closest('button, select, input, label, a, .no-drag')) return;
            resetToDocked();
        });

        function syncAfterSizeChange() {
            if (offsetX === 0 && offsetY === 0) return;
            if (window.innerWidth <= 720) {
                resetToDocked();
                return;
            }
            computeBounds();
            offsetX = Math.max(minDx, Math.min(offsetX, maxDx));
            offsetY = Math.max(minDy, Math.min(offsetY, maxDy));
            applyTransform(offsetX, offsetY);
        }

        let wasMinimized = el.classList.contains('minimized');
        if (typeof MutationObserver === 'function') {
            const mo = new MutationObserver(() => {
                const isMinimized = el.classList.contains('minimized');
                if (isMinimized === wasMinimized) return;
                wasMinimized = isMinimized;
                syncAfterSizeChange();
            });
            mo.observe(el, { attributes: true, attributeFilter: ['class'] });
        }

        window.addEventListener('resize', syncAfterSizeChange);
    }

    function init() {
        makeDraggable('pomodoroWidget', 'pomoHeader');
        makeDraggable('lofiWidget', 'lofiHeader');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
