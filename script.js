document.getElementById('year').textContent = new Date().getFullYear();

/* ---------- Live clock ---------- */
const clock = document.getElementById('clock');
function tick() {
  clock.textContent = new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'medium', timeZone: 'UTC' }) + ' UTC';
}
tick();
setInterval(tick, 1000);

/* ---------- Mobile menu ---------- */
const nav = document.getElementById('nav');
const menuButton = document.querySelector('.menu-button');
function setMenu(open) {
  nav.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', open);
  menuButton.textContent = open ? 'Close' : 'Menu';
}
menuButton.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

/* ---------- Service panels ---------- */
const panels = [...document.querySelectorAll('.panel')];
panels.forEach((panel) => panel.querySelector('button').addEventListener('click', () => {
  panels.forEach((p) => {
    p.classList.toggle('open', p === panel);
    p.querySelector('button').setAttribute('aria-expanded', p === panel);
  });
}));

/* ---------- Live IT: show the chosen problem ---------- */
const symptoms = [...document.querySelectorAll('.symptoms button')];
symptoms.forEach((button) => button.addEventListener('click', () => {
  symptoms.forEach((b) => {
    b.setAttribute('aria-pressed', b === button);
    document.getElementById(b.getAttribute('aria-controls')).hidden = b !== button;
  });
}));

/* ---------- Email buttons ----------
   Email links do nothing for visitors without an email program, so every one
   opens a small window with Gmail, Outlook, their own app, or copy. */
const mail = document.getElementById('mail');
const mailPart = (id) => document.getElementById(`mail-${id}`);
if (mail.showModal) {
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="mailto:"]');
    if (!link || link.id === 'mail-app' || link.dataset.hire !== undefined) return;
    e.preventDefault();
    const url = new URL(link.href), to = url.pathname;
    const subject = url.searchParams.get('subject') || 'Inquiry from Website', body = url.searchParams.get('body') || '';
    const q = encodeURIComponent;
    mailPart('to').textContent = to;
    mailPart('subject').textContent = `Subject: ${subject}`;
    mailPart('gmail').href = `https://mail.google.com/mail/?view=cm&fs=1&to=${q(to)}&su=${q(subject)}&body=${q(body)}`;
    mailPart('outlook').href = `https://outlook.office.com/mail/deeplink/compose?to=${q(to)}&subject=${q(subject)}&body=${q(body)}`;
    mailPart('app').href = `mailto:${to}?subject=${q(subject)}&body=${q(body)}`;
    mailPart('copy').textContent = 'Copy';
    mail.showModal();
  });
  mail.addEventListener('click', (e) => { if (e.target === mail) mail.close(); });
  mailPart('copy').addEventListener('click', async () => {
    let copied = false;
    try { await navigator.clipboard.writeText(mailPart('to').textContent); copied = true; } catch {
      getSelection().selectAllChildren(mailPart('to'));
      try { copied = document.execCommand('copy'); } catch { /* the address stays selected */ }
    }
    mailPart('copy').textContent = copied ? 'Copied' : 'Selected';
  });
}

/* ---------- Hire talent form ----------
   FormSubmit turns each request into an email to the address below. The first
   request after setup, or after changing the address, must be confirmed from
   an activation email sent there. */
const HIRE_EMAIL = 'hr@nthimpactsolutions.com';
const hire = document.getElementById('hire');
const hireForm = document.getElementById('hire-form');
const hirePart = (id) => document.getElementById(`hire-${id}`);
if (hire.showModal) {
  const showForm = (sent) => { hireForm.hidden = sent; hirePart('done').hidden = !sent; };
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-hire]')) return;
    e.preventDefault();
    showForm(false);
    hirePart('error').hidden = true;
    hire.showModal();
    hire.scrollTop = 0;
  });
  hirePart('close').addEventListener('click', () => hire.close());
  hirePart('again').addEventListener('click', () => { showForm(false); hire.scrollTop = 0; hireForm.elements['Job title'].focus(); });

  hireForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = {};
    for (const [k, raw] of new FormData(hireForm)) {
      const v = raw.trim();
      if (data[k]) data[k] += `; ${v}`; // several visa types can be ticked
      else if (v || k === '_honey') data[k] = v;
    }
    const subject = `Talent request: ${data['Job title']} (${data.Company})`;
    const send = hirePart('send');
    send.disabled = true;
    send.textContent = 'Sending…';
    hirePart('error').hidden = true;
    let sent = false;
    try {
      const response = await fetch(`https://formsubmit.co/ajax/${HIRE_EMAIL}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...data, _subject: subject, _template: 'table' }),
        signal: AbortSignal.timeout(20000),
      });
      const answer = await response.json();
      sent = response.ok && String(answer.success) === 'true';
    } catch { /* shown below */ }
    send.disabled = false;
    send.textContent = 'Send request';
    if (sent) {
      hirePart('reply').textContent = data.email;
      // Keep the contact details in case they request another role
      const keep = ['Contact name', 'Company', 'email', 'Phone', 'Requested by'];
      hireForm.reset();
      keep.forEach((k) => { hireForm.elements[k].value = data[k] || ''; });
      showForm(true);
      hire.scrollTop = 0;
      hirePart('done').focus();
    } else {
      const body = Object.entries(data).filter(([k]) => k !== '_honey').map(([k, v]) => `${k === 'email' ? 'Email' : k}: ${v}`).join('\n');
      hirePart('mail').href = `mailto:${HIRE_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      hirePart('error').hidden = false;
      hirePart('error').scrollIntoView({ block: 'center' });
    }
  });
}
