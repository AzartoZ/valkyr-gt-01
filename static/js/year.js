const yr = String(new Date().getFullYear());
document.querySelectorAll('[data-current-year]').forEach((el) => {
  el.textContent = yr;
});
