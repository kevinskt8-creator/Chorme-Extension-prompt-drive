(function initRender(global) {
  'use strict';

  var constants = global.PromptDrive.constants;
  var stateManager = global.PromptDrive.stateManager;

  function showToast(message, type) {
    var container = document.querySelector(constants.DOM_IDS.toastContainer);
    if (!container) {
      return;
    }

    var toast = document.createElement('div');
    toast.className = 'toast' + (type ? ' toast--' + type : '');
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(function removeToast() {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 3000);
  }

  function truncatePreview(text) {
    var normalized = String(text || '').replace(/\s+/g, ' ').trim();
    if (normalized.length <= 100) {
      return normalized;
    }
    return normalized.slice(0, 100) + '...';
  }

  function createPromptElement(prompt) {
    var card = document.createElement('article');
    card.className = 'prompt-card';
    card.setAttribute('data-prompt-id', prompt.id);

    var contentDiv = document.createElement('div');
    contentDiv.className = 'prompt-card__content';

    var title = document.createElement('h3');
    title.className = 'prompt-card__name';
    title.textContent = prompt.nome;

    var preview = document.createElement('p');
    preview.className = 'prompt-card__preview';
    preview.textContent = truncatePreview(prompt.conteudo);

    contentDiv.appendChild(title);
    contentDiv.appendChild(preview);

    var actionsDiv = document.createElement('div');
    actionsDiv.className = 'prompt-card__actions';

    var copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn btn--icon';
    copyBtn.textContent = '📋';
    copyBtn.title = 'Copiar prompt';
    copyBtn.setAttribute('aria-label', 'Copiar prompt ' + prompt.nome);
    copyBtn.setAttribute('data-action', 'copy-prompt');
    copyBtn.setAttribute('data-prompt-id', prompt.id);

    var editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn--icon';
    editBtn.textContent = '✏️';
    editBtn.title = 'Editar prompt';
    editBtn.setAttribute('aria-label', 'Editar prompt ' + prompt.nome);
    editBtn.setAttribute('data-action', 'open-edit-prompt');
    editBtn.setAttribute('data-prompt-id', prompt.id);

    var deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn--icon';
    deleteBtn.textContent = '🗑️';
    deleteBtn.title = 'Excluir prompt';
    deleteBtn.setAttribute('aria-label', 'Excluir prompt ' + prompt.nome);
    deleteBtn.setAttribute('data-action', 'open-delete-prompt');
    deleteBtn.setAttribute('data-prompt-id', prompt.id);

    actionsDiv.appendChild(copyBtn);
    actionsDiv.appendChild(editBtn);
    actionsDiv.appendChild(deleteBtn);

    card.appendChild(contentDiv);
    card.appendChild(actionsDiv);

    return card;
  }

  function createFolderElement(folder, promptsList, isExpanded, isPremium) {
    var card = document.createElement('article');
    card.className = 'folder-card';
    card.setAttribute('data-folder-id', folder.id);

    var header = document.createElement('div');
    header.className = 'folder-card__header';
    header.setAttribute('data-action', 'toggle-folder');
    header.setAttribute('data-folder-id', folder.id);
    header.setAttribute('role', 'button');
    header.setAttribute('tabindex', '0');
    header.setAttribute('aria-expanded', String(isExpanded));

    var info = document.createElement('div');
    info.className = 'folder-card__info';

    var icon = document.createElement('span');
    icon.className = 'folder-card__icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = isExpanded ? '📂' : '📁';

    var name = document.createElement('span');
    name.className = 'folder-card__name';
    name.textContent = folder.name;

    var count = document.createElement('span');
    count.className = 'folder-card__count';
    count.textContent = String(promptsList.length);

    info.appendChild(icon);
    info.appendChild(name);
    info.appendChild(count);

    var actions = document.createElement('div');
    actions.className = 'folder-card__actions';

    if (isPremium) {
      var exportBtn = document.createElement('button');
      exportBtn.type = 'button';
      exportBtn.className = 'btn btn--icon';
      exportBtn.textContent = '📤';
      exportBtn.title = 'Exportar pasta (JSON)';
      exportBtn.setAttribute('aria-label', 'Exportar pasta ' + folder.name);
      exportBtn.setAttribute('data-action', 'export-folder');
      exportBtn.setAttribute('data-folder-id', folder.id);
      actions.appendChild(exportBtn);
    }

    var editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn--icon';
    editBtn.textContent = '✏️';
    editBtn.title = 'Editar pasta';
    editBtn.setAttribute('aria-label', 'Editar pasta ' + folder.name);
    editBtn.setAttribute('data-action', 'open-edit-folder');
    editBtn.setAttribute('data-folder-id', folder.id);

    var deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn--icon';
    deleteBtn.textContent = '🗑️';
    deleteBtn.title = 'Excluir pasta';
    deleteBtn.setAttribute('aria-label', 'Excluir pasta ' + folder.name);
    deleteBtn.setAttribute('data-action', 'open-delete-folder');
    deleteBtn.setAttribute('data-folder-id', folder.id);

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    header.appendChild(info);
    header.appendChild(actions);
    card.appendChild(header);

    if (isExpanded) {
      var body = document.createElement('div');
      body.className = 'folder-card__body';

      if (promptsList.length === 0) {
        var emptyPrompts = document.createElement('div');
        emptyPrompts.className = 'state-box state-box--inline';
        emptyPrompts.textContent = 'Nenhum prompt nesta pasta.';
        body.appendChild(emptyPrompts);
      } else {
        for (var i = 0; i < promptsList.length; i += 1) {
          body.appendChild(createPromptElement(promptsList[i]));
        }
      }

      card.appendChild(body);
    }

    return card;
  }

  function renderHeaderAndFooter(state) {
    var totalPrompts = Object.keys(state.data.prompts).length;
    var isPremium = state.user.plan === 'premium';

    var counterEl = document.querySelector(constants.DOM_IDS.promptCounter);
    if (counterEl) {
      counterEl.textContent = isPremium
        ? totalPrompts + ' / ∞'
        : totalPrompts + ' / ' + constants.FREE_MAX_PROMPTS;
    }

    var badgeEl = document.querySelector(constants.DOM_IDS.userPlanBadge);
    if (badgeEl) {
      badgeEl.textContent = isPremium ? 'Premium' : 'Free';
      badgeEl.className = 'plan-badge ' + (isPremium ? 'plan-badge--premium' : 'plan-badge--free');
    }

    var importBtn = document.querySelector(constants.DOM_IDS.btnImportFolder);
    if (importBtn) {
      if (isPremium) {
        importBtn.classList.remove('is-hidden');
      } else {
        importBtn.classList.add('is-hidden');
      }
    }
  }

  function renderFolders(state) {
    var container = document.querySelector(constants.DOM_IDS.foldersContainer);
    if (!container) {
      return;
    }

    container.innerHTML = '';

    if (state.ui.loading) {
      var loadingBox = document.createElement('div');
      loadingBox.className = 'state-box';
      loadingBox.innerHTML = '<div class="spinner" aria-hidden="true"></div><span>Carregando...</span>';
      container.appendChild(loadingBox);
      return;
    }

    if (state.ui.error) {
      var errorBox = document.createElement('div');
      errorBox.className = 'state-box';
      var msg = document.createElement('p');
      msg.textContent = state.ui.error.message || 'Erro ao carregar dados.';
      var retryBtn = document.createElement('button');
      retryBtn.type = 'button';
      retryBtn.className = 'btn btn--primary btn--sm';
      retryBtn.textContent = 'Tentar novamente';
      retryBtn.setAttribute('data-action', 'retry-init');
      errorBox.appendChild(msg);
      errorBox.appendChild(retryBtn);
      container.appendChild(errorBox);
      return;
    }

    var folderIds = Object.keys(state.data.folders);
    if (folderIds.length === 0) {
      var emptyBox = document.createElement('div');
      emptyBox.className = 'state-box';
      emptyBox.textContent = 'Nenhuma pasta encontrada. Crie uma nova pasta para começar.';
      container.appendChild(emptyBox);
      return;
    }

    var isPremium = state.user.plan === 'premium';

    for (var i = 0; i < folderIds.length; i += 1) {
      var folderId = folderIds[i];
      var folder = state.data.folders[folderId];
      var promptIds = state.data.folderPrompts[folderId] || [];
      var promptsList = [];

      for (var j = 0; j < promptIds.length; j += 1) {
        var prompt = state.data.prompts[promptIds[j]];
        if (prompt) {
          promptsList.push(prompt);
        }
      }

      promptsList.sort(function sortByName(a, b) {
        return a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' });
      });

      var isExpanded = Boolean(state.ui.expandedFolders[folderId]);
      container.appendChild(createFolderElement(folder, promptsList, isExpanded, isPremium));
    }
  }

  function render(state) {
    renderHeaderAndFooter(state);
    renderFolders(state);
  }

  function initRenderer() {
    stateManager.subscribe(render);
    render(stateManager.getState());
  }

  global.PromptDrive = global.PromptDrive || {};
  global.PromptDrive.renderer = {
    init: initRenderer,
    render: render,
    showToast: showToast
  };
})(window);
