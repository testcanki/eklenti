/* global window, document, OfflinePaths */
(() => {
  const fs = require('fs');
  const path = require('path');
  const os = require('os');
  const { spawn } = require('child_process');

  const csInterface = new CSInterface();
  const PRODUCT_NAME = 'Offline Captions';

  const logEl = document.getElementById('log');
  const generateBtn = document.getElementById('generate');
  const openOutputBtn = document.getElementById('open-output');
  const selectMediaBtn = document.getElementById('select-media');
  const languageSelect = document.getElementById('language');
  const qualitySelect = document.getElementById('quality');

  let fallbackMediaPath = '';

  function timestamp() {
    return new Date().toISOString().replace('T', ' ').replace('Z', '');
  }

  function logLine(message, type = 'info') {
    const line = document.createElement('div');
    line.className = `line ${type}`;
    line.textContent = `[${timestamp()}] ${message}`;
    logEl.appendChild(line);
    logEl.scrollTop = logEl.scrollHeight;
    appendLogFile(`[${timestamp()}] ${message}\n`);
  }

  const appRoot = OfflinePaths.getAppSupportRoot(PRODUCT_NAME);
  const workDir = path.join(appRoot, 'work');
  const outputDir = path.join(appRoot, 'output');
  const logsDir = path.join(appRoot, 'logs');
  const logFile = path.join(logsDir, `session_${Date.now()}.log`);

  function ensureDirs() {
    [appRoot, workDir, outputDir, logsDir].forEach((dir) => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  function appendLogFile(text) {
    try {
      fs.appendFileSync(logFile, text, 'utf8');
    } catch (error) {
      // Silent failure
    }
  }

  function platformBin(name) {
    const root = OfflinePaths.getExtensionRoot();
    if (os.platform() === 'win32') {
      return path.join(root, 'bin', 'win', name + '.exe');
    }
    return path.join(root, 'bin', 'mac', name);
  }

  function modelPath() {
    const root = OfflinePaths.getExtensionRoot();
    const choice = qualitySelect.value === 'fast' ? 'ggml-tiny.bin' : 'ggml-base.bin';
    return path.join(root, 'models', choice);
  }

  function presetPath() {
    const root = OfflinePaths.getExtensionRoot();
    return path.join(root, 'presets', 'audio_wav.epr');
  }

  function setExecutable(filePath) {
    if (os.platform() !== 'win32') {
      try {
        fs.chmodSync(filePath, 0o755);
      } catch (error) {
        logLine(`Unable to set executable permission: ${filePath}`, 'error');
      }
    }
  }

  function selfCheck() {
    ensureDirs();
    const engine = platformBin('engine');
    const ffmpeg = platformBin('ffmpeg');
    const model = modelPath();

    if (!fs.existsSync(engine)) {
      throw new Error('Engine binary is missing. Please reinstall the extension.');
    }
    if (!fs.existsSync(ffmpeg)) {
      throw new Error('FFmpeg binary is missing. Please reinstall the extension.');
    }
    if (!fs.existsSync(model)) {
      throw new Error('Whisper model is missing. Please reinstall the extension.');
    }

    setExecutable(engine);
    setExecutable(ffmpeg);
  }

  function evalScriptPromise(script) {
    return new Promise((resolve) => {
      csInterface.evalScript(script, (result) => resolve(result));
    });
  }

  async function exportAudioWav(wavPath) {
    const preset = presetPath();
    const script = `exportAudioFromSequence(${JSON.stringify(wavPath)}, ${JSON.stringify(preset)})`;
    const response = await evalScriptPromise(script);
    try {
      return JSON.parse(response);
    } catch (error) {
      return { ok: false, message: response || 'Unknown response from host.' };
    }
  }

  async function importSrtToSequence(srtPath) {
    const script = `importSRTToActiveSequence(${JSON.stringify(srtPath)})`;
    const response = await evalScriptPromise(script);
    try {
      return JSON.parse(response);
    } catch (error) {
      return { ok: false, message: response || 'Unknown response from host.' };
    }
  }

  function chooseFallbackMedia() {
    const result = window.cep.fs.showOpenDialog(false, false, 'Select media file', '', []);
    if (result.err !== 0 || !result.data || result.data.length === 0) {
      return '';
    }
    return result.data[0];
  }

  function runFFmpegExtract(inputPath, outputPath) {
    return new Promise((resolve, reject) => {
      const ffmpeg = platformBin('ffmpeg');
      const args = ['-y', '-i', inputPath, '-vn', '-ac', '1', '-ar', '16000', outputPath];
      const proc = spawn(ffmpeg, args, { windowsHide: true });

      proc.stderr.on('data', (data) => {
        logLine(data.toString().trim());
      });

      proc.on('close', (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`FFmpeg failed with exit code ${code}.`));
        }
      });
    });
  }

  function runEngine(wavPath, srtPath, jsonPath) {
    return new Promise((resolve, reject) => {
      const engine = platformBin('engine');
      const args = [
        '--input', wavPath,
        '--model', modelPath(),
        '--lang', languageSelect.value,
        '--out_srt', srtPath,
        '--out_json', jsonPath,
      ];

      const proc = spawn(engine, args, { windowsHide: true });

      proc.stdout.on('data', (data) => {
        logLine(data.toString().trim());
      });

      proc.stderr.on('data', (data) => {
        logLine(data.toString().trim());
      });

      proc.on('close', (code) => {
        if (code === 0) {
          resolve();
        } else if (code === 5 && os.platform() === 'win32') {
          reject(new Error('Engine was blocked by antivirus. Please allow the extension folder in your antivirus settings.'));
        } else {
          reject(new Error(`Engine failed with exit code ${code}.`));
        }
      });
    });
  }

  function openFolder(folderPath) {
    if (os.platform() === 'win32') {
      spawn('explorer', [folderPath], { detached: true });
    } else {
      spawn('open', [folderPath], { detached: true });
    }
  }

  async function generateSubtitles() {
    logEl.innerHTML = '';
    logLine('Starting offline subtitle generation...');

    try {
      selfCheck();
    } catch (error) {
      logLine(error.message, 'error');
      return;
    }

    const wavPath = path.join(workDir, `sequence_${Date.now()}.wav`);
    const srtPath = path.join(outputDir, `captions_${Date.now()}.srt`);
    const jsonPath = path.join(outputDir, `captions_${Date.now()}.json`);

    logLine('Attempting audio export from active sequence...');
    const exportResult = await exportAudioWav(wavPath);
    if (!exportResult.ok) {
      logLine(`Sequence export failed: ${exportResult.message}`, 'error');
      if (!fallbackMediaPath) {
        fallbackMediaPath = chooseFallbackMedia();
      }
      if (!fallbackMediaPath) {
        logLine('No fallback media selected. Aborting.', 'error');
        return;
      }
      logLine('Extracting audio from fallback media file...');
      try {
        await runFFmpegExtract(fallbackMediaPath, wavPath);
      } catch (error) {
        logLine(error.message, 'error');
        return;
      }
    }

    logLine('Running offline transcription engine...');
    try {
      await runEngine(wavPath, srtPath, jsonPath);
      logLine('Transcription complete.', 'success');
    } catch (error) {
      logLine(error.message, 'error');
      return;
    }

    logLine('Importing captions into the active sequence...');
    const importResult = await importSrtToSequence(srtPath);
    if (!importResult.ok) {
      logLine(`Import failed: ${importResult.message}`, 'error');
      logLine('You can manually import the SRT from the output folder if needed.', 'error');
      return;
    }

    logLine('Captions added to the active sequence.', 'success');
  }

  generateBtn.addEventListener('click', () => {
    generateSubtitles();
  });

  openOutputBtn.addEventListener('click', () => {
    ensureDirs();
    openFolder(outputDir);
  });

  selectMediaBtn.addEventListener('click', () => {
    fallbackMediaPath = chooseFallbackMedia();
    if (fallbackMediaPath) {
      logLine(`Fallback media selected: ${fallbackMediaPath}`);
    }
  });

  ensureDirs();
  logLine('Ready.');
})();
