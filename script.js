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
   FormSubmit checks for robots, emails the request to the address below and a
   copy to the requester, then sends the visitor back here. The copy only works
   with a normal form post and the robot check on, so don't switch to fetch(). */
const HIRE_EMAIL = 'hr@nthimpactsolutions.com';
const hire = document.getElementById('hire');
const hireForm = document.getElementById('hire-form');
const hirePart = (id) => document.getElementById(`hire-${id}`);
// What was typed is kept in this browser tab, so it survives a failed attempt
const draft = {
  save(entries) { try { sessionStorage.setItem('hire', JSON.stringify(entries)); } catch { /* not available */ } },
  load() { try { return JSON.parse(sessionStorage.getItem('hire')) || []; } catch { return []; } },
};
if (hire.showModal) {
  const showForm = (sent) => { hireForm.hidden = sent; hirePart('done').hidden = !sent; };
  const collect = () => {
    const data = {};
    for (const [k, raw] of new FormData(hireForm)) {
      const v = raw.trim();
      if (data[k]) data[k] += `; ${v}`; // several visa types can be ticked
      else if (v || k === '_honey') data[k] = v;
    }
    return data;
  };
  const refill = (entries) => {
    if (!entries.length) return;
    if (entries.some(([k]) => k === 'Visa type')) hireForm.querySelectorAll('[name="Visa type"]').forEach((box) => { box.checked = false; });
    entries.forEach(([k, v]) => hireForm.querySelectorAll(`[name="${k}"]`).forEach((field) => {
      if (field.type === 'checkbox' || field.type === 'radio') { if (field.value === v) field.checked = true; } else field.value = v;
    }));
  };
  const subjectOf = (data) => `Talent request: ${data['Job title'] || 'new role'}${data.Company ? ` (${data.Company})` : ''}`;
  refill(draft.load());

  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-hire]')) return;
    e.preventDefault();
    showForm(false);
    hire.showModal();
    hire.scrollTop = 0;
  });
  hirePart('close').addEventListener('click', () => hire.close());
  hirePart('again').addEventListener('click', () => { showForm(false); hire.scrollTop = 0; hireForm.elements['Job title'].focus(); });

  hireForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = collect();
    draft.save([...new FormData(hireForm)]);
    const post = document.createElement('form');
    post.method = 'POST';
    post.action = `https://formsubmit.co/${HIRE_EMAIL}`;
    post.hidden = true;
    const fields = {
      ...data,
      _subject: subjectOf(data),
      _template: 'table',
      _next: `${location.origin}${location.pathname}?request=sent`,
      _autoresponse: 'Thank you for your talent request to Nth Impact Solutions. A copy of your request is below. Our hiring team will reply to this email address.',
    };
    Object.entries(fields).forEach(([name, value]) => {
      const input = document.createElement('textarea');
      input.name = name;
      input.value = value;
      post.append(input);
    });
    document.body.append(post);
    hirePart('send').disabled = true;
    hirePart('send').textContent = 'Opening the robot check…';
    post.submit();
  });
  // Coming back with the Back button: make the form usable again
  addEventListener('pageshow', () => { hirePart('send').disabled = false; hirePart('send').textContent = 'Send request'; });

  hirePart('mail').addEventListener('click', (e) => {
    const data = collect();
    const body = Object.entries(data).filter(([k]) => k !== '_honey').map(([k, v]) => `${k === 'email' ? 'Email' : k}: ${v}`).join('\n');
    e.currentTarget.href = `mailto:${HIRE_EMAIL}?subject=${encodeURIComponent(subjectOf(data))}&body=${encodeURIComponent(body)}`;
  });

  // Back from FormSubmit after a successful request
  if (new URLSearchParams(location.search).get('request') === 'sent') {
    history.replaceState(null, '', location.pathname);
    const keep = draft.load().filter(([k]) => ['Contact name', 'Company', 'email', 'Phone', 'Requested by'].includes(k));
    const email = keep.find(([k]) => k === 'email');
    if (email) hirePart('reply').textContent = email[1];
    hireForm.reset();
    refill(keep); // in case they request another role
    draft.save(keep);
    showForm(true);
    hire.showModal();
    hirePart('done').focus();
  }
}
