function jsonResponse(ok, message) {
  return JSON.stringify({ ok: ok, message: message });
}

function exportAudioFromSequence(outputPath, presetPath) {
  if (!app.project || !app.project.activeSequence) {
    return jsonResponse(false, 'No active sequence.');
  }

  var seq = app.project.activeSequence;
  var presetFile = new File(presetPath);
  if (!presetFile.exists) {
    return jsonResponse(false, 'Audio export preset missing.');
  }

  try {
    seq.exportAsMediaDirect(outputPath, presetPath, 1);
    return jsonResponse(true, 'Audio export completed.');
  } catch (exportError) {
    try {
      app.encoder.launchEncoder();
      app.encoder.encodeSequence(seq, outputPath, presetPath, 1, 0);
      app.encoder.startBatch();
      return jsonResponse(true, 'Audio export queued in Adobe Media Encoder.');
    } catch (encoderError) {
      return jsonResponse(false, 'Unable to export audio: ' + encoderError.toString());
    }
  }
}

function importSRTToActiveSequence(srtPath) {
  if (!app.project || !app.project.activeSequence) {
    return jsonResponse(false, 'No active sequence.');
  }

  var seq = app.project.activeSequence;
  var srtFile = new File(srtPath);
  if (!srtFile.exists) {
    return jsonResponse(false, 'SRT file does not exist.');
  }

  try {
    seq.importMGT(srtPath, false, false);
    return jsonResponse(true, 'Captions imported.');
  } catch (importError) {
    try {
      app.project.importFiles([srtPath], true, app.project.getInsertionBin(), false);
      seq.importMGT(srtPath, false, false);
      return jsonResponse(true, 'Captions imported after fallback.');
    } catch (fallbackError) {
      return jsonResponse(false, 'Unable to import captions: ' + fallbackError.toString());
    }
  }
}
