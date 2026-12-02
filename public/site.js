document.documentElement.classList.add('js'); // reveal animation only hides content when JS is running

// mobile menu
const menuBtn = document.querySelector('.menu-btn'), menu = document.getElementById('menu');
if (menuBtn) menuBtn.onclick = () => menuBtn.setAttribute('aria-expanded', menu.classList.toggle('open'));

// product tabs
const tabs = document.querySelectorAll('[role=tab]');
tabs.forEach(t => t.onclick = () => tabs.forEach(o => {
  o.setAttribute('aria-selected', o === t);
  document.getElementById(o.getAttribute('aria-controls')).hidden = o !== t;
}));

// whole card clickable via its heading link
document.querySelectorAll('.card').forEach(c => {
  const a = c.querySelector('h3 a');
  if (a) c.addEventListener('click', e => { if (!e.target.closest('a,button')) a.click(); });
});

// scroll reveal
const io = 'IntersectionObserver' in window && new IntersectionObserver(es => es.forEach(x => {
  if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); }
}), { threshold: .12 });
document.querySelectorAll('.reveal').forEach(el => io ? io.observe(el) : el.classList.add('in'));

// admin: confirm deletes, autosubmit status selects
document.querySelectorAll('form[data-confirm]').forEach(f => f.addEventListener('submit', e => { if (!confirm(f.dataset.confirm)) e.preventDefault(); }));
document.querySelectorAll('[data-autosubmit]').forEach(s => s.addEventListener('change', () => s.form.submit()));
