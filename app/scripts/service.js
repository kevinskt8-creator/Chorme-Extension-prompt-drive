(function initService(global) {
  'use strict';

  var constants = global.PromptDrive.constants;

  function generateUUID() {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      return global.crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function replaceChar(char) {
      var random = Math.floor(Math.random() * 16);
      var value = char === 'x' ? random : (random & 0x3) | 0x8;
      return value.toString(16);
    });
  }

  function createFolderRecord(name) {
    var timestamp = Date.now();
    return {
      id: generateUUID(),
      name: name.trim(),
      createdAt: timestamp,
      updatedAt: timestamp
    };
  }

  function createPromptRecord(payload) {
    var timestamp = Date.now();
    return {
      id: generateUUID(),
      folderId: payload.folderId,
      nome: payload.nome.trim(),
      conteudo: payload.conteudo.trim(),
      createdAt: timestamp,
      updatedAt: timestamp
    };
  }

  function validateLicenseKey(key) {
    if (typeof key !== 'string') {
      return false;
    }
    return key.trim() === constants.GOD_KEY_TO_PREMIUM_ACTIVATE;
  }

  async function copyToClipboard(text) {
    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
      throw new Error('Clipboard API indisponível');
    }
    await navigator.clipboard.writeText(text);
  }

  function parseImportJson(rawText) {
    var cleanText = String(rawText || '').trim().replace(/^[\uFEFF\u200B-\u200D\u2060]/g, '');
    var parsed = JSON.parse(cleanText);

    if (!parsed || typeof parsed !== 'object') {
      throw new Error('JSON inválido');
    }
    if (!parsed.folder || typeof parsed.folder.name !== 'string' || !parsed.folder.name.trim()) {
      throw new Error('Campo folder.name obrigatório');
    }
    if (!Array.isArray(parsed.prompts)) {
      throw new Error('Campo prompts deve ser um array');
    }

    for (var i = 0; i < parsed.prompts.length; i += 1) {
      var item = parsed.prompts[i];
      if (!item || typeof item.nome !== 'string' || !item.nome.trim() || typeof item.conteudo !== 'string' || !item.conteudo.trim()) {
        throw new Error('Todos os prompts devem possuir nome e conteudo válidos');
      }
    }

    return parsed;
  }

  function downloadJsonFile(filename, data) {
    var jsonString = JSON.stringify(data, null, 2);
    var blob = new Blob([jsonString], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function openSalesLandingPage() {
    if (global.chrome && global.chrome.tabs && typeof global.chrome.tabs.create === 'function') {
      global.chrome.tabs.create({ url: constants.SALES_LANDING_PAGE_URL });
      return;
    }
    global.open(constants.SALES_LANDING_PAGE_URL, '_blank', 'noopener,noreferrer');
  }

  global.PromptDrive = global.PromptDrive || {};
  global.PromptDrive.service = {
    generateUUID: generateUUID,
    FolderService: {
      createFolder: createFolderRecord
    },
    PromptService: {
      createPrompt: createPromptRecord
    },
    LicenseService: {
      validateKey: validateLicenseKey
    },
    copyToClipboard: copyToClipboard,
    parseImportJson: parseImportJson,
    downloadJsonFile: downloadJsonFile,
    openSalesLandingPage: openSalesLandingPage
  };
})(window);
