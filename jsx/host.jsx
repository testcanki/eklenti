/* eslint-disable */
var OfflineSubtitles = OfflineSubtitles || {};

(function () {
  function jsonResponse(success, message, extra) {
    var payload = {
      success: success,
      message: message || ''
    };
    if (extra) {
      for (var key in extra) {
        payload[key] = extra[key];
      }
    }
    return JSON.stringify(payload);
  }

  function getExtensionPath() {
    var extensionPath = '';
    try {
      extensionPath = Folder.startup.fsName;
    } catch (e) {
      extensionPath = '';
    }
    return extensionPath;
  }

  OfflineSubtitles.exportActiveSequenceAudio = function (wavPath) {
    if (!app.project) {
      return jsonResponse(false, 'No project open.');
    }
    if (!app.project.activeSequence) {
      return jsonResponse(false, 'No active sequence.');
    }

    var sequence = app.project.activeSequence;
    var presetPath = File(getExtensionPath() + '/presets/audio-only.epr').fsName;

    if (sequence.exportAsMediaDirect) {
      var exportResult = sequence.exportAsMediaDirect(wavPath, presetPath, 1);
      if (exportResult) {
        return jsonResponse(true, 'Exported.');
      }
      return jsonResponse(false, 'Export failed.');
    }

    return jsonResponse(false, 'Export API unavailable.');
  };

  OfflineSubtitles.selectAudioFallback = function () {
    var file = File.openDialog('Select media file for audio extraction');
    if (!file) {
      return jsonResponse(false, 'No file selected.');
    }
    return jsonResponse(true, 'Selected.', { path: file.fsName });
  };

  OfflineSubtitles.importCaptions = function (srtPath) {
    if (!app.project || !app.project.activeSequence) {
      return jsonResponse(false, 'No active sequence.');
    }

    var sequence = app.project.activeSequence;
    var result = false;

    if (sequence.importMGT) {
      result = sequence.importMGT(srtPath, 0, 0, 0);
      if (result) {
        return jsonResponse(true, 'Captions imported.');
      }
    }

    var imported = app.project.importFiles([srtPath], 1, app.project.rootItem, 0);
    if (!imported) {
      return jsonResponse(false, 'Failed to import SRT.');
    }

    return jsonResponse(true, 'SRT imported to project. Please drag to sequence if it does not appear automatically.');
  };
})();
