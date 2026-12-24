// Floating balloon behaviour: tap opens, drag moves and docks to the nearer side,
// the position survives reloads and the balloon dims while it is not in use.
const POSITION_KEY = 'pcm_balloon_position';
const EDGE = 10;
const DRAG_THRESHOLD = 5;
const IDLE_MS = 5000;

const clamp = (value, max) => Math.max(0, Math.min(Math.max(0, max), value));

function readPosition() {
    try {
        const saved = JSON.parse(localStorage.getItem(POSITION_KEY) || 'null');
        return (saved?.side === 'left' || saved?.side === 'right') && Number.isFinite(saved.y) ? saved : null;
    } catch { return null; }
}

export function setupBalloon(group, handle, lifecycle, onMove = () => {}) {
    let position = readPosition(), drag = null, suppressClick = false, idleTimer = null;

    const place = () => {
        if (!position) return; // untouched balloons keep the stylesheet's default corner
        group.style.right = 'auto';
        group.style.left = (position.side === 'left' ? EDGE : clamp(window.innerWidth - group.offsetWidth - EDGE, window.innerWidth)) + 'px';
        group.style.top = clamp(position.y * window.innerHeight, window.innerHeight - group.offsetHeight) + 'px';
        onMove();
    };
    const wake = () => {
        group.classList.remove('is-idle');
        lifecycle.clearTimeout(idleTimer);
        idleTimer = lifecycle.timeout(() => group.classList.add('is-idle'), IDLE_MS);
    };

    handle.addEventListener('pointerdown', event => {
        wake();
        if (event.button !== 0) return;
        const rect = group.getBoundingClientRect();
        suppressClick = false;
        drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left: rect.left, top: rect.top, moved: false };
        handle.setPointerCapture?.(event.pointerId);
    });
    handle.addEventListener('pointermove', event => {
        if (!drag || drag.id !== event.pointerId) return;
        const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
        drag.moved = true;
        group.classList.add('is-dragging');
        group.style.right = 'auto';
        group.style.left = clamp(drag.left + dx, window.innerWidth - group.offsetWidth) + 'px';
        group.style.top = clamp(drag.top + dy, window.innerHeight - group.offsetHeight) + 'px';
        onMove();
    });
    const release = event => {
        if (!drag || drag.id !== event.pointerId) return;
        const { moved } = drag;
        drag = null;
        wake();
        if (!moved) return;
        suppressClick = true;
        group.classList.remove('is-dragging');
        const rect = group.getBoundingClientRect();
        position = { side: rect.left + rect.width / 2 < window.innerWidth / 2 ? 'left' : 'right', y: rect.top / window.innerHeight };
        try { localStorage.setItem(POSITION_KEY, JSON.stringify(position)); } catch {}
        place();
    };
    handle.addEventListener('pointerup', release);
    handle.addEventListener('pointercancel', release);
    handle.addEventListener('pointerenter', wake);
    // Capture on the group so the click that ends a drag neither opens nor closes the panel.
    group.addEventListener('click', event => {
        if (!suppressClick) return;
        suppressClick = false;
        event.preventDefault(); event.stopImmediatePropagation();
    }, true);

    // Re-align the open panel once the docking transition has finished.
    group.addEventListener('transitionend', event => { if (event.target === group) onMove(); });
    window.addEventListener('resize', place);
    place();
    wake();
    return () => {
        window.removeEventListener('resize', place);
        lifecycle.clearTimeout(idleTimer);
    };
}
