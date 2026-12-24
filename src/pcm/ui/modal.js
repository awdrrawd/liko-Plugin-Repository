// Shared overlay + dialog box for the changelog, add-plugin and delete dialogs.
export const MODAL_IDS = ['pcm-changelog-modal', 'pcm-add-panel', 'pcm-delete-panel'];

export function createModal(id, variant, html) {
    const overlay = document.createElement('div');
    overlay.id = id;
    overlay.className = 'pcm-modal';
    const box = document.createElement('div');
    box.className = `pcm-modal-box pcm-modal-${variant}`;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.innerHTML = html;
    overlay.appendChild(box);
    const close = () => overlay.remove();
    // Clicks stay inside the dialog so they never close the manager panel behind it.
    overlay.addEventListener('click', event => { event.stopPropagation(); if (event.target === overlay) close(); });
    document.body.appendChild(overlay);
    return { overlay, box, close };
}
