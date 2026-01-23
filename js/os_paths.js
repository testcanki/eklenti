/* global window */
(() => {
  const os = require('os');
  const path = require('path');

  function getAppSupportRoot(productName) {
    const platform = os.platform();
    if (platform === 'win32') {
      const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
      return path.join(appData, productName);
    }
    const home = os.homedir();
    return path.join(home, 'Library', 'Application Support', productName);
  }

  function getExtensionRoot() {
    if (window.cep && window.cep.fs) {
      return window.cep.fs.getSystemPath('extension');
    }
    return path.resolve(__dirname, '..');
  }

  window.OfflinePaths = {
    getAppSupportRoot,
    getExtensionRoot,
  };
})();
