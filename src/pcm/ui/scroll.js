// Pointer-driven scrolling and dragging for the manager UI.
export function enableAeeStyleDragScroll(area, lifecycle) {
    let drag = null, suppressClick = false;
    const onPointerDown = event => {
        if (!event.isPrimary || event.button !== 0 || area.scrollHeight <= area.clientHeight + 1) return;
        drag = { pointerId:event.pointerId, startX:event.clientX, startY:event.clientY, startScrollTop:area.scrollTop, dragging:false };
    };
    const onPointerMove = event => {
        if (!drag || drag.pointerId !== event.pointerId) return;
        const dx = event.clientX - drag.startX, dy = event.clientY - drag.startY;
        if (!drag.dragging) {
            if (Math.abs(dy) < 6 || Math.abs(dy) <= Math.abs(dx)) return;
            drag.dragging = true; area.classList.add('dragging');
            try { area.setPointerCapture(event.pointerId); } catch(e) {}
        }
        event.preventDefault();
        area.scrollTop = drag.startScrollTop - dy;
    };
    const finish = event => {
        if (!drag || drag.pointerId !== event.pointerId) return;
        const wasDragging = drag.dragging;
        drag = null; area.classList.remove('dragging');
        if (!wasDragging) return;
        suppressClick = true;
        lifecycle.timeout(() => { suppressClick = false; }, 0);
    };
    area.addEventListener('pointerdown', onPointerDown, true);
    area.addEventListener('pointermove', onPointerMove, { capture:true, passive:false });
    area.addEventListener('pointerup', finish, true);
    area.addEventListener('pointercancel', finish, true);
    area.addEventListener('click', event => {
        if (!suppressClick) return;
        event.preventDefault(); event.stopImmediatePropagation(); suppressClick = false;
    }, true);
}

export function makeDraggable(el) {
    let startX, startY, startL, startT, dragging = false;

    el.addEventListener('mousedown', e => {
        if (e.button !== 0 || e.target.closest('button, a')) return;
        const rect = el.getBoundingClientRect();
        startX = e.clientX; startY = e.clientY;
        startL = rect.left;  startT = rect.top;
        dragging = false;
        e.preventDefault();

        const onMove = mv => {
            const dx = mv.clientX - startX, dy = mv.clientY - startY;
            if (!dragging && Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
            dragging = true;
            el.style.right = 'auto';
            el.style.animation = 'none';
            el.style.left = Math.max(0, Math.min(window.innerWidth  - el.offsetWidth,  startL + dx)) + 'px';
            el.style.top  = Math.max(0, Math.min(window.innerHeight - el.offsetHeight, startT + dy)) + 'px';
        };

        const onUp = () => {
            document.removeEventListener('mousemove', onMove);
            document.removeEventListener('mouseup',   onUp);
        };

        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup',   onUp);
    });
}

export function enableMomentumScroll(container, lifecycle) {
    let pointerId = null, lastY = 0, lastTime = 0, velocity = 0;
    let dragged = false, inertiaFrame = 0, suppressClick = false;

    const stopInertia = () => { if (inertiaFrame) cancelAnimationFrame(inertiaFrame); inertiaFrame = 0; };
    const runInertia = () => {
        if (Math.abs(velocity) < 0.015) { inertiaFrame = 0; return; }
        const before = container.scrollTop;
        container.scrollTop += velocity * 16;
        velocity *= 0.94;
        if (container.scrollTop === before) { inertiaFrame = 0; return; }
        inertiaFrame = requestAnimationFrame(runInertia);
    };

    container.addEventListener('pointerdown', e => {
        if (e.button !== 0 || e.target.closest('input,select,textarea,.bc-plugin-language-select')) return;
        stopInertia(); pointerId = e.pointerId; lastY = e.clientY; lastTime = performance.now();
        velocity = 0; dragged = false; suppressClick = false;
    });
    container.addEventListener('pointermove', e => {
        if (pointerId !== e.pointerId) return;
        const now = performance.now(), deltaY = e.clientY - lastY, elapsed = Math.max(1, now - lastTime);
        const threshold = e.pointerType === 'touch' ? 8 : 4;
        if (!dragged && Math.abs(deltaY) > threshold) {
            dragged = true; container.classList.add('dragging');
            container.setPointerCapture?.(pointerId);
        }
        if (dragged) {
            e.preventDefault();
            container.scrollTop -= deltaY;
            const instantVelocity = (-deltaY / elapsed) * 1.35;
            velocity = velocity * 0.65 + instantVelocity * 0.35;
            lastY = e.clientY; lastTime = now;
        }
    });
    const finish = e => {
        if (pointerId !== e.pointerId) return;
        if (container.hasPointerCapture?.(pointerId)) container.releasePointerCapture(pointerId);
        pointerId = null;
        container.classList.remove('dragging'); suppressClick = dragged;
        if (dragged && Math.abs(velocity) >= 0.015) inertiaFrame = requestAnimationFrame(runInertia);
        lifecycle.timeout(() => { suppressClick = false; dragged = false; });
    };
    container.addEventListener('pointerup', finish);
    container.addEventListener('pointercancel', finish);
    container.addEventListener('click', e => {
        if (!suppressClick) return;
        e.preventDefault(); e.stopImmediatePropagation();
    }, true);
}
