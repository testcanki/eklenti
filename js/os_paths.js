/* global CSInterface */
(function () {
  const os = require('os');
  const path = require('path');

  const PRODUCT_NAME = 'OfflineSubtitleGenerator';

  function getAppDataRoot() {
    if (process.platform === 'win32') {
      return process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
    }
    return path.join(os.homedir(), 'Library', 'Application Support');
  }

  function getProductDir() {
    return path.join(getAppDataRoot(), PRODUCT_NAME);
  }

  function getWorkDir() {
    return path.join(getProductDir(), 'work');
  }

  function getOutputDir() {
    return path.join(getProductDir(), 'output');
  }

  function getLogsDir() {
    return path.join(getProductDir(), 'logs');
  }

  function getExtensionRoot() {
    const cs = new CSInterface();
    const extPath = cs.getSystemPath(CSInterface.SystemPath.EXTENSION);
    return extPath;
  }

  window.OfflinePaths = {
    PRODUCT_NAME,
    getExtensionRoot,
    getProductDir,
    getWorkDir,
    getOutputDir,
    getLogsDir
  };
})();
