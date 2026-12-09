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

const resultsGallery = document.querySelector('#garden-results');
if (resultsGallery) {
  fetch('/gallery.json').then(response => response.json()).then(pairs => {
    for (const pair of pairs) {
      const heading = document.createElement('h3');
      heading.textContent = pair.title;
      const row = document.createElement('div');
      row.style.display = 'flex';
      for (const stage of ['before', 'after']) {
        const figure = document.createElement('figure');
        figure.style.cssText = 'width:50%;margin:1rem 0';
        const image = new Image();
        image.src = pair[stage];
        image.alt = pair.title + ' ' + stage;
        image.loading = 'lazy';
        image.style.width = '100%';
        const caption = document.createElement('figcaption');
        caption.textContent = stage === 'before' ? 'Before' : 'After';
        figure.append(image, caption);
        row.append(figure);
      }
      resultsGallery.append(heading, row);
      resultsGallery.hidden = false;
    }
  }).catch(() => console.warn('Garden gallery unavailable'));
}
