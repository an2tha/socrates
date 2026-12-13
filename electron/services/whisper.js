const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

function findBin(names) {
  const dirs = [...(process.env.PATH || '').split(path.delimiter), '/opt/homebrew/bin', '/usr/local/bin', path.join(os.homedir(), '.local', 'bin'), '/usr/bin'];
  for (const name of names) {
    for (const dir of dirs) {
      const full = path.join(dir, name);
      if (fs.existsSync(full)) return full;
    }
  }
  return null;
}

function findWhisperModel() {
  const candidates = [
    process.env.WHISPER_MODEL_PATH,
    path.join(os.homedir(), '.cache', 'whisper', 'ggml-base.bin'),
    '/opt/homebrew/share/whisper-cpp/ggml-base.bin',
    '/opt/homebrew/share/whisper-cpp/ggml-small.bin',
  ].filter(Boolean);
  for (const c of candidates) {
    if (!/\.en\.bin$/i.test(c) && fs.existsSync(c)) return c;
  }
  return null;
}

function execCmd(bin, args, timeoutMs = 45000) {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args);
    let stdout = '';
    let stderr = '';
    const timer = setTimeout(() => {
      child.kill('SIGTERM');
      reject(new Error(`${path.basename(bin)} timed out`));
    }, timeoutMs);

    child.stdout.on('data', (d) => (stdout += d.toString()));
    child.stderr.on('data', (d) => (stderr += d.toString()));
    child.on('error', (e) => {
      clearTimeout(timer);
      reject(e);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0) resolve({ stdout, stderr });
      else reject(new Error(stderr.trim() || `${path.basename(bin)} exited with code ${code}`));
    });
  });
}

const WHISPER_LANG_MAP = {
  en: { code: 'en', name: 'English' },
  de: { code: 'de', name: 'German' },
  es: { code: 'es', name: 'Spanish' },
  fr: { code: 'fr', name: 'French' },
};

function resolveWhisperLanguage(language) {
  const key = String(language || 'en').toLowerCase().slice(0, 2);
  return WHISPER_LANG_MAP[key] || WHISPER_LANG_MAP.en;
}

class WhisperService {
  getStatus(language = 'en') {
    const ffmpeg = findBin(['ffmpeg']);
    const whisperCpp = findBin(['whisper-cli', 'whisper-cpp']);
    const pythonWhisper = findBin(['whisper']);
    const modelPath = findWhisperModel();
    const lang = resolveWhisperLanguage(language);

    const available = Boolean(ffmpeg && ((whisperCpp && modelPath) || pythonWhisper));
    return {
      available,
      ffmpeg: Boolean(ffmpeg),
      engine: whisperCpp && modelPath ? 'whisper-cpp' : pythonWhisper ? 'openai-whisper' : null,
      modelPath,
      language: lang.code,
      languageName: lang.name,
      installHint: available
        ? 'Local Whisper is ready.'
        : 'Install local Whisper via Homebrew (`brew install whisper-cpp`) and download `ggml-base.bin` into `~/.cache/whisper/`, or install `openai-whisper` CLI.',
    };
  }

  async transcribeAudioBuffer(base64Audio, mimeType = 'audio/webm', context = '', language = 'en') {
    const prompt = typeof context === 'string' ? context.slice(-600).trim() : '';
    const lang = resolveWhisperLanguage(language);
    const status = this.getStatus(lang.code);
    if (!status.available) {
      return {
        ok: false,
        error: status.installHint,
      };
    }

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'socratez-whisper-'));
    const ext = mimeType.includes('wav') ? 'wav' : mimeType.includes('mp4') ? 'm4a' : 'webm';
    const inPath = path.join(tmpDir, `recording.${ext}`);
    const wavPath = path.join(tmpDir, 'input.wav');

    try {
      fs.writeFileSync(inPath, Buffer.from(base64Audio, 'base64'));
      const ffmpeg = findBin(['ffmpeg']);
      await execCmd(ffmpeg, ['-y', '-i', inPath, '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', wavPath]);

      if (status.engine === 'whisper-cpp') {
        const bin = findBin(['whisper-cli', 'whisper-cpp']);
        await execCmd(bin, ['-m', status.modelPath, '-f', wavPath, '-l', lang.code, ...(prompt ? ['--prompt', prompt] : []), '-otxt', '-of', path.join(tmpDir, 'transcript')], 120000);
        const text = fs.readFileSync(path.join(tmpDir, 'transcript.txt'), 'utf8').trim();
        return { ok: Boolean(text), text, language: lang.code, error: text ? undefined : 'No speech detected. Try recording again.' };
      }

      const pyWhisper = findBin(['whisper']);
      await execCmd(pyWhisper, [wavPath, '--model', 'base', '--language', lang.name, ...(prompt ? ['--initial_prompt', prompt] : []), '--output_format', 'txt', '--output_dir', tmpDir]);
      const txtPath = path.join(tmpDir, 'input.txt');
      const text = fs.existsSync(txtPath) ? fs.readFileSync(txtPath, 'utf8').trim() : '';
      return { ok: Boolean(text), text, language: lang.code, error: text ? undefined : 'No speech detected. Try recording again.' };
    } catch (err) {
      return { ok: false, error: err.message };
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  }
}

module.exports = { WhisperService, resolveWhisperLanguage };
