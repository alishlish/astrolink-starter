const continueButton = document.getElementById('review-operation');

if (continueButton) {
    const primaryAction = document.getElementById('operation-primary-action');
    const operations = document.querySelector('.operation-options');
    const selectedOperation = () => operations.querySelector('input:checked');

    const updateContinueButton = () => {
        const selected = selectedOperation();
        primaryAction.hidden = selected?.value === 'mode';
        continueButton.disabled = !selected || primaryAction.hidden;
        continueButton.textContent = selected?.dataset.action ?? 'Continue';
        for (const preview of document.querySelectorAll('[data-preview]')) {
            preview.hidden = preview.dataset.preview !== selected?.value;
        }
    };
    updateContinueButton();
    operations.addEventListener('change', updateContinueButton);
    window.addEventListener('pageshow', updateContinueButton);

    continueButton.addEventListener('click', () => {
        const dialog = document.getElementById('operation-' + selectedOperation().value);
        dialog.showModal();
        const records = dialog.querySelector('.operation-records');
        if (records) loadRecords(records);
    });
}

for (const form of document.querySelectorAll('.operation-dialog form[method="post"]')) {
    const dialog = form.closest('dialog');
    const satellite = dialog.querySelector('select[name="satellite"]');
    const currentState = dialog.querySelector('.operation-state');
    const requestedFields = form.querySelectorAll('input[required], select[required]:not([name="satellite"])');
    const submitButton = form.querySelector('button[type="submit"]');
    const bearing = form.querySelector('#aim-angle');
    const bearingError = form.querySelector('#bearing-error');

    const updateSubmitButton = () => {
        submitButton.disabled = !form.checkValidity();
        if (!bearing) return;

        const validity = bearing.validity;
        let message = '';
        if (validity.badInput) {
            message = 'Enter a valid angle.';
        } else if (validity.rangeUnderflow || validity.rangeOverflow) {
            message = 'Angle must be between 0 and 360 degrees.';
        } else if (validity.stepMismatch) {
            message = 'Enter a whole number of degrees.';
        }

        if (bearingError.textContent !== message) {
            bearingError.hidden = !message;
            bearingError.textContent = message;
        }
        bearing.setAttribute('aria-invalid', String(Boolean(message)));
        bearing.setAttribute('aria-describedby', message ? 'bearing-error' : 'bearing-help');
    };

    const updateState = () => {
        const option = satellite.selectedOptions[0];
        const hasSatellite = Boolean(satellite.value);
        for (const field of requestedFields) {
            field.disabled = !hasSatellite;
        }
        currentState.querySelector('dl').hidden = !hasSatellite;
        currentState.querySelector('[data-state-placeholder]').hidden = hasSatellite;
        for (const field of currentState.querySelectorAll('[data-current]')) {
            field.textContent = option?.dataset[field.dataset.current] ?? '';
        }
        updateSubmitButton();
    };

    satellite?.addEventListener('change', updateState);
    form.addEventListener('input', updateSubmitButton);
    form.addEventListener('change', updateSubmitButton);
    const refresh = satellite ? updateState : updateSubmitButton;
    window.addEventListener('pageshow', refresh);
    dialog.querySelector('.operation-cancel').addEventListener('click', () => dialog.close());
    refresh();
}

async function loadRecords(records) {
    if (records.getAttribute('aria-busy') === 'true') return;

    const status = records.querySelector('[role="status"]');
    const list = records.querySelector('ul');
    records.setAttribute('aria-busy', 'true');
    list.replaceChildren();
    status.textContent = 'Loading records…';

    try {
        const response = await fetch(records.dataset.source);
        if (!response.ok) throw new Error('Request failed');
        const entries = await response.json();
        for (const entry of entries) {
            const row = document.createElement('li');
            row.textContent = entry;
            list.append(row);
        }
        status.textContent = entries.length ? '' : 'No records to display.';
    } catch {
        status.textContent = 'Could not load records. Reopen this window to try again.';
    } finally {
        records.removeAttribute('aria-busy');
    }
}
