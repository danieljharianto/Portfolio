// Categories reflect the subject of each existing project; a project can span disciplines.
const projectCategories = {
  '22': ['architecture', 'computation'],
  '23': ['architecture', 'computation'],
  '19': ['urbanism', 'computation'],
  '24': ['computation'],
  '01': ['computation'],
  '02': ['computation'],
  '03': ['computation'],
  '04': ['computation'],
  '05': ['urbanism', 'writing'],
  '06': ['urbanism', 'writing'],
  '07': ['urbanism', 'architecture', 'computation'],
  '08': ['urbanism', 'computation'],
  '09': ['architecture', 'computation'],
  '10': ['architecture', 'computation'],
  '11': ['urbanism', 'computation'],
  '12': ['urbanism', 'computation'],
  '13': ['urbanism', 'architecture', 'computation'],
  '14': ['urbanism', 'computation'],
  '20': ['architecture'],
  '15': ['urbanism', 'architecture', 'computation'],
  '21': ['urbanism'],
  '16': ['urbanism', 'computation'],
  '17': ['urbanism', 'computation'],
  '18': ['urbanism', 'computation'],
};
const grid = document.getElementById('projectGrid');
const count = document.getElementById('project-count');
const filters = document.querySelectorAll('[data-filter]');
function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}
const cards = projects.map((project, index) => {
  const card = element('a', 'project-card');
  card.href = `project.html?id=${encodeURIComponent(project.id)}`;
  // Image fills the tile; year, title and one-line caption appear only on hover/focus (always shown on touch screens).
  const media = element('div', 'project-image-wrap');
  const src = project.thumb || project.image;
  if (src) {
    const img = element('img', 'project-img');
    if (project.thumb) {
      img.sizes = '(max-width: 600px) 100vw, (max-width: 1000px) 50vw, 390px';
      img.srcset = `${project.thumb.replace('.webp', '_640.webp')} 640w, ${project.thumb} 1200w`;
    }
    img.src = src;
    img.alt = ''; // The caption names this link.
    img.loading = index < 3 ? 'eager' : 'lazy';
    img.decoding = 'async';
    img.addEventListener('error', () => img.replaceWith(element('div', 'project-placeholder', project.medium)), { once: true });
    media.append(img);
  } else media.append(element('div', 'project-placeholder', project.medium));
  const caption = element('div', 'project-caption');
  caption.append(element('p', 'project-year', project.year), element('h2', 'project-title', project.title));
  const line = project.caption || project.medium;
  if (line) caption.append(element('p', 'project-medium', line));
  card.append(media, caption);
  grid.append(card);
  return { card, project, categories: projectCategories[project.id] || [] };
});
// Thumbnail veil (after the ecosistemaurbano.com opening): the tile shows one of the project's themes,
// flashes a line pattern, passes through a green tint, and reveals its image again.
// It plays once as each tile scrolls into view, then now and then on a random visible tile that is not hovered.
const veilPatterns = ['is-stripes', 'is-rings'];
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const pick = list => list[Math.floor(Math.random() * list.length)];
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
// The word is one of the project's own themes (urbanism, architecture, computation, writing), picked at random.
const themes = ['urbanism', 'architecture', 'computation', 'writing'];
const focusTopic = (project, categories) => pick(categories.length ? categories : themes);
const playing = new WeakSet();
async function playVeil({ card, project, categories }, { intro = false } = {}) {
  if (playing.has(card)) return;
  playing.add(card);
  const wrap = card.querySelector('.project-image-wrap');
  const img = card.querySelector('.project-img');
  let veil = wrap.querySelector('.project-intro');
  if (!veil) {
    // Idle replay: fade a fresh veil in over the image first.
    veil = element('div', 'project-intro is-done');
    veil.setAttribute('aria-hidden', 'true');
    veil.append(element('span', 'intro-word', focusTopic(project, categories)));
    wrap.append(veil);
    veil.getBoundingClientRect();
    veil.classList.remove('is-done');
    await wait(1100);
  } else await wait(150 + Math.random() * 900);
  if (!veil.isConnected) return playing.delete(card);
  veil.classList.add(pick(veilPatterns));
  await wait(450 + Math.random() * 400);
  if (intro && img && !img.complete) await new Promise(resolve => { img.addEventListener('load', resolve, { once: true }); img.addEventListener('error', resolve, { once: true }); });
  veil.classList.add('is-tint');
  await wait(350 + Math.random() * 300);
  veil.classList.add('is-done');
  await wait(700);
  veil.remove();
  playing.delete(card);
}
if (!reduceMotion && 'IntersectionObserver' in window) {
  const onScreen = new Set();
  const introDone = new WeakSet();
  const seen = new IntersectionObserver(entries => entries.forEach(entry => {
    const item = cards.find(({ card }) => card === entry.target);
    if (!entry.isIntersecting) { onScreen.delete(item); return; }
    onScreen.add(item);
    if (!introDone.has(item.card)) { introDone.add(item.card); playVeil(item, { intro: true }); }
  }), { threshold: .25 });
  cards.forEach(item => {
    const veil = element('div', 'project-intro');
    veil.setAttribute('aria-hidden', 'true');
    veil.append(element('span', 'intro-word', focusTopic(item.project, item.categories)));
    item.card.querySelector('.project-image-wrap').append(veil);
    // Hovering or focusing a tile clears its veil at once.
    const clear = () => item.card.querySelector('.project-intro')?.remove();
    item.card.addEventListener('mouseenter', clear);
    item.card.addEventListener('focus', clear);
    seen.observe(item.card);
  });
  const idle = () => {
    const candidates = [...onScreen].filter(({ card }) => !card.hidden && !card.matches(':hover, :focus-visible') && !playing.has(card));
    if (candidates.length && !document.hidden) playVeil(pick(candidates));
    setTimeout(idle, 2500 + Math.random() * 3000);
  };
  setTimeout(idle, 4000);
}
function filterProjects(category) {
  let visible = 0;
  cards.forEach(({ card, categories }) => {
    card.hidden = category !== 'all' && !categories.includes(category);
    if (!card.hidden) visible++;
  });
  filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === category)));
  count.textContent = `${String(visible).padStart(2, '0')} ${visible === 1 ? 'project' : 'projects'}`;
}
filters.forEach(button => button.addEventListener('click', () => filterProjects(button.dataset.filter)));
filterProjects('all');


// Featured projects rotate automatically every five seconds.
const heroContainer = document.getElementById('heroSlides');
if (heroContainer) {
  const featured = ['23', '05', '08', '13', '02'].map(id => projects.find(project => project.id === id)).filter(project => project?.image);
  let activeSlide = 0;
  const dots = document.getElementById('heroDots');
  const slides = featured.map((project, index) => {
    const link = element('a', 'hero-slide');
    link.href = `project.html?id=${encodeURIComponent(project.id)}`;
    link.setAttribute('aria-label', `View ${project.title}`);
    const img = element('img', '');
    // Sharp copies in two widths; without them (a new project) the original image is used.
    img.addEventListener('error', () => { img.removeAttribute('srcset'); }, { once: true });
    img.sizes = '100vw';
    img.srcset = `Image/Cover/${project.id}_1440.webp 1440w, Image/Cover/${project.id}.webp 2880w`;
    img.src = project.image;
    img.alt = project.title;
    img.decoding = 'async';
    img.loading = index === 0 ? 'eager' : 'lazy';
    link.append(img);
    heroContainer.append(link);
    if (dots) {
      const dot = element('button', 'hero-dot');
      dot.type = 'button';
      dot.setAttribute('aria-label', `Show ${project.title}`);
      dot.addEventListener('click', () => showSlide(index));
      dots.append(dot);
    }
    return link;
  });
  function showSlide(index) {
    activeSlide = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => { slide.hidden = i !== activeSlide; });
    if (dots) dots.querySelectorAll('.hero-dot').forEach((dot, i) => dot.setAttribute('aria-current', String(i === activeSlide)));
  }
  if (slides.length) {
    showSlide(0);
    window.setInterval(() => showSlide(activeSlide + 1), 5000);
  }
}
