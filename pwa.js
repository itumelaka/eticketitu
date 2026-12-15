const installButton = document.querySelector('#install');
let installPrompt;
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installPrompt = event;
  installButton.hidden = false;
});
installButton.addEventListener('click', async () => {
  if (!installPrompt) return;
  installButton.hidden = true;
  await installPrompt.prompt();
  installPrompt = undefined;
});
window.addEventListener('appinstalled', () => {
  installButton.hidden = true;
});
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch((error) => {
    console.warn('Pendaftaran service worker gagal', error);
  });
}
