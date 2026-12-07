// Service worker: right-click "Übersetzen" on selected text and the "dw <word>" address-bar keyword.
// Both hand the word to the popup through storage.session, then open the popup
// (or a small popup window where chrome.action.openPopup is not allowed).

const MENU_ID = 'dw-translate';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: MENU_ID, title: 'Übersetzen: „%s“', contexts: ['selection'] });
});

async function openWith(word) {
  const q = String(word || '').trim().slice(0, 80);
  if (!q) return;
  await chrome.storage.session.set({ pending: q });
  try {
    await chrome.action.openPopup();
  } catch {
    await chrome.storage.session.remove('pending');
    await chrome.windows.create({
      url: chrome.runtime.getURL(`popup.html?q=${encodeURIComponent(q)}`),
      type: 'popup',
      width: 420,
      height: 640,
    });
  }
}

chrome.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId === MENU_ID) openWith(info.selectionText);
});

chrome.omnibox.setDefaultSuggestion({ description: 'Deutschweg: translate „%s“' });
chrome.omnibox.onInputEntered.addListener((text) => openWith(text));
