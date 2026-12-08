'use strict';

const language = document.querySelector('#language');
const statusLine = document.querySelector('#status');
const dialog = document.querySelector('#manual-copy');
const manualValue = document.querySelector('#manual-value');
const shareButton = document.querySelector('#share');
const copyLink = document.querySelector('#copy-link');
const qrFrame = document.querySelector('#qr');
const translations = new Map();
const supported = ['fr', 'en', 'ht'];
const base = new URL('./', document.baseURI);
const profileUrl = document.querySelector('link[rel="canonical"]')?.href ?? base.href;
let messages = {};
let languageRequest = 0;
let statusTimer;
const copyTimers = new WeakMap();

function notify(message) {
  statusLine.textContent = message;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => { statusLine.textContent = ''; }, 3000);
}

function savedLanguage() {
  try { return localStorage.getItem('plph-language'); } catch { return null; }
}

async function changeLanguage(code, save = false) {
  const request = ++languageRequest;
  try {
    if (!translations.has(code)) {
      const response = await fetch(new URL('locales/' + code + '.json', base));
      if (!response.ok) throw new Error('Locale unavailable');
      translations.set(code, await response.json());
    }
    if (request !== languageRequest) return;
    messages = translations.get(code);
    document.querySelectorAll('[data-i18n]').forEach(node => { node.textContent = messages[node.dataset.i18n]; });
    document.querySelectorAll('[data-i18n-title]').forEach(node => node.setAttribute('aria-label', messages[node.dataset.i18nTitle]));
    document.querySelectorAll('[data-contact]').forEach(node => node.setAttribute('aria-label', messages.copy + ' · ' + messages[node.dataset.contact]));
    qrFrame.querySelector('svg')?.setAttribute('aria-label', messages.qrAlt);
    document.documentElement.lang = code;
    language.value = code;
    if (save) {
      try { localStorage.setItem('plph-language', code); } catch { /* storage is optional */ }
    }
  } catch {
    if (request !== languageRequest) return;
    language.value = document.documentElement.lang;
    notify(messages.loadError ?? 'La langue sélectionnée est temporairement indisponible.');
  }
}

async function copyText(value, button) {
  try {
    await navigator.clipboard.writeText(value);
    notify(messages.copied ?? 'Copié dans le presse-papiers.');
    if (button) {
      button.classList.add('is-copied');
      clearTimeout(copyTimers.get(button));
      copyTimers.set(button, setTimeout(() => button.classList.remove('is-copied'), 1400));
    }
  } catch {
    manualValue.value = value;
    dialog.showModal();
    manualValue.focus();
    manualValue.select();
  }
}

function showQr() {
  const script = document.createElement('script');
  script.src = new URL('assets/js/qr-encoder.js', base).href;
  script.onload = () => {
    try {
      const matrix = globalThis.encodeProfileUrl(profileUrl);
      const namespace = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(namespace, 'svg');
      const path = document.createElementNS(namespace, 'path');
      const size = matrix.length + 8;
      svg.setAttribute('viewBox', '0 0 ' + size + ' ' + size);
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', messages.qrAlt ?? 'QR code de l’annuaire PLPH');
      path.setAttribute('d', matrix.flatMap((row, y) => row.map((dark, x) => dark ? `M${x + 4} ${y + 4}h1v1h-1z` : '')).join(''));
      path.setAttribute('fill', '#000');
      path.setAttribute('shape-rendering', 'crispEdges');
      svg.append(path);
      qrFrame.append(svg);
      qrFrame.hidden = false;
    } catch {
      // The copy-link control remains available if a URL cannot fit in a QR code.
    }
  };
  document.head.append(script);
}

document.querySelector('#language-control').hidden = false;
language.addEventListener('change', () => changeLanguage(language.value, true));
const preferred = [savedLanguage(), ...(navigator.languages ?? [navigator.language])]
  .filter(Boolean).map(code => code.toLowerCase().split('-')[0]).find(code => supported.includes(code));
changeLanguage(preferred ?? 'fr');

document.querySelectorAll('[data-copy]').forEach(button => {
  button.hidden = false;
  button.addEventListener('click', () => copyText(button.dataset.copy, button));
});
copyLink.hidden = false;
copyLink.addEventListener('click', () => copyText(profileUrl));
if (typeof navigator.share === 'function') {
  shareButton.hidden = false;
  shareButton.addEventListener('click', async () => {
    try {
      await navigator.share({ title: document.title, url: profileUrl });
    } catch (error) {
      if (error.name !== 'AbortError') await copyText(profileUrl);
    }
  });
}

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      observer.disconnect();
      showQr();
    }
  }, { rootMargin: '220px' });
  observer.observe(document.querySelector('#partage'));
} else {
  showQr();
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register(new URL('sw.js', base)).catch(() => {
    // All online features work without service worker support.
  }), { once: true });
}
