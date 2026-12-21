(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.querySelector('.atmosphere__canvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    let w, h, particles = [];
    const colors = ['#E8B923', '#6BAF7B', '#C87533', '#D4A090'];

    function resize() {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    }

    function initParticles() {
      particles = [];
      const count = Math.min(52, Math.floor(w * h / 25000));
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          size: Math.random() * 2.5 + 0.5,
          speedY: Math.random() * 0.35 + 0.08,
          speedX: (Math.random() - 0.5) * 0.15,
          opacity: Math.random() * 0.45 + 0.12,
          color: colors[Math.floor(Math.random() * colors.length)],
          isLeaf: Math.random() > 0.65,
          rot: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.02
        });
      }
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      particles.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = p.opacity;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.isLeaf) {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 2.2, p.size, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        p.y -= p.speedY;
        p.x += p.speedX;
        p.rot += p.rotSpeed;
        if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
      });
      requestAnimationFrame(draw);
    }

    resize();
    initParticles();
    draw();
    window.addEventListener('resize', () => { resize(); initParticles(); });
  }

  document.querySelectorAll('.atmosphere__orb').forEach((orb) => {
    document.addEventListener('mousemove', (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 24;
      const y = (e.clientY / window.innerHeight - 0.5) * 24;
      orb.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    });
  });

  document.querySelectorAll('.immersive-vault').forEach((vault) => {
    const sparksContainer = vault.querySelector('.vault-sparks');
    if (sparksContainer) {
      for (let i = 0; i < 14; i++) {
        const s = document.createElement('span');
        s.className = 'vault-spark';
        s.style.left = (8 + Math.random() * 84) + '%';
        s.style.top = (8 + Math.random() * 84) + '%';
        s.style.setProperty('--spark-dur', (3 + Math.random() * 4) + 's');
        s.style.animationDelay = (Math.random() * 4) + 's';
        sparksContainer.appendChild(s);
      }
    }

    vault.addEventListener('mousemove', (e) => {
      const r = vault.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      const rings = vault.querySelector('.vault-rings');
      if (rings) {
        rings.style.transform = 'rotateY(' + (x * 14) + 'deg) rotateX(' + (-y * 10) + 'deg)';
      }
    });
  });
})();
