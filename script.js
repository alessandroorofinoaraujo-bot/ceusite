const root = document.documentElement;
const header = document.querySelector('.site-header');
const hero = document.querySelector('.hero');
const rail = document.querySelector('.project-rail');
const projects = [...rail.querySelectorAll(':scope > article')];
const menu = document.querySelector('#menu');
const menuButton = document.querySelector('.menu-button');
const skyButton = document.querySelector('.sky-button');
const smallScreen = matchMedia('(max-width: 68rem)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const navigation = [...menu.querySelectorAll('a')].map(link => ({
  link,
  section: document.getElementById(link.hash.slice(1))
}));

root.classList.add('enhanced');
skyButton.hidden = false;
menuButton.hidden = false;

function toggleMenu(open) {
  menuButton.setAttribute('aria-expanded', String(open));
  menu.classList.toggle('is-open', open);
  header.classList.toggle('menu-open', open);
}

menuButton.addEventListener('click', () => {
  toggleMenu(menuButton.getAttribute('aria-expanded') !== 'true');
});

header.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('is-open')) {
    toggleMenu(false);
    menuButton.focus();
  }
});

menu.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (link && smallScreen.matches) {
    toggleMenu(false);
    document.getElementById(link.hash.slice(1))?.focus({ preventScroll: true });
  }
});

smallScreen.addEventListener('change', () => toggleMenu(false));

skyButton.addEventListener('click', () => {
  const aurora = root.dataset.sky !== 'aurora';
  root.dataset.sky = aurora ? 'aurora' : 'crepusculo';
  skyButton.setAttribute('aria-pressed', String(aurora));
  skyButton.querySelector('b').textContent = aurora ? 'Aurora' : 'Crepúsculo';
});

const manifesto = document.querySelector('blockquote em');
const phrase = manifesto.textContent.trim();
const readable = document.createElement('span');
readable.className = 'sr-only';
readable.textContent = phrase;
const words = document.createElement('span');
words.setAttribute('aria-hidden', 'true');

phrase.split(/\s+/).forEach((word, index) => {
  const span = document.createElement('span');
  span.className = 'word';
  span.textContent = word;
  span.style.setProperty('--word', index);
  words.append(span, ' ');
});
manifesto.replaceChildren(readable, words);

if ('IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in-view');
      reveal.unobserve(entry.target);
    }
  }, { threshold: .24 });

  for (const heading of document.querySelectorAll('.section h2, blockquote')) {
    reveal.observe(heading);
  }
}

const projectLinks = [...document.querySelectorAll('.project-index a')];
const clamp = value => Math.min(1, Math.max(0, value));
let currentSection;
let currentProject;
let previousScroll = -1;
let pendingFrame = 0;

function draw() {
  pendingFrame = 0;
  const height = window.innerHeight;
  const currentScroll = window.scrollY;
  const maxScroll = root.scrollHeight - height;
  const headerHeight = document.querySelector('.nav-shell').getBoundingClientRect().height;
  const railBounds = rail.getBoundingClientRect();
  const activeSection = navigation.findLast(item => item.section.getBoundingClientRect().top <= headerHeight + 45);
  const activeProject = projects.findLastIndex(project => project.getBoundingClientRect().top <= headerHeight + 45);

  header.classList.toggle('scrolled', currentScroll > 20);
  if (activeSection !== currentSection) {
    currentSection?.link.removeAttribute('aria-current');
    activeSection?.link.setAttribute('aria-current', 'location');
    currentSection = activeSection;
  }
  if (activeProject !== currentProject) {
    projectLinks[currentProject]?.classList.remove('is-active');
    projectLinks[activeProject]?.classList.add('is-active');
    currentProject = activeProject;
  }

  if (reducedMotion.matches) {
    hero.style.removeProperty('--drift');
    hero.style.removeProperty('--zoom');
    rail.style.setProperty('--rail', '100%');
  } else {
    const progress = clamp(currentScroll / Math.max(1, hero.offsetHeight));
    if (progress < 1 || previousScroll < hero.offsetHeight) {
      hero.style.setProperty('--drift', Math.round(progress * Math.min(130, height * .16)) + 'px');
      hero.style.setProperty('--zoom', 1 + progress * .16);
    }
    rail.style.setProperty('--rail', (clamp((height * .59 - railBounds.top) / railBounds.height) * 100) + '%');
  }
  header.style.setProperty('--page-progress', maxScroll > 0 ? clamp(currentScroll / maxScroll) : 0);
  previousScroll = currentScroll;
}

function schedule() {
  if (!pendingFrame) pendingFrame = requestAnimationFrame(draw);
}

function syncMotion() {
  root.classList.toggle('motion', !reducedMotion.matches);
  previousScroll = -1;
  schedule();
}

document.addEventListener('toggle', schedule, true);
window.addEventListener('scroll', schedule, { passive: true });
window.addEventListener('resize', schedule);
reducedMotion.addEventListener('change', syncMotion);
syncMotion();

// A person chooses the next photograph. The active image crossfades in place.
document.querySelectorAll('.scene-picker').forEach(picker => {
  const images = [...document.getElementById(picker.dataset.deck).querySelectorAll('img')];
  const buttons = [...picker.querySelectorAll('button')];
  let request = 0;
  picker.hidden = false;

  picker.addEventListener('click', async event => {
    const button = event.target.closest('button[data-scene]');
    if (!button) return;
    const latest = ++request;
    const next = Number(button.dataset.scene);
    if (button.getAttribute('aria-pressed') === 'true') return;
    try {
      await images[next].decode();
    } catch {
      return;
    }
    if (latest !== request) return;
    images.forEach((image, i) => {
      image.classList.toggle('is-current', i === next);
      image.setAttribute('aria-hidden', String(i !== next));
      buttons[i].setAttribute('aria-pressed', String(i === next));
    });
  });
});

function openProgram() {
  const target = document.getElementById(location.hash.slice(1));
  if (target?.classList.contains('program')) target.open = true;
}
document.querySelector('.program-intro').addEventListener('click', event => {
  const link = event.target.closest('a');
  if (link) document.getElementById(link.hash.slice(1)).open = true;
});
window.addEventListener('hashchange', openProgram);
openProgram();

const viewer = document.createElement('dialog');
if (typeof viewer.showModal === 'function') {
  const close = document.createElement('button');
  const picture = document.createElement('img');
  close.type = 'button';
  close.textContent = 'Fechar';
  viewer.className = 'art-viewer';
  viewer.setAttribute('aria-label', 'Arte ampliada');
  viewer.append(close, picture);
  document.body.append(viewer);
  let opener;

  document.querySelector('main').addEventListener('click', event => {
    const link = event.target.closest('.episode a, a[data-art]');
    if (!link || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    opener = link;
    picture.src = link.href;
    picture.alt = link.getAttribute('aria-label').replace('Ampliar arte: ', '');
    viewer.showModal();
  });

  close.addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target === viewer) {
      const bounds = viewer.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) viewer.close();
    }
  });
  viewer.addEventListener('close', () => {
    picture.removeAttribute('src');
    opener?.focus();
  });
}
