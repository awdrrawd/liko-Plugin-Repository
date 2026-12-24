// Login-screen load progress under the balloon: one "done/total" pill per loader.
export function createLoadProgress() {
    const root = document.createElement('div');
    root.className = 'bc-plugin-load-progress';
    root.hidden = true;
    for (const kind of ['pcm', 'fusam']) {
        const pill = document.createElement('div');
        pill.className = 'bc-plugin-progress-pill';
        pill.dataset.kind = kind;
        pill.setAttribute('role', 'progressbar');
        pill.setAttribute('aria-label', kind === 'pcm' ? 'PCM' : 'FUSAM');
        pill.hidden = true;
        pill.innerHTML = `${kind === 'fusam' ? '<span class="bc-plugin-progress-tag">F</span>' : ''}<span class="bc-plugin-progress-text"></span>`;
        root.appendChild(pill);
    }
    const tip = document.createElement('div');
    tip.className = 'bc-plugin-load-tip';
    tip.setAttribute('role', 'tooltip');
    root.appendChild(tip);
    // Shown values trail the real ones so that a burst of finished loads still counts up.
    root.shown = { pcm: 0, fusam: 0 };
    return root;
}

/**
 * counts: { pcm: {done, failed, total} | null, fusam: ... } — null hides that pill.
 * Each call advances a shown number by at most one; describe(kind, values) gives a tooltip line.
 */
export function renderLoadProgress(root, counts, describe) {
    const lines = [];
    for (const pill of root.querySelectorAll('.bc-plugin-progress-pill')) {
        const kind = pill.dataset.kind, count = counts[kind];
        pill.hidden = !count;
        if (!count) continue;
        const { failed, total } = count;
        const done = root.shown[kind] = Math.min(root.shown[kind] + 1, count.done);
        const state = done + failed >= total ? 'done' : 'loading';
        const label = pill.querySelector('.bc-plugin-progress-text');
        const text = `${done}/${total}`;
        if (label.textContent !== text) label.textContent = text;
        pill.dataset.state = state;
        pill.toggleAttribute('data-failed', failed > 0);
        // Failed entries are settled too: they fill the bar (as a red segment) but are not counted as loaded.
        pill.style.setProperty('--pcm-done', `${Math.min(100, done / total * 100)}%`);
        pill.style.setProperty('--pcm-progress', `${Math.min(100, (done + failed) / total * 100)}%`);
        pill.setAttribute('aria-valuemax', String(total));
        pill.setAttribute('aria-valuenow', String(done));
        lines.push(describe(kind, { done, failed, total }));
    }
    const tip = root.querySelector('.bc-plugin-load-tip');
    const summary = lines.join('\n');
    if (tip.textContent !== summary) tip.textContent = summary;
    root.hidden = !lines.length;
}
