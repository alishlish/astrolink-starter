for (const button of document.querySelectorAll('[data-dialog]')) {
    button.addEventListener('click', () => {
        document.getElementById(button.dataset.dialog).showModal();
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
