(function initApi(global) {
  'use strict';

  function createFolder(payload) {
    console.log('[API] createFolder:', payload);
  }

  function updateFolder(payload) {
    console.log('[API] updateFolder:', payload);
  }

  function deleteFolder(payload) {
    console.log('[API] deleteFolder:', payload);
  }

  function createPrompt(payload) {
    console.log('[API] createPrompt:', payload);
  }

  function updatePrompt(payload) {
    console.log('[API] updatePrompt:', payload);
  }

  function deletePrompt(payload) {
    console.log('[API] deletePrompt:', payload);
  }

  function activateLicenseKey(payload) {
    console.log('[API] activateLicenseKey:', payload);
  }

  global.PromptDrive = global.PromptDrive || {};
  global.PromptDrive.api = {
    createFolder: createFolder,
    updateFolder: updateFolder,
    deleteFolder: deleteFolder,
    createPrompt: createPrompt,
    updatePrompt: updatePrompt,
    deletePrompt: deletePrompt,
    activateLicenseKey: activateLicenseKey
  };
})(window);
