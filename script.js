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
    if (!link || link.id === 'mail-app') return;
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
