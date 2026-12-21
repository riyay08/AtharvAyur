(function () {
  const layout = document.querySelector('.consult-layout');
  const toggle = document.querySelector('.consult-toggle-sessions');
  const viewport = document.querySelector('.consult-chat__viewport');
  const form = document.querySelector('.consult-input-dock');

  toggle?.addEventListener('click', () => layout?.classList.toggle('is-sessions-open'));

  const sessionTranscripts = {
    s1: [
      { role: 'ai', text: 'Welcome back. Would you like to continue discussing your Vata-pacifying evening routine?' },
      { role: 'user', text: 'Yes — what herbs help restless sleep?' },
      { role: 'ai', text: 'For restless sleep with Vata elevation, consider Ashwagandha with warm milk, Jatamansi, and a foot massage with Brahmi oil.' }
    ],
    s2: [
      { role: 'ai', text: 'Your recent check-ins show improved digestion. Shall we refine your post-meal ritual?' },
      { role: 'user', text: 'I still feel bloated after dinner.' },
      { role: 'ai', text: 'Try sipping ginger-cumin tea 20 minutes before meals and avoid raw salads after sunset.' }
    ],
    s3: [
      { role: 'ai', text: 'Hydration has been below your baseline this week. Would you like a simple dinacharya plan?' },
      { role: 'user', text: 'Something I can do in under a minute.' },
      { role: 'ai', text: 'Keep a copper vessel at your desk. Drink room-temperature water in three mindful sips each hour.' }
    ]
  };

  function clearMessages() {
    viewport?.querySelectorAll('.consult-msg').forEach((m) => m.remove());
  }

  function appendMsg(text, role) {
    const div = document.createElement('div');
    div.className = 'consult-msg consult-msg--' + role;
    div.textContent = text;
    viewport?.appendChild(div);
    viewport?.scrollTo({ top: viewport.scrollHeight, behavior: 'smooth' });
  }

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = form.querySelector('input');
    const text = input?.value.trim();
    if (!text) return;
    appendMsg(text, 'user');
    input.value = '';
    setTimeout(() => {
      appendMsg('Thank you for sharing. Based on your recent Daily Pulse, I recommend grounding breathwork and warm, cooked meals today.', 'ai');
    }, 800);
  });

  document.querySelectorAll('[data-resume-session]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.resumeSession;
      const transcript = sessionTranscripts[id];
      if (!transcript) return;
      clearMessages();
      transcript.forEach((msg, i) => {
        setTimeout(() => appendMsg(msg.text, msg.role), i * 200);
      });
      if (window.innerWidth <= 768) layout?.classList.remove('is-sessions-open');
    });
  });
})();
