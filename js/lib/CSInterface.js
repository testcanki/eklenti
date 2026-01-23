/* eslint-disable */
(function () {
  'use strict';

  function CSInterface() {}

  CSInterface.prototype.evalScript = function (script, callback) {
    if (typeof window.__adobe_cep__ === 'undefined') {
      if (callback) {
        callback('EvalScript unavailable.');
      }
      return;
    }
    window.__adobe_cep__.evalScript(script, callback || function () {});
  };

  CSInterface.prototype.getSystemPath = function (pathType) {
    if (typeof window.__adobe_cep__ === 'undefined') {
      return '';
    }
    return window.__adobe_cep__.getSystemPath(pathType);
  };

  CSInterface.SystemPath = {
    USER_DATA: 0,
    COMMON_FILES: 1,
    MY_DOCUMENTS: 2,
    APPLICATION: 3,
    EXTENSION: 4,
    HOST_APPLICATION: 5,
    TEMP: 6
  };

  window.CSInterface = CSInterface;
})();
