const $ = s => document.querySelector(s), rows = [...document.querySelectorAll('#tools > li')].map(li => [li, li.textContent.toLowerCase()]), chips = [...document.querySelectorAll('.filters [data-job]')];
let job = new URLSearchParams(location.search).get('job') || '';
function show() {
  const q = $('#find').value.toLowerCase().trim().split(/\s+/).filter(Boolean), free = $('#free').checked; let n = 0;
  for (const [li, text] of rows) { const ok = (!job || li.dataset.jobs.split(' ').includes(job)) && (!free || li.dataset.price !== 'check') && q.every(w => text.includes(w)); li.hidden = !ok; n += ok; }
  chips.forEach(c => c.setAttribute('aria-pressed', c.dataset.job === job)); $('#count').textContent = n === 1 ? '1 tool' : `${n} tools`; $('#none').hidden = n > 0;
}
chips.forEach(c => { c.onclick = () => { job = c.dataset.job; show(); }; }); $('#find').oninput = show; $('#free').onchange = show; show();
