(function initEngine(global) {
  'use strict';

  var constants = global.PromptDrive.constants;
  var stateManager = global.PromptDrive.stateManager;
  var service = global.PromptDrive.service;
  var api = global.PromptDrive.api;
  var renderer = global.PromptDrive.renderer;

  function normalizeSeedData(seedData) {
    var foldersMap = {};
    var promptsMap = {};
    var folderPromptsMap = {};

    var folders = Array.isArray(seedData.folders) ? seedData.folders : [];
    var prompts = Array.isArray(seedData.prompts) ? seedData.prompts : [];

    for (var i = 0; i < folders.length; i += 1) {
      var folder = folders[i];
      foldersMap[folder.id] = folder;
      folderPromptsMap[folder.id] = [];
    }

    for (var j = 0; j < prompts.length; j += 1) {
      var prompt = prompts[j];
      promptsMap[prompt.id] = prompt;
      if (!folderPromptsMap[prompt.folderId]) {
        folderPromptsMap[prompt.folderId] = [];
      }
      folderPromptsMap[prompt.folderId].push(prompt.id);
    }

    return {
      folders: foldersMap,
      prompts: promptsMap,
      folderPrompts: folderPromptsMap
    };
  }

  async function loadSeedData() {
    for (var i = 0; i < constants.SEED_PATHS.length; i += 1) {
      var path = constants.SEED_PATHS[i];
      try {
        var response = await fetch(path);
        if (!response.ok) {
          continue;
        }
        var text = await response.text();
        var cleanText = text.trim().replace(/^[\uFEFF\u200B-\u200D\u2060]/g, '');
        try {
          return JSON.parse(cleanText);
        } catch (parseError) {
          console.error('Erro ao fazer parse do seed em ' + path, {
            preview: cleanText.slice(0, 200),
            firstCharCode: cleanText.charCodeAt(0),
            error: parseError
          });
        }
      } catch (fetchError) {
        console.warn('Falha ao buscar seed em ' + path, fetchError);
      }
    }

    return constants.INLINE_FALLBACK_SEED;
  }

  async function initializeData() {
    stateManager.setState(function setLoading(prev) {
      return {
        ui: Object.assign({}, prev.ui, { loading: true, error: null })
      };
    });

    try {
      var seedData = await loadSeedData();
      var normalized = normalizeSeedData(seedData);

      stateManager.setState(function setSeed(prev) {
        return {
          ui: Object.assign({}, prev.ui, { loading: false, error: null }),
          data: normalized
        };
      });
    } catch (error) {
      stateManager.setState(function setError(prev) {
        return {
          ui: Object.assign({}, prev.ui, {
            loading: false,
            error: { message: 'Não foi possível carregar os dados iniciais.' }
          })
        };
      });
    }
  }

  function openDialog(dialogId) {
    var dialog = document.getElementById(dialogId);
    if (dialog && typeof dialog.showModal === 'function' && !dialog.open) {
      dialog.showModal();
    }
  }

  function closeDialog(dialogId) {
    var dialog = document.getElementById(dialogId);
    if (dialog && dialog.open) {
      dialog.close();
    }
  }

  function populateFolderSelect(selectId, selectedFolderId) {
    var select = document.getElementById(selectId);
    if (!select) {
      return;
    }
    var state = stateManager.getState();
    var folderIds = Object.keys(state.data.folders);
    select.innerHTML = '';

    for (var i = 0; i < folderIds.length; i += 1) {
      var folder = state.data.folders[folderIds[i]];
      var option = document.createElement('option');
      option.value = folder.id;
      option.textContent = folder.name;
      if (selectedFolderId && folder.id === selectedFolderId) {
        option.selected = true;
      }
      select.appendChild(option);
    }
  }

  function handleCreateFolderSubmit(event) {
    event.preventDefault();
    var input = document.getElementById('folderNameInput');
    var errorEl = document.getElementById('folderNameError');
    var name = input.value.trim();

    if (!name) {
      errorEl.textContent = 'Informe o nome da pasta.';
      renderer.showToast(constants.TOAST_MESSAGES.folderError, 'error');
      return;
    }

    try {
      var newFolder = service.FolderService.createFolder(name);
      var state = stateManager.getState();

      stateManager.setState(function addFolder(prev) {
        var nextFolders = Object.assign({}, prev.data.folders);
        nextFolders[newFolder.id] = newFolder;

        var nextFolderPrompts = Object.assign({}, prev.data.folderPrompts);
        nextFolderPrompts[newFolder.id] = [];

        return {
          data: Object.assign({}, prev.data, {
            folders: nextFolders,
            folderPrompts: nextFolderPrompts
          })
        };
      });

      api.createFolder({
        userId: state.user.id,
        folderId: newFolder.id,
        folderName: newFolder.name
      });

      errorEl.textContent = '';
      input.value = '';
      closeDialog('folderDialog');
      renderer.showToast(constants.TOAST_MESSAGES.folderCreated, 'success');
    } catch (error) {
      errorEl.textContent = 'Erro ao criar pasta.';
      renderer.showToast(constants.TOAST_MESSAGES.folderError, 'error');
    }
  }

  function handleOpenEditFolder(folderId) {
    var state = stateManager.getState();
    var folder = state.data.folders[folderId];
    if (!folder) {
      return;
    }
    document.getElementById('editFolderIdInput').value = folder.id;
    document.getElementById('editFolderNameInput').value = folder.name;
    document.getElementById('editFolderNameError').textContent = '';
    openDialog('editFolderDialog');
  }

  function handleEditFolderSubmit(event) {
    event.preventDefault();
    var folderId = document.getElementById('editFolderIdInput').value;
    var input = document.getElementById('editFolderNameInput');
    var errorEl = document.getElementById('editFolderNameError');
    var newName = input.value.trim();

    if (!newName) {
      errorEl.textContent = 'Informe o nome da pasta.';
      renderer.showToast(constants.TOAST_MESSAGES.folderUpdateError, 'error');
      return;
    }

    var state = stateManager.getState();
    var existing = state.data.folders[folderId];
    if (!existing) {
      return;
    }

    stateManager.setState(function updateFolderState(prev) {
      var nextFolders = Object.assign({}, prev.data.folders);
      nextFolders[folderId] = Object.assign({}, existing, {
        name: newName,
        updatedAt: Date.now()
      });
      return {
        data: Object.assign({}, prev.data, { folders: nextFolders })
      };
    });

    api.updateFolder({
      userId: state.user.id,
      folderId: folderId,
      folderName: newName
    });

    errorEl.textContent = '';
    closeDialog('editFolderDialog');
    renderer.showToast(constants.TOAST_MESSAGES.folderUpdated, 'success');
  }

  function handleOpenDeleteFolder(folderId) {
    var state = stateManager.getState();
    var folder = state.data.folders[folderId];
    if (!folder) {
      return;
    }
    document.getElementById('deleteFolderIdInput').value = folder.id;
    document.getElementById('deleteFolderNameDisplay').textContent = folder.name;
    document.getElementById('deleteFolderConfirmInput').value = '';
    document.getElementById('deleteFolderError').textContent = '';
    openDialog('deleteFolderDialog');
  }

  function handleDeleteFolderSubmit(event) {
    event.preventDefault();
    var folderId = document.getElementById('deleteFolderIdInput').value;
    var confirmInput = document.getElementById('deleteFolderConfirmInput');
    var errorEl = document.getElementById('deleteFolderError');
    var state = stateManager.getState();
    var folder = state.data.folders[folderId];

    if (!folder) {
      return;
    }

    if (confirmInput.value !== folder.name) {
      errorEl.textContent = constants.TOAST_MESSAGES.folderNameMismatch;
      renderer.showToast(constants.TOAST_MESSAGES.folderNameMismatch, 'error');
      return;
    }

    stateManager.setState(function removeFolderState(prev) {
      var nextFolders = Object.assign({}, prev.data.folders);
      delete nextFolders[folderId];

      var nextPrompts = Object.assign({}, prev.data.prompts);
      var promptIds = prev.data.folderPrompts[folderId] || [];
      for (var i = 0; i < promptIds.length; i += 1) {
        delete nextPrompts[promptIds[i]];
      }

      var nextFolderPrompts = Object.assign({}, prev.data.folderPrompts);
      delete nextFolderPrompts[folderId];

      return {
        data: Object.assign({}, prev.data, {
          folders: nextFolders,
          prompts: nextPrompts,
          folderPrompts: nextFolderPrompts
        })
      };
    });

    api.deleteFolder({
      userId: state.user.id,
      folderId: folderId
    });

    closeDialog('deleteFolderDialog');
    renderer.showToast(constants.TOAST_MESSAGES.folderDeleted, 'success');
  }

  function handleOpenCreatePrompt() {
    var total = stateManager.getPromptCountTotal();
    if (!stateManager.isPremiumUser() && total >= constants.FREE_MAX_PROMPTS) {
      renderer.showToast(constants.TOAST_MESSAGES.limitReached, 'error');
      service.openSalesLandingPage();
      return;
    }

    populateFolderSelect('promptFolderSelect');
    document.getElementById('promptNameInput').value = '';
    document.getElementById('promptContentInput').value = '';
    document.getElementById('promptFolderError').textContent = '';
    document.getElementById('promptNameError').textContent = '';
    document.getElementById('promptContentError').textContent = '';
    openDialog('promptDialog');
  }

  function handleCreatePromptSubmit(event) {
    event.preventDefault();
    var folderId = document.getElementById('promptFolderSelect').value;
    var nome = document.getElementById('promptNameInput').value.trim();
    var conteudo = document.getElementById('promptContentInput').value.trim();

    document.getElementById('promptFolderError').textContent = folderId ? '' : 'Selecione uma pasta.';
    document.getElementById('promptNameError').textContent = nome ? '' : 'Informe o nome do prompt.';
    document.getElementById('promptContentError').textContent = conteudo ? '' : 'Informe o conteúdo do prompt.';

    if (!folderId || !nome || !conteudo) {
      renderer.showToast(constants.TOAST_MESSAGES.promptError, 'error');
      return;
    }

    var newPrompt = service.PromptService.createPrompt({
      folderId: folderId,
      nome: nome,
      conteudo: conteudo
    });
    var state = stateManager.getState();

    stateManager.setState(function addPromptState(prev) {
      var nextPrompts = Object.assign({}, prev.data.prompts);
      nextPrompts[newPrompt.id] = newPrompt;

      var nextFolderPrompts = Object.assign({}, prev.data.folderPrompts);
      var list = (nextFolderPrompts[folderId] || []).slice();
      list.push(newPrompt.id);
      nextFolderPrompts[folderId] = list;

      var nextExpanded = Object.assign({}, prev.ui.expandedFolders);
      nextExpanded[folderId] = true;

      return {
        ui: Object.assign({}, prev.ui, { expandedFolders: nextExpanded }),
        data: Object.assign({}, prev.data, {
          prompts: nextPrompts,
          folderPrompts: nextFolderPrompts
        })
      };
    });

    api.createPrompt({
      userId: state.user.id,
      prompt: {
        id: newPrompt.id,
        folderId: newPrompt.folderId,
        nome: newPrompt.nome,
        conteudo: newPrompt.conteudo
      }
    });

    closeDialog('promptDialog');
    renderer.showToast(constants.TOAST_MESSAGES.promptCreated, 'success');
  }

  function handleOpenEditPrompt(promptId) {
    var state = stateManager.getState();
    var prompt = state.data.prompts[promptId];
    if (!prompt) {
      return;
    }

    document.getElementById('editPromptIdInput').value = prompt.id;
    populateFolderSelect('editPromptFolderSelect', prompt.folderId);
    document.getElementById('editPromptNameInput').value = prompt.nome;
    document.getElementById('editPromptContentInput').value = prompt.conteudo;
    document.getElementById('editPromptFolderError').textContent = '';
    document.getElementById('editPromptNameError').textContent = '';
    document.getElementById('editPromptContentError').textContent = '';
    openDialog('promptEditDialog');
  }

  function handleEditPromptSubmit(event) {
    event.preventDefault();
    var promptId = document.getElementById('editPromptIdInput').value;
    var folderId = document.getElementById('editPromptFolderSelect').value;
    var nome = document.getElementById('editPromptNameInput').value.trim();
    var conteudo = document.getElementById('editPromptContentInput').value.trim();

    if (!folderId || !nome || !conteudo) {
      document.getElementById('editPromptNameError').textContent = nome ? '' : 'Informe o nome do prompt.';
      document.getElementById('editPromptContentError').textContent = conteudo ? '' : 'Informe o conteúdo do prompt.';
      renderer.showToast(constants.TOAST_MESSAGES.promptError, 'error');
      return;
    }

    var state = stateManager.getState();
    var existing = state.data.prompts[promptId];
    if (!existing) {
      return;
    }

    stateManager.setState(function updatePromptState(prev) {
      var nextPrompts = Object.assign({}, prev.data.prompts);
      nextPrompts[promptId] = Object.assign({}, existing, {
        folderId: folderId,
        nome: nome,
        conteudo: conteudo,
        updatedAt: Date.now()
      });

      var nextFolderPrompts = Object.assign({}, prev.data.folderPrompts);
      if (existing.folderId !== folderId) {
        nextFolderPrompts[existing.folderId] = (nextFolderPrompts[existing.folderId] || []).filter(function keepOther(id) {
          return id !== promptId;
        });
        var targetList = (nextFolderPrompts[folderId] || []).slice();
        targetList.push(promptId);
        nextFolderPrompts[folderId] = targetList;
      }

      return {
        data: Object.assign({}, prev.data, {
          prompts: nextPrompts,
          folderPrompts: nextFolderPrompts
        })
      };
    });

    api.updatePrompt({
      userId: state.user.id,
      promptId: promptId,
      patch: { folderId: folderId, nome: nome, conteudo: conteudo }
    });

    closeDialog('promptEditDialog');
    renderer.showToast(constants.TOAST_MESSAGES.promptUpdated, 'success');
  }

  function handleOpenDeletePrompt(promptId) {
    var state = stateManager.getState();
    var prompt = state.data.prompts[promptId];
    if (!prompt) {
      return;
    }
    document.getElementById('deletePromptIdInput').value = prompt.id;
    document.getElementById('deletePromptNameDisplay').textContent = prompt.nome;
    openDialog('confirmDeletePromptDialog');
  }

  function handleDeletePromptSubmit(event) {
    event.preventDefault();
    var promptId = document.getElementById('deletePromptIdInput').value;
    var state = stateManager.getState();
    var existing = state.data.prompts[promptId];
    if (!existing) {
      return;
    }

    stateManager.setState(function removePromptState(prev) {
      var nextPrompts = Object.assign({}, prev.data.prompts);
      delete nextPrompts[promptId];

      var nextFolderPrompts = Object.assign({}, prev.data.folderPrompts);
      nextFolderPrompts[existing.folderId] = (nextFolderPrompts[existing.folderId] || []).filter(function keepOther(id) {
        return id !== promptId;
      });

      return {
        data: Object.assign({}, prev.data, {
          prompts: nextPrompts,
          folderPrompts: nextFolderPrompts
        })
      };
    });

    api.deletePrompt({
      userId: state.user.id,
      promptId: promptId
    });

    closeDialog('confirmDeletePromptDialog');
    renderer.showToast(constants.TOAST_MESSAGES.promptDeleted, 'success');
  }

  async function handleCopyPrompt(promptId) {
    var state = stateManager.getState();
    var prompt = state.data.prompts[promptId];
    if (!prompt) {
      return;
    }

    try {
      await service.copyToClipboard(prompt.conteudo);
      renderer.showToast(constants.TOAST_MESSAGES.shareSuccess, 'success');
    } catch (error) {
      renderer.showToast(constants.TOAST_MESSAGES.shareError, 'error');
    }
  }

  function handleToggleFolder(folderId) {
    stateManager.setState(function toggleExpanded(prev) {
      var nextExpanded = Object.assign({}, prev.ui.expandedFolders);
      nextExpanded[folderId] = !nextExpanded[folderId];
      return {
        ui: Object.assign({}, prev.ui, { expandedFolders: nextExpanded })
      };
    });
  }

  function handleLicenseSubmit(event) {
    event.preventDefault();
    var input = document.getElementById('licenseKeyInput');
    var errorEl = document.getElementById('licenseKeyError');
    var key = input.value.trim();

    if (!service.LicenseService.validateKey(key)) {
      errorEl.textContent = constants.TOAST_MESSAGES.invalidKey;
      renderer.showToast(constants.TOAST_MESSAGES.invalidKey, 'error');
      return;
    }

    var expiryMs = Date.now() + constants.PREMIUM_LICENSE_DURATION_DAYS * 24 * 60 * 60 * 1000;
    var expiryDateStr = new Date(expiryMs).toLocaleDateString('pt-BR');
    var state = stateManager.getState();

    stateManager.setState(function activatePremium(prev) {
      return {
        user: Object.assign({}, prev.user, {
          plan: 'premium',
          licenseKey: key,
          licenseExpiry: expiryMs,
          updatedAt: Date.now()
        })
      };
    });

    api.activateLicenseKey({
      userId: state.user.id,
      licenseKey: key
    });

    errorEl.textContent = '';
    input.value = '';
    closeDialog('licenseDialog');
    renderer.showToast(constants.TOAST_MESSAGES.premiumActivated + ' ' + expiryDateStr, 'success');
  }

  function handleExportFolder(folderId) {
    if (!stateManager.isPremiumUser()) {
      renderer.showToast(constants.TOAST_MESSAGES.premiumFeature, 'error');
      service.openSalesLandingPage();
      return;
    }

    var state = stateManager.getState();
    var folder = state.data.folders[folderId];
    if (!folder) {
      return;
    }

    var promptIds = state.data.folderPrompts[folderId] || [];
    var prompts = [];
    for (var i = 0; i < promptIds.length; i += 1) {
      var prompt = state.data.prompts[promptIds[i]];
      if (prompt) {
        prompts.push(prompt);
      }
    }

    var payload = {
      folder: folder,
      prompts: prompts
    };

    try {
      service.downloadJsonFile(folder.name.toLowerCase().replace(/\s+/g, '-') + '.json', payload);
      renderer.showToast(constants.TOAST_MESSAGES.exportSuccess, 'success');
    } catch (error) {
      renderer.showToast(constants.TOAST_MESSAGES.exportError, 'error');
    }
  }

  function resolveUniqueFolderName(baseName, foldersMap) {
    var existingNames = Object.keys(foldersMap).map(function getNames(id) {
      return foldersMap[id].name;
    });

    if (existingNames.indexOf(baseName) === -1) {
      return baseName;
    }

    var counter = 1;
    while (existingNames.indexOf(baseName + ' (' + counter + ')') !== -1) {
      counter += 1;
    }
    return baseName + ' (' + counter + ')';
  }

  function handleImportSubmit(event) {
    event.preventDefault();
    if (!stateManager.isPremiumUser()) {
      renderer.showToast(constants.TOAST_MESSAGES.premiumFeature, 'error');
      service.openSalesLandingPage();
      return;
    }

    var jsonInput = document.getElementById('importJsonInput');
    var errorEl = document.getElementById('importJsonError');

    try {
      var parsed = service.parseImportJson(jsonInput.value);
      var state = stateManager.getState();
      var uniqueName = resolveUniqueFolderName(parsed.folder.name.trim(), state.data.folders);
      var newFolder = service.FolderService.createFolder(uniqueName);

      stateManager.setState(function importFolderState(prev) {
        var nextFolders = Object.assign({}, prev.data.folders);
        nextFolders[newFolder.id] = newFolder;

        var nextPrompts = Object.assign({}, prev.data.prompts);
        var nextFolderPrompts = Object.assign({}, prev.data.folderPrompts);
        nextFolderPrompts[newFolder.id] = [];

        for (var i = 0; i < parsed.prompts.length; i += 1) {
          var item = parsed.prompts[i];
          var newPrompt = service.PromptService.createPrompt({
            folderId: newFolder.id,
            nome: item.nome,
            conteudo: item.conteudo
          });
          nextPrompts[newPrompt.id] = newPrompt;
          nextFolderPrompts[newFolder.id].push(newPrompt.id);
        }

        return {
          data: Object.assign({}, prev.data, {
            folders: nextFolders,
            prompts: nextPrompts,
            folderPrompts: nextFolderPrompts
          })
        };
      });

      errorEl.textContent = '';
      jsonInput.value = '';
      document.getElementById('importFileInput').value = '';
      closeDialog('importDialog');
      renderer.showToast(constants.TOAST_MESSAGES.importSuccess, 'success');
    } catch (error) {
      errorEl.textContent = constants.TOAST_MESSAGES.importError;
      renderer.showToast(constants.TOAST_MESSAGES.importError, 'error');
    }
  }

  function handleImportFileChange(event) {
    var file = event.target.files && event.target.files[0];
    if (!file) {
      return;
    }
    var reader = new FileReader();
    reader.onload = function onFileLoad(loadEvent) {
      document.getElementById('importJsonInput').value = String(loadEvent.target.result || '');
    };
    reader.readAsText(file);
  }

  function handleDocumentClick(event) {
    var actionEl = event.target.closest('[data-action]');
    if (!actionEl) {
      return;
    }

    var action = actionEl.getAttribute('data-action');
    var folderId = actionEl.getAttribute('data-folder-id');
    var promptId = actionEl.getAttribute('data-prompt-id');
    var targetDialog = actionEl.getAttribute('data-target');

    if (action === 'open-create-folder') {
      document.getElementById('folderNameInput').value = '';
      document.getElementById('folderNameError').textContent = '';
      openDialog('folderDialog');
    } else if (action === 'open-create-prompt') {
      handleOpenCreatePrompt();
    } else if (action === 'open-license-dialog') {
      document.getElementById('licenseKeyInput').value = '';
      document.getElementById('licenseKeyError').textContent = '';
      openDialog('licenseDialog');
    } else if (action === 'open-import-folder') {
      if (!stateManager.isPremiumUser()) {
        renderer.showToast(constants.TOAST_MESSAGES.premiumFeature, 'error');
        service.openSalesLandingPage();
        return;
      }
      document.getElementById('importJsonInput').value = '';
      document.getElementById('importJsonError').textContent = '';
      openDialog('importDialog');
    } else if (action === 'close-dialog' && targetDialog) {
      closeDialog(targetDialog);
    } else if (action === 'toggle-folder' && folderId) {
      handleToggleFolder(folderId);
    } else if (action === 'open-edit-folder' && folderId) {
      handleOpenEditFolder(folderId);
    } else if (action === 'open-delete-folder' && folderId) {
      handleOpenDeleteFolder(folderId);
    } else if (action === 'export-folder' && folderId) {
      handleExportFolder(folderId);
    } else if (action === 'copy-prompt' && promptId) {
      handleCopyPrompt(promptId);
    } else if (action === 'open-edit-prompt' && promptId) {
      handleOpenEditPrompt(promptId);
    } else if (action === 'open-delete-prompt' && promptId) {
      handleOpenDeletePrompt(promptId);
    } else if (action === 'retry-init') {
      initializeData();
    }
  }

  function bindEvents() {
    document.addEventListener('click', handleDocumentClick);
    document.getElementById('folderForm').addEventListener('submit', handleCreateFolderSubmit);
    document.getElementById('editFolderForm').addEventListener('submit', handleEditFolderSubmit);
    document.getElementById('deleteFolderForm').addEventListener('submit', handleDeleteFolderSubmit);
    document.getElementById('promptForm').addEventListener('submit', handleCreatePromptSubmit);
    document.getElementById('promptEditForm').addEventListener('submit', handleEditPromptSubmit);
    document.getElementById('confirmDeletePromptForm').addEventListener('submit', handleDeletePromptSubmit);
    document.getElementById('licenseForm').addEventListener('submit', handleLicenseSubmit);
    document.getElementById('importForm').addEventListener('submit', handleImportSubmit);
    document.getElementById('importFileInput').addEventListener('change', handleImportFileChange);
  }

  async function initEngineModule() {
    bindEvents();
    await initializeData();
  }

  global.PromptDrive = global.PromptDrive || {};
  global.PromptDrive.engine = {
    init: initEngineModule
  };
})(window);
