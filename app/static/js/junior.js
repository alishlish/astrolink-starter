const continueButton = document.getElementById('review-operation');

if (continueButton) {
    const operations = document.querySelector('.operation-options');
    const selectedOperation = () => operations.querySelector('input:checked');

    const updateContinueButton = () => {
        const selected = selectedOperation();
        continueButton.disabled = !selected;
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
    });
}

for (const dialog of document.querySelectorAll('.operation-dialog')) {
    const form = dialog.querySelector('form');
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

    satellite.addEventListener('change', updateState);
    form.addEventListener('input', updateSubmitButton);
    form.addEventListener('change', updateSubmitButton);
    window.addEventListener('pageshow', updateState);
    dialog.querySelector('.operation-cancel').addEventListener('click', () => dialog.close());
    updateState();
}
