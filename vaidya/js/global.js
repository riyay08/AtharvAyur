(function () {
  const toggle = document.querySelector('.atharvayur-nav__toggle');
  const drawer = document.querySelector('.atharvayur-drawer');
  const overlay = document.querySelector('.atharvayur-drawer__overlay');
  if (!toggle || !drawer) return;

  function setOpen(open) {
    drawer.classList.toggle('is-open', open);
    overlay?.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    drawer.setAttribute('aria-hidden', String(!open));
    if (overlay) overlay.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  }

  toggle.addEventListener('click', () => setOpen(!drawer.classList.contains('is-open')));
  overlay?.addEventListener('click', () => setOpen(false));

  drawer.querySelectorAll('.atharvayur-drawer__link').forEach((link) => {
    link.addEventListener('click', () => setOpen(false));
  });

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const entranceEls = document.querySelectorAll('[data-entrance]');

  if (!prefersReduced) {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) e.target.classList.add('is-visible');
      }),
      { threshold: 0.12, rootMargin: '0px 0px -4% 0px' }
    );
    entranceEls.forEach((el) => io.observe(el));
  } else {
    entranceEls.forEach((el) => el.classList.add('is-visible'));
  }
})();
