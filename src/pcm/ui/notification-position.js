// Keeps the notification stack in its stylesheet corner, and moves it only when it
// would cover the balloon group (balloon + load progress).
const GAP = 10;

/**
 * home: the stack's default box {left, top, width, height}; obstacle: the balloon group rect.
 * Returns null when the default corner is free, otherwise the new {left, top}.
 * Tries below, then above, then beside the obstacle.
 */
export function avoidOverlap(home, obstacle, viewportHeight) {
    if (!obstacle.width || !obstacle.height) return null; // hidden balloon
    const free = home.left >= obstacle.right + GAP || home.left + home.width <= obstacle.left - GAP
        || home.top >= obstacle.bottom + GAP || home.top + home.height <= obstacle.top - GAP;
    if (free) return null;
    const below = obstacle.bottom + GAP, above = obstacle.top - GAP - home.height;
    if (below + home.height <= viewportHeight - GAP) return { left: home.left, top: below };
    if (above >= GAP) return { left: home.left, top: above };
    const beside = obstacle.left - GAP - home.width;
    return beside >= GAP ? { left: beside, top: home.top } : { left: home.left, top: below };
}

export function positionNotificationStack() {
    const stack = document.getElementById('pcm-notification-stack');
    if (!stack) return;
    // Measure from the stylesheet corner every time, so the stack returns there once the balloon moves away.
    stack.style.left = stack.style.top = stack.style.right = '';
    const group = document.getElementById('bc-plugin-btn-group');
    if (!group) return;
    const home = { left: stack.offsetLeft, top: stack.offsetTop, width: stack.offsetWidth, height: stack.offsetHeight };
    const next = avoidOverlap(home, group.getBoundingClientRect(), window.innerHeight);
    if (!next) return;
    stack.style.right = 'auto';
    stack.style.left = next.left + 'px';
    stack.style.top = next.top + 'px';
}
