const menu = document.querySelector('#menu');
const navigation = document.querySelectorAll('#links a');
const pages = document.querySelectorAll('.page');
const smallScreen = matchMedia('(max-width: 600px)');

function updateMenu() {
  menu.hidden = !smallScreen.matches;
  menu.setAttribute('aria-expanded', 'false');
}

function showPage() {
  const target = document.getElementById(location.hash.slice(1));
  const page = target?.closest('.page') ?? document.querySelector('#home');
  for (const section of pages) section.hidden = section !== page;
  for (const link of navigation) {
    if (link.hash === '#' + page.id) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  updateMenu();
  if (target instanceof HTMLDetailsElement) {
    target.open = true;
    target.scrollIntoView({ block: 'nearest' });
  }
}

menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'));
});
smallScreen.addEventListener('change', updateMenu);
document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault();
  document.querySelector('#main').focus();
});
window.addEventListener('hashchange', () => {
  showPage();
  const activeSection = document.querySelector('.page:not([hidden])');
  const target = document.getElementById(location.hash.slice(1));
  if (target instanceof HTMLDetailsElement) target.querySelector('summary').focus();
  else {
    activeSection.querySelector('h1').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
});
showPage();

const colors = ['#f4c97b', '#f1a4bc', '#b2d9b4', '#e5a28d'];
const wire = document.querySelector('#lights');
for (let i = 0; i < 32; i++) {
  const bulb = document.createElement('span');
  bulb.className = 'bulb';
  bulb.style.color = colors[i % colors.length];
  wire.append(bulb);
}

const canvas = document.querySelector('#winter');
const ctx = canvas.getContext('2d');
if (ctx) setupWinter();

function setupWinter() {
  const backdrop = document.createElement('canvas');
  const scenery = backdrop.getContext('2d');
  const snowButton = document.querySelector('#snow');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let snow = !reducedMotion.matches;
  let frame = 0;
  let lastTime = null;
  let width = 0;
  let height = 0;

  const flakes = Array.from({ length: 100 }, () => ({
    x: Math.random(), y: Math.random(), radius: .5 + Math.random() * 1.55,
    speed: 12 + Math.random() * 30
  }));

  function drawScenery() {
    const sky = scenery.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#1e3936');
    sky.addColorStop(.7, '#65857a');
    sky.addColorStop(1, '#9aaaa0');
    scenery.fillStyle = sky;
    scenery.fillRect(0, 0, width, height);
    const halo = scenery.createRadialGradient(width * .79, height * .24, 4, width * .79, height * .24, 140);
    halo.addColorStop(0, '#f5ddad8c');
    halo.addColorStop(1, '#dedbb000');
    scenery.fillStyle = halo;
    scenery.fillRect(0, 0, width, height);
    scenery.fillStyle = '#ebe3c6';
    scenery.beginPath();
    scenery.arc(width * .79, height * .24, 21, 0, Math.PI * 2);
    scenery.fill();

    const layers = ['#536e60', '#36564a', '#223c34', '#182e27'];
    let seed = 42;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    for (let layer = 0; layer < layers.length; layer++) {
      const ground = height * (.68 + layer * .09);
      scenery.fillStyle = layers[layer];
      scenery.beginPath();
      scenery.moveTo(0, ground);
      scenery.bezierCurveTo(width * .35, ground - 45, width * .63, ground + 53, width, ground - 18);
      scenery.lineTo(width, height);
      scenery.lineTo(0, height);
      scenery.fill();
      for (let x = -12; x < width + 40; x += 14 + random() * (15 + layer * 12)) {
        const base = ground + 16 + random() * 14;
        const tall = (38 + random() * 66) * (1 + layer * .36);
        for (let branch = 0; branch < 5; branch++) {
          const top = base - tall + branch * tall * .14;
          const spread = tall * (.075 + branch * .039);
          scenery.beginPath();
          scenery.moveTo(x, top);
          scenery.lineTo(x - spread, top + tall * .4);
          scenery.lineTo(x + spread, top + tall * .4);
          scenery.closePath();
          scenery.fill();
        }
      }
    }
  }

  function render(time) {
    const dt = lastTime === null ? 0 : Math.min((time - lastTime) / 1000, .05);
    lastTime = time;
    ctx.drawImage(backdrop, 0, 0, width, height);
    if (!snow) return;
    ctx.fillStyle = '#f4fffad0';
    for (const flake of flakes) {
      flake.y = (flake.y + flake.speed * dt / height) % 1;
      flake.x = (flake.x + 6 * dt / width) % 1;
      ctx.beginPath();
      ctx.arc(flake.x * width, flake.y * height, flake.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    frame = requestAnimationFrame(render);
  }

  function refresh() {
    cancelAnimationFrame(frame);
    lastTime = null;
    snowButton.setAttribute('aria-pressed', String(snow));
    snowButton.textContent = snow ? 'Snow on' : 'Snow off';
    if (width && height && !document.hidden) render(0);
  }

  new ResizeObserver(() => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (width && height) {
      const scale = Math.min(devicePixelRatio, 2);
      canvas.width = backdrop.width = Math.round(width * scale);
      canvas.height = backdrop.height = Math.round(height * scale);
      ctx.scale(scale, scale);
      scenery.scale(scale, scale);
      drawScenery();
    }
    refresh();
  }).observe(canvas);

  snowButton.hidden = false;
  snowButton.addEventListener('click', () => {
    snow = !snow;
    refresh();
  });
  reducedMotion.addEventListener('change', () => {
    snow = !reducedMotion.matches;
    refresh();
  });
  document.addEventListener('visibilitychange', refresh);
}
