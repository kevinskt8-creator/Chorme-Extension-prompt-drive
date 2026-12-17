/**
 * Service Worker da extensão Prompt DRIVE (Manifest V3).
 * Configura a abertura do Side Panel ao clicar no ícone da extensão.
 */
function handleActionClick(tab) {
  if (chrome.sidePanel && chrome.sidePanel.open) {
    chrome.sidePanel.open({ windowId: tab.windowId });
  }
}

if (chrome.sidePanel && chrome.sidePanel.setPanelBehavior) {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(function handleBehaviorError(error) {
    console.error('Erro ao configurar comportamento do Side Panel:', error);
  });
}

if (chrome.action && chrome.action.onClicked) {
  chrome.action.onClicked.addListener(handleActionClick);
}
