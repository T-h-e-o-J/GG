import { inject } from "@vercel/analytics";
inject();


const form = document.querySelector('#quote-form');

if (form) {
  const button = form.querySelector('button[type="submit"]');
  const status = document.createElement('p');
  status.className = 'form-status';
  status.setAttribute('aria-live', 'polite');

  if (button) {
    button.parentNode.insertBefore(status, button.nextSibling);

    button.addEventListener('click', () => {
      if (!form.reportValidity()) {
        return;
      }

      button.disabled = true;
      button.innerHTML = 'Sending...';
      status.textContent = 'Preparing your quote…';
    });
  }
}
