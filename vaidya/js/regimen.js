document.querySelectorAll('.regimen-row').forEach((row) => {
  const detail = row.nextElementSibling;
  const check = row.querySelector('.regimen-row__check');

  row.addEventListener('click', (e) => {
    if (e.target === check) return;
    row.classList.toggle('is-open');
    detail?.classList.toggle('is-open');
  });

  check?.addEventListener('click', (e) => {
    e.stopPropagation();
    check.classList.toggle('is-done');
  });
});
