import axios from 'axios';
import { env } from '../config/env.js';

const PISTON_LANGUAGE_MAP = {
  c: { language: 'c', version: '*', fileName: 'main.c' },
  cpp: { language: 'c++', version: '*', fileName: 'main.cpp' },
  java: { language: 'java', version: '*', fileName: 'Main.java' },
  python: { language: 'python', version: '*', fileName: 'main.py' },
  javascript: { language: 'javascript', version: '*', fileName: 'main.js' },
};

const JUDGE0_FALLBACK_IDS = {
  c: 50,
  cpp: 54,
  java: 62,
  python: 71,
  javascript: 63,
};

let cachedJudge0Languages = null;
let cachedWandboxCompilers = null;
let pistonAuthRejected = false;

function encodeBase64(text = '') {
  return Buffer.from(String(text), 'utf8').toString('base64');
}

function decodeBase64(b64) {
  if (!b64) return '';
  return Buffer.from(b64, 'base64').toString('utf8');
}

async function executeViaPiston({ language, sourceCode, stdin }) {
  const cfg = PISTON_LANGUAGE_MAP[language];
  const headers = { 'Content-Type': 'application/json' };
  if (env.pistonApiKey) {
    headers.Authorization = env.pistonApiKey;
  }

  const startedAt = Date.now();
  const response = await axios.post(
    env.pistonApiUrl,
    {
      language: cfg.language,
      version: cfg.version,
      files: [{ name: cfg.fileName, content: sourceCode }],
      stdin: stdin || '',
      compile_timeout: 10000,
      run_timeout: 5000,
    },
    {
      headers,
      timeout: env.executionTimeoutMs,
    }
  );

  const data = response.data || {};
  const compile = data.compile || {};
  const run = data.run || {};
  const executionTimeMs = Date.now() - startedAt;

  if (compile.code && compile.code !== 0) {
    return {
      provider: 'piston',
      language,
      status: 'compile_error',
      stdout: compile.stdout || '',
      stderr: compile.stderr || compile.output || 'Compilation failed',
      compileOutput: compile.output || compile.stderr || '',
      exitCode: compile.code,
      executionTimeMs,
      errorMessage: null,
    };
  }

  const timedOut = run.signal === 'SIGKILL' || run.signal === 'SIGTERM';
  let status = 'success';
  if (timedOut) status = 'timeout';
  else if (run.code !== 0) status = 'runtime_error';

  return {
    provider: 'piston',
    language,
    status,
    stdout: run.stdout || '',
    stderr: run.stderr || '',
    compileOutput: compile.output || '',
    exitCode: typeof run.code === 'number' ? run.code : 0,
    executionTimeMs,
    errorMessage: timedOut ? 'Execution timed out' : null,
  };
}

async function resolveJudge0LanguageId(language) {
  if (!cachedJudge0Languages) {
    try {
      const res = await axios.get(`${env.judge0ApiUrl}/languages`, { timeout: 6000 });
      if (Array.isArray(res.data)) {
        cachedJudge0Languages = res.data;
      }
    } catch {
      return JUDGE0_FALLBACK_IDS[language];
    }
  }

  if (!Array.isArray(cachedJudge0Languages)) {
    return JUDGE0_FALLBACK_IDS[language];
  }

  const matchers = {
    c: (name) => /^C\s*\(/i.test(name),
    cpp: (name) => /^C\+\+\s*\(/i.test(name),
    java: (name) => /^Java\s*\(/i.test(name),
    python: (name) => /^Python\s*\(3/i.test(name),
    javascript: (name) => /^JavaScript\s*\(Node\.js/i.test(name),
  };

  const matches = cachedJudge0Languages.filter((l) => matchers[language](l.name || ''));
  if (matches.length > 0) {
    return matches[matches.length - 1].id;
  }
  return JUDGE0_FALLBACK_IDS[language];
}

async function executeViaJudge0({ language, sourceCode, stdin }) {
  const languageId = await resolveJudge0LanguageId(language);
  const startedAt = Date.now();

  const response = await axios.post(
    `${env.judge0ApiUrl}/submissions?base64_encoded=true&wait=true`,
    {
      source_code: encodeBase64(sourceCode),
      language_id: languageId,
      stdin: encodeBase64(stdin || ''),
      cpu_time_limit: 5,
      wall_time_limit: 10,
    },
    {
      headers: { 'Content-Type': 'application/json' },
      timeout: env.executionTimeoutMs,
    }
  );

  const data = response.data || {};
  const executionTimeMs = data.time ? Math.round(Number(data.time) * 1000) : Date.now() - startedAt;
  const stdout = decodeBase64(data.stdout);
  const stderr = decodeBase64(data.stderr);
  const compileOutput = decodeBase64(data.compile_output);
  const statusId = data.status?.id;

  let status = 'success';
  if (statusId === 6) {
    status = 'compile_error';
  } else if (statusId === 5) {
    status = 'timeout';
  } else if (statusId && statusId !== 3) {
    status = 'runtime_error';
  }

  return {
    provider: 'judge0',
    language,
    status,
    stdout,
    stderr: stderr || (status === 'compile_error' ? compileOutput : data.status?.description || ''),
    compileOutput,
    exitCode: status === 'success' ? 0 : 1,
    executionTimeMs,
    errorMessage: status === 'timeout' ? 'Time Limit Exceeded' : null,
  };
}

async function resolveWandboxCompiler(language) {
  if (!cachedWandboxCompilers) {
    try {
      const res = await axios.get('https://wandbox.org/api/list.json', { timeout: 10000 });
      if (Array.isArray(res.data)) {
        cachedWandboxCompilers = res.data;
      }
    } catch {
      cachedWandboxCompilers = null;
    }
  }

  const list = cachedWandboxCompilers || [];
  const preferences = {
    c: ['gcc-head-c', 'gcc-13.2.0-c', 'clang-head-c'],
    cpp: ['gcc-head', 'gcc-13.2.0', 'clang-head'],
    java: ['openjdk-jdk-22+36', 'openjdk-jdk-21+35'],
    python: ['cpython-3.13.18', 'cpython-3.12.7', 'cpython-3.14.10', 'cpython-head'],
    javascript: ['nodejs-20.17.0', 'nodejs-18.20.4'],
  };

  for (const preferred of preferences[language] || []) {
    const found = list.find((c) => c.name === preferred);
    if (found) return found.name;
  }

  const langRegex = {
    c: /^c$/i,
    cpp: /^c\+\+$/i,
    java: /^java$/i,
    python: /^python$/i,
    javascript: /^javascript$/i,
  }[language];

  const byLang = list.find(
    (c) => langRegex.test(c.language || '') && !(language === 'java' && /nodejs/i.test(c.name || ''))
  );
  if (byLang) return byLang.name;

  return preferences[language][0];
}

async function executeViaWandbox({ language, sourceCode, stdin }) {
  const compiler = await resolveWandboxCompiler(language);
  const startedAt = Date.now();

  // Wandbox saves the main file as prog.java, so top-level `public class Main`
  // triggers javac filename mismatch unless `public` is stripped from class declaration.
  const preparedCode =
    language === 'java'
      ? sourceCode.replace(/\bpublic\s+(class\s+[A-Za-z_][A-Za-z0-9_]*)/, '$1')
      : sourceCode;

  const response = await axios.post(
    env.wandboxApiUrl,
    {
      compiler,
      code: preparedCode,
      stdin: stdin || '',
      'compiler-option-raw': language === 'cpp' ? '-std=c++17' : '',
    },
    {
      headers: { 'Content-Type': 'application/json' },
      timeout: env.executionTimeoutMs,
    }
  );

  const data = response.data || {};
  const executionTimeMs = Date.now() - startedAt;
  const compileError = data.compiler_error || '';
  const compileOutput = [data.compiler_message, data.compiler_error].filter(Boolean).join('\n');
  const stdout = data.program_output || '';
  const stderr = data.program_error || '';
  const exitCode = Number(data.status ?? 0);

  if (compileError && !stdout && exitCode !== 0) {
    return {
      provider: 'wandbox',
      language,
      status: 'compile_error',
      stdout,
      stderr: compileError,
      compileOutput,
      exitCode,
      executionTimeMs,
      errorMessage: null,
    };
  }

  if (data.signal) {
    return {
      provider: 'wandbox',
      language,
      status: data.signal === 'SIGKILL' || data.signal === 'SIGTERM' ? 'timeout' : 'runtime_error',
      stdout,
      stderr: stderr || `Terminated with signal ${data.signal}`,
      compileOutput,
      exitCode: exitCode || 1,
      executionTimeMs,
      errorMessage: data.signal === 'SIGKILL' ? 'Execution timed out' : null,
    };
  }

  return {
    provider: 'wandbox',
    language,
    status: exitCode === 0 ? 'success' : 'runtime_error',
    stdout,
    stderr,
    compileOutput,
    exitCode,
    executionTimeMs,
    errorMessage: null,
  };
}

export async function executeCode({ language, sourceCode, stdin = '' }) {
  const errors = [];

  // 1. Try configured Piston endpoint first (skip if public endpoint already returned 401/403)
  if (env.pistonApiUrl && !pistonAuthRejected) {
    try {
      return await executeViaPiston({ language, sourceCode, stdin });
    } catch (err) {
      const status = err.response?.status;
      if (status === 401 || status === 403) {
        pistonAuthRejected = true;
      }
      const reason = err.response?.data?.message || err.message;
      errors.push(`Piston (${status || 'network'}): ${reason}`);
    }
  } else if (pistonAuthRejected) {
    errors.push('Piston (401): Public Piston API requires whitelist');
  }

  // 2. Fallback to Wandbox and/or Judge0 CE if enabled
  const fallbackMode = env.executionFallbackProvider;
  const fallbackProviders = [];
  if (fallbackMode === 'judge0') fallbackProviders.push(['judge0', executeViaJudge0]);
  else if (fallbackMode === 'wandbox') fallbackProviders.push(['wandbox', executeViaWandbox]);
  else if (fallbackMode !== 'none') {
    fallbackProviders.push(['wandbox', executeViaWandbox]);
    fallbackProviders.push(['judge0', executeViaJudge0]);
  }

  for (const [name, runner] of fallbackProviders) {
    try {
      return await runner({ language, sourceCode, stdin });
    } catch (err) {
      const status = err.response?.status;
      const reason = err.response?.data?.message || err.message;
      errors.push(`${name} (${status || 'network'}): ${reason}`);
    }
  }

  return {
    provider: 'unavailable',
    language,
    status: 'api_error',
    stdout: '',
    stderr: '',
    compileOutput: '',
    exitCode: -1,
    executionTimeMs: 0,
    errorMessage:
      'External code execution service is currently unavailable. ' +
      `Details: ${errors.join(' | ')}. ` +
      'Configure a reachable PISTON_API_URL in .env or check internet connectivity.',
  };
}
