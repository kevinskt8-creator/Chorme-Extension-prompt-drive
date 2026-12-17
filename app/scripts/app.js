(function initApp(global) {
  'use strict';

  function initializeApplication() {
    global.PromptDrive.renderer.init();
    global.PromptDrive.engine.init();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeApplication);
  } else {
    initializeApplication();
  }
})(window);
