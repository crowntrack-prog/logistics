{
  const menu = document.querySelector('.menu-btn'), nav = document.querySelector('.nav');
  if (menu) menu.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menu.setAttribute('aria-expanded', open);
  });
  for (const dd of document.querySelectorAll('.dd')) {
    const b = dd.querySelector('button');
    b.addEventListener('click', e => { e.stopPropagation(); const o = dd.classList.toggle('open'); b.setAttribute('aria-expanded', o); });
  }
  document.addEventListener('click', e => {
    for (const dd of document.querySelectorAll('.dd.open')) if (!dd.contains(e.target)) { dd.classList.remove('open'); dd.querySelector('button').setAttribute('aria-expanded', false); }
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    for (const dd of document.querySelectorAll('.dd.open')) { dd.classList.remove('open'); dd.querySelector('button').focus(); }
  });

  // Quote / contact forms: the site is static, so compose an email to the sales inbox.
  const EMAIL = 'info@crowntrack.co.ke';
  const params = new URLSearchParams(location.search);
  for (const f of document.querySelectorAll('form.qf')) {
    const msg = f.querySelector('textarea[name=message]');
    if (params.get('product') && msg && !msg.value) msg.value = `I'd like a price for: ${params.get('product').slice(0, 80)}\n`;
    const svc = f.querySelector('select[name=service]');
    if (params.get('service') && svc) svc.value = params.get('service');
    f.addEventListener('submit', e => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(f));
      const subject = `Quote request: ${d.service || 'Fleet services'}${d.company ? ' – ' + d.company : ''}`;
      const body = [
        `Name: ${d.name || ''}`, `Company: ${d.company || ''}`, `Phone: ${d.phone || ''}`, `Email: ${d.email || ''}`,
        `Service: ${d.service || ''}`, `Fleet size: ${d.fleet || ''}`, '', d.message || '',
      ].join('\n');
      location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      const note = f.querySelector('.form-msg');
      if (note) { note.textContent = `Your email app should open with the request filled in. If it doesn't, email ${EMAIL} or call +254 733 656622.`; note.classList.add('show'); }
    });
  }
  const y = document.getElementById('year'); if (y) y.textContent = new Date().getFullYear();
}
