/* global CSInterface, OfflinePaths */
(function () {
  const fs = require('fs');
  const path = require('path');
  const { spawn } = require('child_process');
  const os = require('os');

  const cs = new CSInterface();
  const logEl = document.getElementById('log');
  const generateBtn = document.getElementById('generate');
  const openOutputBtn = document.getElementById('openOutput');
  const languageSelect = document.getElementById('language');
  const qualitySelect = document.getElementById('quality');

  const extensionRoot = OfflinePaths.getExtensionRoot();
  const productDir = OfflinePaths.getProductDir();
  const workDir = OfflinePaths.getWorkDir();
  const outputDir = OfflinePaths.getOutputDir();
  const logsDir = OfflinePaths.getLogsDir();

  const binaryDir = process.platform === 'win32' ? path.join(extensionRoot, 'bin', 'win') : path.join(extensionRoot, 'bin', 'mac');
  const ffmpegPath = process.platform === 'win32' ? path.join(binaryDir, 'ffmpeg.exe') : path.join(binaryDir, 'ffmpeg');
  const enginePath = process.platform === 'win32' ? path.join(binaryDir, 'engine.exe') : path.join(binaryDir, 'engine');

  const modelBase = path.join(extensionRoot, 'models', 'ggml-base.bin');
  const modelTiny = path.join(extensionRoot, 'models', 'ggml-tiny.bin');

  let logFilePath = '';

  function ensureDir(dirPath) {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  }

  function initLogFile() {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    logFilePath = path.join(logsDir, `log-${stamp}.txt`);
    fs.writeFileSync(logFilePath, '', 'utf8');
  }

  function appendLog(message) {
    const line = `[${new Date().toLocaleTimeString()}] ${message}`;
    logEl.textContent += `${line}\n`;
    logEl.scrollTop = logEl.scrollHeight;
    if (logFilePath) {
      fs.appendFileSync(logFilePath, `${line}${os.EOL}`, 'utf8');
    }
  }

  function setBusy(isBusy) {
    generateBtn.disabled = isBusy;
  }

  function verifyResources() {
    const errors = [];
    if (!fs.existsSync(enginePath)) {
      errors.push('Missing engine binary.');
    }
    if (!fs.existsSync(ffmpegPath)) {
      errors.push('Missing FFmpeg binary.');
    }
    if (!fs.existsSync(modelBase)) {
      errors.push('Missing model ggml-base.bin.');
    }
    if (qualitySelect.value === 'fast' && !fs.existsSync(modelTiny)) {
      errors.push('Missing model ggml-tiny.bin for Fast quality.');
    }
    if (process.platform === 'darwin') {
      try {
        fs.chmodSync(enginePath, 0o755);
        fs.chmodSync(ffmpegPath, 0o755);
      } catch (err) {
        errors.push('Unable to set executable permission on macOS.');
      }
    }
    return errors;
  }

  function runCommand(command, args, onData) {
    return new Promise((resolve, reject) => {
      const proc = spawn(command, args, { windowsHide: true });
      proc.stdout.on('data', (data) => onData(data.toString()));
      proc.stderr.on('data', (data) => onData(data.toString()));
      proc.on('error', (err) => reject(err));
      proc.on('close', (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`Process exited with code ${code}`));
        }
      });
    });
  }

  function evalScriptPromise(script) {
    return new Promise((resolve) => {
      cs.evalScript(script, (result) => resolve(result));
    });
  }

  async function exportSequenceAudio(wavPath) {
    const script = `OfflineSubtitles.exportActiveSequenceAudio(${JSON.stringify(wavPath)})`;
    const result = await evalScriptPromise(script);
    return JSON.parse(result);
  }

  async function selectFallbackMedia() {
    const result = await evalScriptPromise('OfflineSubtitles.selectAudioFallback()');
    return JSON.parse(result);
  }

  async function importCaptions(srtPath) {
    const script = `OfflineSubtitles.importCaptions(${JSON.stringify(srtPath)})`;
    const result = await evalScriptPromise(script);
    return JSON.parse(result);
  }

  async function runFfmpegExtract(inputPath, outputWav) {
    const args = ['-y', '-i', inputPath, '-vn', '-ac', '1', '-ar', '16000', outputWav];
    await runCommand(ffmpegPath, args, (data) => appendLog(data.trim()));
  }

  async function runEngine(wavPath, srtPath, jsonPath) {
    const lang = languageSelect.value;
    const quality = qualitySelect.value;
    const modelPath = quality === 'fast' ? modelTiny : modelBase;

    const args = ['--input', wavPath, '--model', modelPath, '--lang', lang, '--out_srt', srtPath, '--out_json', jsonPath];
    await runCommand(enginePath, args, (data) => appendLog(data.trim()));
  }

  async function ensureDirs() {
    ensureDir(productDir);
    ensureDir(workDir);
    ensureDir(outputDir);
    ensureDir(logsDir);
  }

  async function handleGenerate() {
    setBusy(true);
    logEl.textContent = '';
    ensureDirs();
    initLogFile();
    appendLog('Starting subtitle generation.');

    const errors = verifyResources();
    if (errors.length) {
      errors.forEach((err) => appendLog(`ERROR: ${err}`));
      appendLog('Check installation: ensure binaries and models are present.');
      setBusy(false);
      return;
    }

    const wavPath = path.join(workDir, 'sequence-audio.wav');
    const srtPath = path.join(outputDir, `subtitles-${Date.now()}.srt`);
    const jsonPath = path.join(outputDir, `subtitles-${Date.now()}.json`);

    let audioSourcePath = '';

    try {
      appendLog('Attempting Premiere sequence audio export.');
      const exportResult = await exportSequenceAudio(wavPath);
      if (!exportResult.success) {
        appendLog(`Export failed: ${exportResult.message}`);
      } else {
        audioSourcePath = wavPath;
        appendLog('Sequence audio exported.');
      }
    } catch (err) {
      appendLog(`Export exception: ${err.message}`);
    }

    if (!audioSourcePath) {
      appendLog('Falling back to user-selected media file.');
      const selection = await selectFallbackMedia();
      if (!selection.success) {
        appendLog(`Fallback selection failed: ${selection.message}`);
        setBusy(false);
        return;
      }
      const inputPath = selection.path;
      appendLog(`Extracting audio with FFmpeg: ${inputPath}`);
      try {
        await runFfmpegExtract(inputPath, wavPath);
        audioSourcePath = wavPath;
      } catch (err) {
        appendLog(`FFmpeg extraction failed: ${err.message}`);
        setBusy(false);
        return;
      }
    }

    try {
      appendLog('Running offline transcription engine.');
      await runEngine(audioSourcePath, srtPath, jsonPath);
      appendLog('Transcription completed.');
    } catch (err) {
      appendLog(`Engine failed: ${err.message}`);
      if (process.platform === 'win32') {
        appendLog('If Windows Defender blocks the engine, allow the extension folder.');
      }
      setBusy(false);
      return;
    }

    try {
      appendLog('Importing captions into Premiere.');
      const importResult = await importCaptions(srtPath);
      if (!importResult.success) {
        appendLog(`Import failed: ${importResult.message}`);
        setBusy(false);
        return;
      }
      appendLog('Captions imported to active sequence.');
    } catch (err) {
      appendLog(`Import exception: ${err.message}`);
      setBusy(false);
      return;
    }

    appendLog('Done.');
    setBusy(false);
  }

  function openOutputFolder() {
    ensureDirs();
    const target = outputDir;
    if (process.platform === 'win32') {
      spawn('explorer.exe', [target]);
    } else {
      spawn('open', [target]);
    }
  }

  generateBtn.addEventListener('click', handleGenerate);
  openOutputBtn.addEventListener('click', openOutputFolder);
})();
