(function () {
  let activePeriod = '30d';
  let lineChart;
  let barChart;

  const chartColors = {
    sleep: '#6BAF7B',
    energy: '#E8B923',
    digestion: '#E8743B',
    baseline: '#2A8A8A'
  };

  const datasets = {
    '30d': {
      line: {
        labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
        sleep: [2.2, 2.5, 2.8, 3.1],
        energy: [2.0, 2.3, 2.4, 2.7],
        digestion: [2.5, 2.4, 2.6, 2.8]
      },
      bar: { you: [78, 72, 85], baseline: [70, 70, 70] }
    },
    '3mo': {
      line: {
        labels: ['Jan', 'Feb', 'Mar'],
        sleep: [2.4, 2.7, 2.9],
        energy: [2.1, 2.5, 2.6],
        digestion: [2.3, 2.5, 2.7]
      },
      bar: { you: [74, 69, 82], baseline: [70, 70, 70] }
    },
    '6mo': {
      line: {
        labels: ['Q3', 'Q4', 'Q1', 'Q2'],
        sleep: [2.1, 2.4, 2.6, 2.9],
        energy: [1.9, 2.2, 2.4, 2.7],
        digestion: [2.2, 2.4, 2.5, 2.8]
      },
      bar: { you: [71, 73, 80, 84], baseline: [70, 70, 70, 70] }
    }
  };

  function getLineData(period) {
    const d = datasets[period].line;
    return {
      labels: d.labels,
      datasets: [
        { label: 'Sleep', data: d.sleep, borderColor: chartColors.sleep, backgroundColor: 'rgba(61,90,69,0.08)', tension: 0.35, fill: true },
        { label: 'Energy', data: d.energy, borderColor: chartColors.energy, backgroundColor: 'rgba(212,160,23,0.06)', tension: 0.35, fill: true },
        { label: 'Digestion', data: d.digestion, borderColor: chartColors.digestion, backgroundColor: 'rgba(232,116,59,0.06)', tension: 0.35, fill: true }
      ]
    };
  }

  function getBarData(period) {
    const d = datasets[period].bar;
    const labels = period === '6mo' ? ['Sleep', 'Energy', 'Digestion', 'Balance'] : ['Sleep', 'Energy', 'Digestion'];
    return {
      labels,
      datasets: [
        { label: 'You', data: d.you, backgroundColor: 'rgba(212,160,23,0.75)', borderRadius: 4 },
        { label: 'Baseline', data: d.baseline, backgroundColor: 'rgba(31,111,120,0.55)', borderRadius: 4 }
      ]
    };
  }

  function initCharts() {
    const lineCtx = document.getElementById('chart-line');
    const barCtx = document.getElementById('chart-bar');
    if (!lineCtx || !barCtx || typeof Chart === 'undefined') return;

    Chart.defaults.color = '#B8A898';
    Chart.defaults.borderColor = 'rgba(200, 117, 51, 0.2)';
    Chart.defaults.font.family = 'Mulish, sans-serif';

    lineChart = new Chart(lineCtx, {
      type: 'line',
      data: getLineData(activePeriod),
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 1400, easing: 'easeOutQuart' },
        scales: {
          x: { grid: { color: 'rgba(107, 175, 123, 0.1)' }, ticks: { color: '#B8A898' } },
          y: { min: 0, max: 4, grid: { color: 'rgba(107, 175, 123, 0.1)' }, ticks: { color: '#B8A898' }, title: { display: true, text: 'Wellness index', color: '#C87533' } }
        },
        plugins: { legend: { position: 'bottom', labels: { color: '#E8DFD0', usePointStyle: true } } }
      }
    });

    barChart = new Chart(barCtx, {
      type: 'bar',
      data: getBarData(activePeriod),
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 1100, delay: (ctx) => ctx.dataIndex * 90 },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#B8A898' } },
          y: { min: 0, max: 100, grid: { color: 'rgba(107, 175, 123, 0.1)' }, ticks: { color: '#B8A898' } }
        },
        plugins: { legend: { position: 'bottom', labels: { color: '#E8DFD0' } } }
      }
    });
  }

  document.querySelectorAll('.analytics-folio-tabs button').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.analytics-folio-tabs button').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      activePeriod = btn.dataset.period;
      if (lineChart) {
        lineChart.data = getLineData(activePeriod);
        lineChart.update();
      }
      if (barChart) {
        barChart.data = getBarData(activePeriod);
        barChart.update();
      }
    });
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCharts);
  } else {
    initCharts();
  }
})();
