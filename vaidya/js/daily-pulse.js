(function () {
  const form = document.querySelector('.pulse-form');
  const discs = document.querySelectorAll('.pulse-history__disc');
  const jarGroups = document.querySelectorAll('[data-jar-group]');
  const slider = document.getElementById('pulse-energy-slider');
  const energyValueEl = document.getElementById('pulse-energy-value');
  const hydrationDrops = document.querySelectorAll('.pulse-hydration__drop');
  const counter = document.getElementById('pulse-hydration-count');
  const editingLabel = document.getElementById('pulse-editing-label');
  const tipText = document.getElementById('pulse-tip-text');

  const ENERGY_LABELS = ['Wired', 'Grounded', 'Sluggish'];
  const tips = [
    'Drink warm water upon waking to kindle Agni before breakfast.',
    'Triphala at night supports gentle detox without aggravating Vata.',
    'Abhyanga with sesame oil on Fridays calms the nervous system.',
    'Avoid cold beverages with meals — they dampen digestive fire.',
    'Brahmi tea in the afternoon supports mental clarity without overstimulation.',
    'Early dinner before sunset aligns with circadian healing.',
    'Pranayama for five minutes after waking balances Prana Vayu.'
  ];

  let activeDateKey = '';
  let mockLogs = {};

  initDiscDates();
  mockLogs = buildMockLogs();

  function todayKey() {
    return new Date().toISOString().slice(0, 10);
  }

  function initDiscDates() {
    const today = new Date();
    discs.forEach((disc, i) => {
      const d = new Date(today);
      d.setDate(d.getDate() - (6 - i));
      const key = d.toISOString().slice(0, 10);
      disc.dataset.date = key;
      disc.dataset.dayName = d.toLocaleDateString('en-US', { weekday: 'long' });
      disc.innerHTML =
        '<span class="pulse-history__day">' + d.toLocaleDateString('en-US', { weekday: 'short' }) + '</span>' +
        '<span class="pulse-history__date">' + d.getDate() + '</span>';
      disc.setAttribute('aria-label', d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }));
      if (i === 6) {
        disc.classList.add('is-active');
        activeDateKey = key;
      }
    });
  }

  function buildMockLogs() {
    const logs = {};
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - (6 - i));
      const key = d.toISOString().slice(0, 10);
      logs[key] = {
        sleep: ['Heavy', 'Restless', 'Refreshed'][i % 3],
        digestion: ['Bloated', 'Acidic', 'Calm'][Math.floor(i / 2) % 3],
        energy: i % 3,
        movement: ['Rest', 'Light', 'Sweat'][i % 3],
        hydration: (i % 10) + 1
      };
    }
    return logs;
  }

  function updateEditingLabel(dateKey, dayName) {
    if (!editingLabel) return;
    if (dateKey === todayKey()) {
      editingLabel.textContent = 'Editing today';
    } else {
      editingLabel.textContent = 'Editing ' + dayName;
    }
  }

  function selectToggle(group, value) {
    group.querySelectorAll('.pulse-toggle').forEach((btn) => {
      const selected = btn.dataset.value === value;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-pressed', String(selected));
    });
  }

  function setHydration(count) {
    const n = Math.max(0, Math.min(10, count));
    hydrationDrops.forEach((drop, j) => {
      drop.classList.toggle('is-filled', j < n);
      drop.setAttribute('aria-pressed', String(j < n));
    });
    if (counter) counter.textContent = String(n);
  }

  function populateForm(data) {
    if (!data) return;
    jarGroups.forEach((group) => {
      const field = group.dataset.jarGroup;
      if (data[field] != null) selectToggle(group, data[field]);
    });
    if (slider) {
      slider.value = String(data.energy ?? 1);
      if (energyValueEl) energyValueEl.textContent = ENERGY_LABELS[data.energy] ?? 'Grounded';
      slider.setAttribute('aria-valuetext', ENERGY_LABELS[data.energy] ?? 'Grounded');
    }
    setHydration(data.hydration ?? 0);
  }

  function collectFormData() {
    const data = { energy: slider ? +slider.value : 1, hydration: counter ? +counter.textContent : 0 };
    jarGroups.forEach((group) => {
      const selected = group.querySelector('.pulse-toggle.is-selected');
      if (selected) data[group.dataset.jarGroup] = selected.dataset.value;
    });
    return data;
  }

  async function loadDayLogs(dateKey, dayName, idx) {
    discs.forEach((d) => d.classList.remove('is-active'));
    const disc = discs[idx];
    disc?.classList.add('is-active');
    activeDateKey = dateKey;
    updateEditingLabel(dateKey, dayName);

    form?.classList.add('is-loading');
    form?.classList.add('is-crossfade');

    try {
      const res = await fetch('/api/check-in?date=' + encodeURIComponent(dateKey));
      if (res.ok) {
        const data = await res.json();
        populateForm(data);
      } else {
        throw new Error('fallback');
      }
    } catch (_) {
      setTimeout(() => {
        populateForm(mockLogs[dateKey]);
        if (tipText) tipText.textContent = tips[idx % tips.length];
      }, 200);
    }

    setTimeout(() => {
      form?.classList.remove('is-loading');
      form?.classList.remove('is-crossfade');
    }, 320);
  }

  discs.forEach((disc, idx) => {
    disc.addEventListener('click', () => {
      loadDayLogs(disc.dataset.date, disc.dataset.dayName, idx);
    });
  });

  jarGroups.forEach((group) => {
    group.querySelectorAll('.pulse-toggle').forEach((btn) => {
      btn.setAttribute('aria-pressed', 'false');
      btn.addEventListener('click', () => selectToggle(group, btn.dataset.value));
    });
  });

  slider?.addEventListener('input', () => {
    const label = ENERGY_LABELS[+slider.value] || 'Grounded';
    if (energyValueEl) energyValueEl.textContent = label;
    slider.setAttribute('aria-valuetext', label);
  });

  hydrationDrops.forEach((drop, i) => {
    drop.addEventListener('click', () => {
      const glass = i + 1;
      const current = counter ? parseInt(counter.textContent, 10) : 0;
      if (current === glass) {
        setHydration(glass - 1);
      } else {
        setHydration(glass);
      }
    });
  });

  document.querySelector('.pulse-submit')?.addEventListener('click', () => {
    const payload = collectFormData();
    mockLogs[activeDateKey] = { ...mockLogs[activeDateKey], ...payload };
    const btn = document.querySelector('.pulse-submit');
    btn?.classList.add('is-pulsed');
    setTimeout(() => btn?.classList.remove('is-pulsed'), 600);
  });

  const activeDisc = document.querySelector('.pulse-history__disc.is-active');
  if (activeDisc) {
    updateEditingLabel(activeDisc.dataset.date, activeDisc.dataset.dayName);
    loadDayLogs(activeDisc.dataset.date, activeDisc.dataset.dayName, 6);
  }
})();
