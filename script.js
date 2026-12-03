const form = document.querySelector('#quote-form');

if (form) {
  const button = form.querySelector('button[type="submit"]');
  const status = document.createElement('p');
  status.className = 'form-status';
  status.setAttribute('aria-live', 'polite');

  if (button) {
    const buttonContent = button.innerHTML;
    button.parentNode.insertBefore(status, button.nextSibling);

    form.addEventListener('submit', () => {
      button.disabled = true;
      button.innerHTML = 'Sending...';
      status.textContent = 'Preparing your quote…';
    });

    window.addEventListener('pageshow', () => {
      button.disabled = false;
      button.innerHTML = buttonContent;
      status.textContent = '';
    });
  }
}
