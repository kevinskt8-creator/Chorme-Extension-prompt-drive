(function initStates(global) {
  'use strict';

  var now = Date.now();
  var state = {
    user: {
      id: 'user-local-1',
      plan: 'free',
      licenseKey: null,
      licenseExpiry: null,
      createdAt: now,
      updatedAt: now
    },
    ui: {
      loading: false,
      error: null,
      dialogs: {
        folderDialogOpen: false,
        editFolderDialogOpen: false,
        deleteFolderDialogOpen: false,
        promptDialogOpen: false,
        promptEditDialogOpen: false,
        confirmDeletePromptDialogOpen: false,
        licenseDialogOpen: false,
        importDialogOpen: false
      },
      expandedFolders: {}
    },
    data: {
      folders: {},
      prompts: {},
      folderPrompts: {}
    }
  };

  var listeners = [];

  function getState() {
    return state;
  }

  function notifyListeners() {
    var snapshot = getState();
    for (var i = 0; i < listeners.length; i += 1) {
      listeners[i](snapshot);
    }
  }

  function setState(updater) {
    var nextPartial = typeof updater === 'function' ? updater(state) : updater;
    if (!nextPartial || typeof nextPartial !== 'object') {
      return state;
    }

    state = Object.assign({}, state, nextPartial);
    notifyListeners();
    return state;
  }

  function subscribe(listener) {
    if (typeof listener !== 'function') {
      return function noop() {};
    }
    listeners.push(listener);
    return function unsubscribe() {
      listeners = listeners.filter(function keepOther(item) {
        return item !== listener;
      });
    };
  }

  function getPromptCountTotal() {
    return Object.keys(state.data.prompts).length;
  }

  function isPremiumUser() {
    return state.user.plan === 'premium';
  }

  global.PromptDrive = global.PromptDrive || {};
  global.PromptDrive.stateManager = {
    getState: getState,
    setState: setState,
    subscribe: subscribe,
    getPromptCountTotal: getPromptCountTotal,
    isPremiumUser: isPremiumUser
  };
})(window);
