const services = document.querySelector('.service-menu');
if (services) {
  const closeOutside = event => {
    if (!services.contains(event.target)) services.open = false;
  };
  document.addEventListener('focusin', closeOutside);
  document.addEventListener('click', closeOutside);
  services.addEventListener('click', event => {
    if (event.target.closest('a')) services.open = false;
  });
  services.addEventListener('keydown', event => {
    if (event.key === 'Escape' && services.open) {
      services.open = false;
      services.querySelector('summary').focus();
    }
  });
}
