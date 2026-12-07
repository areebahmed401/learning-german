// Popup: mounts the site's translator panel unchanged and fills in a word handed over
// by the right-click menu or the "dw" keyword (storage.session) or the ?q= of a popup window.
import './js/speech.js'; // sets window.lgSpeak for the 🔊 buttons
import { initTranslator } from './js/translator/panel.js';

const root = document.getElementById('translator');
initTranslator(root);
const input = root.querySelector('.tr-input');

function lookUp(word) {
  if (word) window.dispatchEvent(new CustomEvent('lg:lookup', { detail: { word } }));
}

async function start() {
  const fromUrl = new URLSearchParams(location.search).get('q');
  if (fromUrl) { document.body.classList.add('is-window'); return lookUp(fromUrl); }
  try {
    const { pending, last } = await chrome.storage.session.get(['pending', 'last']);
    if (pending) {
      await chrome.storage.session.remove('pending');
      return lookUp(pending);
    }
    if (last) { input.value = last; input.select(); }
  } catch { /* storage unavailable: start empty */ }
}

// remember the last search for this browser session, so reopening the popup keeps it
input.addEventListener('input', () => {
  try { chrome.storage.session.set({ last: input.value }); } catch { /* ignore */ }
});
window.addEventListener('lg:lookup', (ev) => {
  try { chrome.storage.session.set({ last: ev.detail.word }); } catch { /* ignore */ }
});

input.focus();
start();
