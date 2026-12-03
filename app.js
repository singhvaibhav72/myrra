const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const mobile = window.matchMedia('(max-width: 600px)');
const parallaxItems = [...document.querySelectorAll('[data-parallax]')];
let scheduled = false;
function updateParallax() {
  const disabled = reducedMotion.matches || mobile.matches;
  const updates = parallaxItems.map(element => {
    if (disabled) return [element, ''];
    const rect = element.parentElement.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > innerHeight) return null;
    const offset = (innerHeight / 2 - rect.top - rect.height / 2) * Number(element.dataset.parallax);
    return [element, `translate3d(0,${Math.max(-120, Math.min(120, offset))}px,0)`];
  });
  for (const update of updates) {
    if (update) update[0].style.transform = update[1];
  }
  updateCraft();
  scheduled = false;
}
function requestUpdate() { if (!scheduled) { scheduled = true; requestAnimationFrame(updateParallax); } }
addEventListener('scroll', requestUpdate, { passive: true });
addEventListener('resize', requestUpdate);
reducedMotion.addEventListener('change', requestUpdate);
const menu = document.querySelector('.menu');
const navigation = document.querySelector('#navigation');
menu.addEventListener('click', () => { const open = menu.getAttribute('aria-expanded') !== 'true'; menu.setAttribute('aria-expanded', String(open)); navigation.classList.toggle('open', open); menu.textContent = open ? 'Close' : 'Menu'; });
navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', () => { menu.setAttribute('aria-expanded', 'false'); navigation.classList.remove('open'); menu.textContent = 'Menu'; }));
// Decode the craft images once, before revealing them. Scrolling only changes
// opacity on existing layers; it never replaces a visible image's source.
const chapters = [...document.querySelectorAll('.chapter')];
const craftImage = document.querySelector('#craft-image');
const craftVisual = document.querySelector('.craft-visual');
const craftCaption = document.querySelector('#craft-caption');
const craftCount = document.querySelector('.craft-count');
let chapterStarts = [];
let activeChapter = -1;
const craftLayers = chapters.map((chapter, index) => {
  const image = index === 0 ? craftImage : new Image();
  image.classList.add('craft-layer');
  image.alt = chapter.dataset.alt;
  image.decoding = 'async';
  image.loading = 'eager';
  if (index !== 0) {
    image.src = `assets/${chapter.dataset.image}.jpg`;
    craftVisual.insertBefore(image, craftCaption.parentElement);
  }
  image.setAttribute('aria-hidden', 'true');
  return { image, ready: false };
});
function measureChapters() {
  chapterStarts = chapters.map(chapter => chapter.getBoundingClientRect().top + scrollY);
  updateCraft();
}
function updateCraft() {
  if (!chapterStarts.length) return;
  const position = scrollY + innerHeight * .55;
  let next = 0;
  if (!mobile.matches) {
    for (let index = 1; index < chapterStarts.length; index++) {
      if (position >= chapterStarts[index]) next = index;
    }
  }
  if (next === activeChapter || !craftLayers[next].ready) return;
  activeChapter = next;
  craftLayers.forEach(({ image }, index) => {
    image.classList.toggle('is-active', index === next);
    image.setAttribute('aria-hidden', String(index !== next));
  });
  craftCaption.textContent = chapters[next].dataset.caption;
  craftCount.textContent = `0${next + 1} / 03`;
}
craftLayers.forEach(async layer => {
  try {
    await layer.image.decode();
    layer.ready = true;
    updateCraft();
  } catch {
    // Keep the last successfully decoded image visible if an asset fails.
  }
});
new ResizeObserver(measureChapters).observe(document.querySelector('.craft-grid'));
addEventListener('resize', measureChapters);
document.fonts.ready.then(measureChapters);
measureChapters();
updateParallax();
for (const button of document.querySelectorAll('[data-filter]')) button.addEventListener('click', () => {
  document.querySelectorAll('[data-filter]').forEach(item => { const active = item === button; item.classList.toggle('active', active); item.setAttribute('aria-pressed', String(active)); });
  document.querySelectorAll('[data-category]').forEach(card => { card.hidden = button.dataset.filter !== 'all' && card.dataset.category !== button.dataset.filter; });
  requestUpdate();
});
const enquiryDialog = document.querySelector('#enquiry-dialog');
const detailDialog = document.querySelector('#detail-dialog');
function openDialog(dialog) { document.querySelectorAll('dialog[open]').forEach(open => open.close()); dialog.showModal(); document.body.classList.add('modal-open'); }
for (const button of document.querySelectorAll('[data-enquire]')) button.addEventListener('click', () => openDialog(enquiryDialog));
document.querySelectorAll('[data-detail]').forEach((card, index) => card.addEventListener('click', () => { showLook(index); openDialog(detailDialog); }));
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close-dialog').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target !== dialog) return; const rect = dialog.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close(); });
  dialog.addEventListener('close', () => { if (!document.querySelector('dialog[open]')) document.body.classList.remove('modal-open'); });
}
document.querySelector('#enquiry-form').addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  document.querySelector('#form-status').textContent = `${data.get('name')}, your draft is ready: ${data.get('interest')} · ${data.get('palette')} · ${data.get('quantity')}. ${data.get('idea') || 'Details to be discussed.'} Reply address: ${data.get('email')}. Demo only — nothing sent or saved.`;
});

// Material options are a fixed catalogue; stored board entries contain indices only.
const materials = [
  { name: 'Sculpted weave', image: 'fabric', description: 'A study in flowing folds, expressive surfaces and the quiet character of woven cloth.' },
  { name: 'Natural thread', image: 'yarn', description: 'The rhythm of spun yarn. A tactile exploration of structure, softness and natural character.' },
  { name: 'Everyday form', image: 'fashion', description: 'Relaxed tailoring and considered proportions. An exploration of cloth in its final form.' }
];
const colours = [
  { name: 'Chalk', hex: '#e7dfca', note: 'warm and understated' },
  { name: 'Sage', hex: '#7c8964', note: 'grounded and botanical' },
  { name: 'Terracotta', hex: '#bd795e', note: 'earthy and expressive' },
  { name: 'Indigo', hex: '#526883', note: 'quiet and considered' }
];
let selectedMaterial = 0;
let selectedColour = 0;
let materialRequest = 0;
const studioImage = document.querySelector('#material-image');
const colourWash = document.querySelector('.colour-wash');
async function updateMaterial() {
  const request = ++materialRequest;
  const material = materials[selectedMaterial];
  const decoded = new Image();
  decoded.src = `assets/${material.image}.jpg`;
  try { await decoded.decode(); } catch { return; }
  if (request !== materialRequest) return;
  studioImage.src = decoded.src;
  studioImage.alt = material.description;
  document.querySelector('#material-name').textContent = material.name;
  document.querySelector('#material-description').textContent = material.description;
}
document.querySelectorAll('[data-material]').forEach(button => button.addEventListener('click', () => {
  selectedMaterial = Number(button.dataset.material);
  document.querySelectorAll('[data-material]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  updateMaterial();
}));
document.querySelectorAll('[data-colour]').forEach(button => button.addEventListener('click', () => {
  selectedColour = Number(button.dataset.colour);
  document.querySelectorAll('[data-colour]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  colourWash.style.backgroundColor = colours[selectedColour].hex;
  colourWash.style.opacity = selectedColour === 0 ? '0' : '.65';
  document.querySelector('#colour-name').textContent = `${colours[selectedColour].name} · ${colours[selectedColour].note}`;
}));
let board = [];
let boardStorage = true;
try {
  const saved = JSON.parse(localStorage.getItem('meera-studies') || '[]');
  if (Array.isArray(saved)) board = saved.filter(item => item && Number.isInteger(item.material) && item.material >= 0 && item.material < materials.length && Number.isInteger(item.colour) && item.colour >= 0 && item.colour < colours.length).slice(0, 12);
} catch { boardStorage = false; }
function persistBoard() {
  try { localStorage.setItem('meera-studies', JSON.stringify(board)); }
  catch { boardStorage = false; }
  document.querySelector('#board-status').textContent = boardStorage ? 'Saved on this browser. Your moodboard stays with you.' : 'Saved for this visit. Browser storage is unavailable; download your board to keep it.';
}
function renderBoard() {
  const container = document.querySelector('#board-items');
  container.replaceChildren();
  board.forEach((item, index) => {
    const card = document.createElement('article');
    card.className = 'board-card';
    const image = document.createElement('img');
    image.src = `assets/${materials[item.material].image}.jpg`;
    image.alt = materials[item.material].name;
    const strip = document.createElement('div');
    strip.className = 'board-strip';
    strip.style.backgroundColor = colours[item.colour].hex;
    const title = document.createElement('h3');
    title.textContent = materials[item.material].name;
    const caption = document.createElement('p');
    caption.textContent = colours[item.colour].name;
    const remove = document.createElement('button');
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', `Remove ${title.textContent}, ${caption.textContent}`);
    remove.addEventListener('click', () => { board.splice(index, 1); persistBoard(); renderBoard(); });
    card.append(image, strip, title, caption, remove);
    container.append(card);
  });
  document.querySelector('#board-empty').hidden = board.length > 0;
  document.querySelector('#download-board').disabled = board.length === 0;
  document.querySelector('#clear-board').disabled = board.length === 0;
}
function saveStudy(material, colour, status) {
  if (board.some(item => item.material === material && item.colour === colour)) { status.textContent = 'Already on your moodboard.'; return; }
  if (board.length >= 12) { status.textContent = 'Your board has 12 studies. Remove one to make room for another.'; return; }
  board.push({ material, colour }); persistBoard(); renderBoard();
  status.textContent = `${materials[material].name} in ${colours[colour].name} added to your moodboard.`;
}
document.querySelector('#save-study').addEventListener('click', () => saveStudy(selectedMaterial, selectedColour, document.querySelector('#studio-status')));
document.querySelector('#clear-board').addEventListener('click', () => { board = []; persistBoard(); renderBoard(); });
document.querySelector('#download-board').addEventListener('click', async () => {
  const studies = board.map(item => ({ ...item }));
  const status = document.querySelector('#board-status');
  status.textContent = 'Preparing your moodboard…';
  try {
    const images = await Promise.all(studies.map(async item => { const image = new Image(); image.src = `assets/${materials[item.material].image}.jpg`; await image.decode(); return image; }));
    const canvas = document.createElement('canvas');
    canvas.width = 1400; canvas.height = 220 + Math.ceil(studies.length / 3) * 480;
    const context = canvas.getContext('2d');
    context.fillStyle = '#f3f1e9'; context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#23281f'; context.font = '54px Georgia'; context.fillText('meera / material moodboard', 60, 85);
    context.font = '18px Arial'; context.fillText('A creative direction · Illustrative imagery and colour studies', 60, 125);
    studies.forEach((item, index) => {
      const x = 60 + (index % 3) * 435, y = 180 + Math.floor(index / 3) * 480;
      const image = images[index];
      const scale = Math.max(410 / image.width, 340 / image.height);
      context.save(); context.beginPath(); context.rect(x, y, 410, 340); context.clip();
      context.drawImage(image, x + (410 - image.width * scale) / 2, y + (340 - image.height * scale) / 2, image.width * scale, image.height * scale); context.restore();
      context.fillStyle = colours[item.colour].hex; context.fillRect(x, y + 340, 410, 25);
      context.fillStyle = '#23281f'; context.font = '24px Georgia'; context.fillText(materials[item.material].name, x, y + 405);
      context.font = '17px Arial'; context.fillText(colours[item.colour].name, x, y + 435);
    });
    canvas.toBlob(blob => {
      if (!blob) { status.textContent = 'Could not create the download. Please try again.'; return; }
      const url = URL.createObjectURL(blob); const link = document.createElement('a');
      link.href = url; link.download = 'meera-material-moodboard.png'; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      status.textContent = 'Your moodboard download is ready.';
    }, 'image/png');
  } catch { status.textContent = 'An image could not load. Please try the download again.'; }
});
renderBoard(); persistBoard();

const looks = [
  { material: 2, title: 'Everyday, considered', copy: 'Relaxed tailoring and quiet confidence. An illustrative direction for woven apparel, shown in original generated imagery.' },
  { material: 0, title: 'The language of texture', copy: 'Soft folds, expressive surfaces and a natural palette. A conceptual study of cloth, light and movement.' },
  { material: 1, title: 'Where it all begins', copy: 'An intimate study of yarn, revealing the rhythm and character of the first thread.' }
];
let currentLook = 0;
const lookbookPhoto = document.querySelector('.lookbook-photo');
const lookLayers = looks.map((look, index) => {
  const image = index === 0 ? document.querySelector('#lookbook-image') : new Image();
  image.src = `assets/${materials[look.material].image}.jpg`;
  image.alt = look.title;
  image.classList.add('look-layer');
  if (index !== 0) lookbookPhoto.prepend(image);
  return image;
});
function showLook(index) {
  currentLook = (index + looks.length) % looks.length;
  const look = looks[currentLook];
  lookLayers.forEach((image, index) => {
    image.classList.toggle('is-active', index === currentLook);
    image.setAttribute('aria-hidden', String(index !== currentLook));
  });
  document.querySelector('#dialog-title').textContent = look.title;
  document.querySelector('#dialog-description').textContent = look.copy;
  document.querySelector('#lookbook-count').textContent = `${currentLook + 1} / ${looks.length}`;
  document.querySelector('#lookbook-status').textContent = '';
}
document.querySelector('#previous-look').addEventListener('click', () => showLook(currentLook - 1));
document.querySelector('#next-look').addEventListener('click', () => showLook(currentLook + 1));
detailDialog.addEventListener('keydown', event => {
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); showLook(currentLook + (event.key === 'ArrowRight' ? 1 : -1)); }
});
document.querySelector('#save-look').addEventListener('click', () => saveStudy(looks[currentLook].material, 0, document.querySelector('#lookbook-status')));

const processDetails = [
  ['The first thread', 'Every material story begins with yarn. Texture and character start here, long before a silhouette takes shape.'],
  ['A surface takes shape', 'Knitting and weaving turn individual threads into a fabric with its own structure, drape and expression.'],
  ['The finishing touch', 'A conceptual look at how surface, handle and colour help define a material’s final character.'],
  ['An idea becomes wearable', 'Cutting and construction bring the material into form, connecting fabric development with the finished garment.']
];
document.querySelectorAll('[data-process]').forEach(button => button.addEventListener('click', () => {
  const index = Number(button.dataset.process);
  document.querySelectorAll('[data-process]').forEach((item, itemIndex) => { item.setAttribute('aria-pressed', String(item === button)); item.classList.toggle('completed', itemIndex < index); });
  document.querySelector('#process-title').textContent = processDetails[index][0];
  document.querySelector('#process-copy').textContent = processDetails[index][1];
}));
document.querySelector('#transformation').addEventListener('input', event => document.querySelector('.comparison').style.setProperty('--split', `${Number(event.target.value)}%`));
const hotspotDetails = [
  ['Look closer: the surface', 'Fine texture catches the light, giving a simple ivory surface its depth and character.'],
  ['Look closer: the construction', 'Collar, cuff and seam create a visual rhythm. Small details give a relaxed garment its structure.'],
  ['Look closer: the silhouette', 'Generous proportions and a soft drape let the material move naturally with the body.']
];
document.querySelectorAll('[data-hotspot]').forEach(button => button.addEventListener('click', () => {
  document.querySelectorAll('[data-hotspot]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  const detail = hotspotDetails[Number(button.dataset.hotspot)];
  document.querySelector('#hotspot-title').textContent = detail[0];
  document.querySelector('#hotspot-copy').textContent = detail[1];
}));
const themeToggle = document.querySelector('.theme-toggle');
function setEvening(evening) {
  document.documentElement.dataset.theme = evening ? 'evening' : 'daylight';
  themeToggle.textContent = evening ? 'Daylight' : 'Evening';
  themeToggle.setAttribute('aria-pressed', String(evening));
  themeToggle.setAttribute('aria-label', evening ? 'Switch to daylight theme' : 'Switch to evening theme');
  document.querySelector('meta[name="theme-color"]').content = evening ? '#1c241e' : '#f3f1e9';
}
try { setEvening(localStorage.getItem('meera-theme') === 'evening'); } catch { setEvening(false); }
themeToggle.addEventListener('click', () => {
  const evening = document.documentElement.dataset.theme !== 'evening'; setEvening(evening);
  try { localStorage.setItem('meera-theme', evening ? 'evening' : 'daylight'); } catch { /* Theme still works for this visit. */ }
});
// The progress thread is native scroll-driven CSS. Reveals run once, off the scroll path.
if (!reducedMotion.matches) {
  const revealObserver = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.classList.add('revealed'); revealObserver.unobserve(entry.target); }
  }), { threshold: .08 });
  document.querySelectorAll('.section-top,.collection-title,.lab-grid,.workshop-grid,.heritage>div').forEach(element => { element.classList.add('reveal-ready'); revealObserver.observe(element); });
}
try {
  if (!sessionStorage.getItem('meera-entered') && !reducedMotion.matches && scrollY < 200) document.querySelector('.hero').classList.add('first-visit');
  sessionStorage.setItem('meera-entered', 'yes');
} catch { /* Entrance is optional when storage is unavailable. */ }

// The image itself and the labelled range control offer the same comparison.
const comparison = document.querySelector('.comparison');
const comparisonRange = document.querySelector('#transformation');
let comparisonBounds;
function moveComparison(event) {
  if (!comparisonBounds) return;
  const value = Math.round(Math.max(0, Math.min(100, (event.clientX - comparisonBounds.left) / comparisonBounds.width * 100)));
  comparisonRange.value = String(value);
  comparison.style.setProperty('--split', `${value}%`);
}
comparison.addEventListener('pointerdown', event => {
  comparisonBounds = comparison.getBoundingClientRect();
  comparison.setPointerCapture(event.pointerId);
  moveComparison(event);
});
comparison.addEventListener('pointermove', moveComparison);
comparison.addEventListener('pointerup', () => { comparisonBounds = null; });
comparison.addEventListener('pointercancel', () => { comparisonBounds = null; });
