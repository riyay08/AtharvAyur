(function () {
  const el = document.getElementById('mandala-tilt');
  if (el && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) / r.width;
      const y = (e.clientY - r.top - r.height / 2) / r.height;
      el.style.transform =
        'perspective(900px) rotateY(' + (x * 8) + 'deg) rotateX(' + (-y * 8) + 'deg)';
    });
    el.addEventListener('mouseleave', () => { el.style.transform = ''; });
  }

  const hour = new Date().getHours();
  const greetingEl = document.getElementById('greeting-word');
  if (greetingEl) {
    let word = 'Good Evening';
    if (hour < 12) word = 'Good Morning';
    else if (hour < 17) word = 'Good Afternoon';
    greetingEl.textContent = word;
  }

  const dateEl = document.getElementById('current-date');
  if (dateEl) {
    dateEl.textContent = new Date().toLocaleDateString('en-IN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  const insightEl = document.getElementById('ai-insight');
  if (insightEl) {
    const insights = [
      'Your Pitta balance favors cooling herbs this evening — consider cumin-coriander-fennel tea before sleep.',
      'Sleep efficiency rose 8% this week. Tulsi and warm milk may deepen tonight\'s rest.',
      'Hydration trails your weekly average. Add one glass of room-temperature water with lunch.',
      'Your biological rhythm aligns with early-morning movement — a light Sun Salutation may ground Vata.'
    ];
    insightEl.textContent = insights[hour % insights.length];
  }
})();
