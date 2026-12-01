for (const button of document.querySelectorAll('[data-dialog]')) {
    button.addEventListener('click', () => {
        document.getElementById(button.dataset.dialog).showModal();
    });
}

for (const row of document.querySelectorAll('[data-dialog-row]')) {
    const button = row.querySelector('[data-dialog]');
    row.addEventListener('click', event => {
        if (button.contains(event.target) || window.getSelection()?.toString()) return;
        button.focus();
        button.click();
    });
}

for (const form of document.querySelectorAll('[data-ping]')) {
    const result = form.closest('dialog').querySelector('.ping-result');
    const button = form.querySelector('button[type="submit"]');

    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (button.disabled) return;

        button.disabled = true;
        result.hidden = false;
        result.classList.remove('ping-failed');
        result.textContent = 'Pinging…';

        try {
            const response = await fetch(form.action, {
                method: 'POST',
                headers: { Accept: 'application/json' },
                body: new FormData(form),
            });
            const data = await response.json();
            result.textContent = data.message;
            result.classList.toggle('ping-failed', !data.success);
        } catch {
            result.textContent = 'Ping response unavailable. Refresh the page if your session has expired.';
            result.classList.add('ping-failed');
        } finally {
            button.disabled = false;
        }
    });
}

for (const dialog of document.querySelectorAll('dialog')) {
    const onBackdrop = event => {
        const bounds = dialog.getBoundingClientRect();
        return event.target === dialog && (event.clientX < bounds.left ||
            event.clientX >= bounds.right || event.clientY < bounds.top ||
            event.clientY >= bounds.bottom);
    };
    let beganOutside = false;
    dialog.addEventListener('pointerdown', event => {
        beganOutside = onBackdrop(event);
    });
    dialog.addEventListener('click', event => {
        if (beganOutside && onBackdrop(event)) dialog.close();
        beganOutside = false;
    });
}

for (const form of document.querySelectorAll('[data-review-form]')) {
    const reason = form.elements.reason;
    const error = form.querySelector('.review-error');
    const showError = () => {
        error.hidden = false;
        error.textContent = 'Enter a reason before rejecting this request.';
        reason.setAttribute('aria-invalid', 'true');
        reason.focus();
    };

    form.addEventListener('submit', event => {
        if (event.submitter?.value !== 'reject' || reason.value.trim()) return;
        event.preventDefault();
        showError();
    });

    reason.addEventListener('input', () => {
        if (!reason.value.trim()) return;
        error.textContent = '';
        error.hidden = true;
        reason.removeAttribute('aria-invalid');
    });

    const dialog = form.closest('dialog');
    if (window.location.hash === '#' + dialog.id) {
        dialog.showModal();
        showError();
        const url = new URL(window.location.href);
        url.hash = '';
        window.history.replaceState(window.history.state, '', url);
    }
}
