(function initConstants(global) {
  'use strict';

  var GOD_KEY_TO_PREMIUM_ACTIVATE = 'Kjajhist#@123';
  var FREE_MAX_PROMPTS = 5;
  var PREMIUM_LICENSE_DURATION_DAYS = 30;
  var SALES_LANDING_PAGE_URL = 'https://www.sample.com';

  var DOM_IDS = {
    btnCreateFolder: '#btnCreateFolder',
    btnCreatePrompt: '#btnCreatePrompt',
    btnLicenseKey: '#btnLicenseKey',
    btnImportFolder: '#btnImportFolder',
    promptCounter: '#promptCounter',
    userPlanBadge: '#userPlanBadge',
    folderDialog: '#folderDialog',
    promptDialog: '#promptDialog',
    promptEditDialog: '#promptEditDialog',
    confirmDeletePromptDialog: '#confirmDeletePromptDialog',
    deleteFolderDialog: '#deleteFolderDialog',
    editFolderDialog: '#editFolderDialog',
    licenseDialog: '#licenseDialog',
    importDialog: '#importDialog',
    foldersContainer: '#foldersContainer',
    mainContent: '#mainContent',
    toastContainer: '#toastContainer'
  };

  var TOAST_MESSAGES = {
    folderCreated: 'Pasta criada com sucesso',
    folderUpdated: 'Pasta atualizada com sucesso',
    folderError: 'Erro ao criar pasta',
    folderUpdateError: 'Erro ao atualizar pasta',
    promptCreated: 'Prompt criado com sucesso',
    promptUpdated: 'Prompt atualizado com sucesso',
    promptDeleted: 'Prompt removido com sucesso',
    promptError: 'Erro ao processar prompt',
    folderDeleted: 'Pasta removida com sucesso',
    folderDeleteError: 'Erro ao remover pasta',
    folderNameMismatch: 'O nome digitado não confere com o nome da pasta',
    limitReached: 'Limite do plano Free atingido (5 prompts)',
    premiumActivated: 'Premium ativado até',
    invalidKey: 'Chave inválida',
    premiumFeature: 'Recurso Premium - Ative o Premium para usar esta funcionalidade',
    shareSuccess: 'Prompt copiado para a área de transferência!',
    shareError: 'Falha ao compartilhar prompt',
    exportSuccess: 'Pasta exportada com sucesso!',
    exportError: 'Erro ao exportar pasta',
    importSuccess: 'Importação concluída com sucesso',
    importError: 'Erro ao importar pasta - verifique o formato do JSON'
  };

  var SEED_PATHS = ['./data/seed.json', '/data/seed.json', 'data/seed.json'];

  var INLINE_FALLBACK_SEED = {
    folders: [
      { id: 'folder-1', name: 'Marketing', createdAt: 1704067200000, updatedAt: 1704067200000 },
      { id: 'folder-2', name: 'Desenvolvimento', createdAt: 1704153600000, updatedAt: 1704153600000 },
      { id: 'folder-3', name: 'Suporte', createdAt: 1704240000000, updatedAt: 1704240000000 }
    ],
    prompts: [
      {
        id: 'prompt-1',
        folderId: 'folder-1',
        nome: 'Post para Redes Sociais',
        conteudo: 'Crie um post engajador para [plataforma] sobre [tema]. Inclua uma chamada para ação clara e use uma linguagem [tom].',
        createdAt: 1704067200000,
        updatedAt: 1704067200000
      },
      {
        id: 'prompt-2',
        folderId: 'folder-1',
        nome: 'Email Marketing',
        conteudo: 'Escreva um email de marketing para promover [produto/serviço]. O email deve ser persuasivo, mas não agressivo, e destacar os principais benefícios.',
        createdAt: 1704070800000,
        updatedAt: 1704070800000
      },
      {
        id: 'prompt-3',
        folderId: 'folder-2',
        nome: 'Revisão de Código',
        conteudo: 'Revise o seguinte código [código] e forneça feedback sobre: performance, segurança, legibilidade e boas práticas.',
        createdAt: 1704153600000,
        updatedAt: 1704153600000
      },
      {
        id: 'prompt-4',
        folderId: 'folder-2',
        nome: 'Documentação de API',
        conteudo: 'Crie documentação completa para a API [nome]. Inclua exemplos de requisições, respostas e casos de uso.',
        createdAt: 1704157200000,
        updatedAt: 1704157200000
      },
      {
        id: 'prompt-5',
        folderId: 'folder-3',
        nome: 'Resposta de Suporte',
        conteudo: 'Crie uma resposta profissional e empática para o seguinte problema do cliente: [descrição do problema]. A resposta deve ser clara e oferecer uma solução.',
        createdAt: 1704240000000,
        updatedAt: 1704240000000
      }
    ]
  };

  global.PromptDrive = global.PromptDrive || {};
  global.PromptDrive.constants = {
    GOD_KEY_TO_PREMIUM_ACTIVATE: GOD_KEY_TO_PREMIUM_ACTIVATE,
    FREE_MAX_PROMPTS: FREE_MAX_PROMPTS,
    PREMIUM_LICENSE_DURATION_DAYS: PREMIUM_LICENSE_DURATION_DAYS,
    SALES_LANDING_PAGE_URL: SALES_LANDING_PAGE_URL,
    DOM_IDS: DOM_IDS,
    TOAST_MESSAGES: TOAST_MESSAGES,
    SEED_PATHS: SEED_PATHS,
    INLINE_FALLBACK_SEED: INLINE_FALLBACK_SEED
  };
})(window);
