const menuToggle=document.querySelector('#menuToggle');const primaryNav=document.querySelector('#primaryNav');menuToggle?.addEventListener('click',()=>{const open=menuToggle.getAttribute('aria-expanded')==='true';menuToggle.setAttribute('aria-expanded',String(!open));primaryNav.classList.toggle('is-open',!open)});primaryNav?.addEventListener('click',()=>{menuToggle?.setAttribute('aria-expanded','false');primaryNav.classList.remove('is-open')});
const imageModal=document.querySelector('#imageModal');const imageOpen=document.querySelector('#wardrobeEnlarge');const imageClose=document.querySelector('#imageClose');let imageLastFocus=null;function closeImage(){imageModal.hidden=true;imageLastFocus?.focus()}function openImage(){imageLastFocus=document.activeElement;imageModal.hidden=false;imageClose.focus()}imageOpen?.addEventListener('click',openImage);imageClose?.addEventListener('click',closeImage);imageModal?.addEventListener('click',(event)=>{if(event.target===imageModal)closeImage()});imageModal?.addEventListener('keydown',(event)=>{if(event.key==='Escape'){event.preventDefault();closeImage()}});
const modal=document.querySelector('#settingsModal');const openButton=document.querySelector('#readingSettings');const closeButton=document.querySelector('#settingsClose');const largeText=document.querySelector('#largeText');const reduceMotion=document.querySelector('#reduceMotion');let lastFocus=null;
function focusables(){return [...modal.querySelectorAll('button,input,a,[tabindex]:not([tabindex="-1"])')].filter((element)=>!element.disabled)}
function closeSettings(){modal.hidden=true;document.body.classList.remove('large-text','reduced-motion');if(largeText.checked)document.body.classList.add('large-text');if(reduceMotion.checked)document.body.classList.add('reduced-motion');lastFocus?.focus()}
function openSettings(){lastFocus=document.activeElement;modal.hidden=false;closeButton.focus()}
openButton.addEventListener('click',openSettings);closeButton.addEventListener('click',closeSettings);modal.addEventListener('click',(event)=>{if(event.target===modal)closeSettings()});modal.addEventListener('keydown',(event)=>{if(event.key==='Escape'){event.preventDefault();closeSettings();return}if(event.key!=='Tab')return;const all=focusables();const first=all[0];const last=all[all.length-1];if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}});[largeText,reduceMotion].forEach((input)=>input.addEventListener('change',()=>{document.body.classList.toggle('large-text',largeText.checked);document.body.classList.toggle('reduced-motion',reduceMotion.checked)}));
// USD waterfall: monetary amounts are integer cents, limits match the form.
const money = {
  gross: document.querySelector('#grossInput'),
  cost: document.querySelector('#costInput'),
  discovery: document.querySelector('#discoveryInput'),
  distribution: document.querySelector('#distInput'),
  collection: document.querySelector('#collectInput')
};
const output = {
  distribution: document.querySelector('#distRateOut'),
  collection: document.querySelector('#collectRateOut'),
  gross: document.querySelector('#grossOut'),
  deductions: document.querySelector('#deductionsOut'),
  net: document.querySelector('#netOut'),
  costs: document.querySelector('#costsOut'),
  recoup: document.querySelector('#recoupOut'),
  shortfall: document.querySelector('#shortfallOut'),
  breakEven: document.querySelector('#breakEvenOut'),
  pool: document.querySelector('#poolOut')
};
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const format = cents => usd.format(cents / 100);
const bounded = (value, max) => Number.isFinite(value) ? Math.min(max, Math.max(0, value)) : 0;
const cents = input => Math.round(bounded(input.valueAsNumber, 1000000000) * 100);
const percent = (input, max) => Math.round(bounded(input.valueAsNumber, max));
function updateWaterfall() {
  const gross = cents(money.gross);
  const costs = cents(money.cost) + cents(money.discovery);
  const distribution = percent(money.distribution, 30);
  const collection = percent(money.collection, 20);
  const combined = distribution + collection;
  const deductions = Math.round(gross * combined / 100);
  const net = gross - deductions;
  const recoup = Math.min(net, costs);
  const shortfall = costs - recoup;
  const pool = net - recoup;
  // Round upward to a whole USD: costs in cents divided by retained percent.
  const breakEven = Math.ceil(costs / (100 - combined)) * 100;
  output.distribution.textContent = distribution + '%';
  output.collection.textContent = collection + '%';
  output.gross.textContent = format(gross);
  output.deductions.textContent = deductions ? '−' + format(deductions) : format(0);
  output.net.textContent = format(net);
  output.costs.textContent = format(costs);
  output.recoup.textContent = format(recoup);
  output.shortfall.textContent = format(shortfall);
  output.breakEven.textContent = format(breakEven);
  output.pool.textContent = format(pool);
}
Object.values(money).forEach(input => input.addEventListener('input', updateWaterfall));
updateWaterfall();
