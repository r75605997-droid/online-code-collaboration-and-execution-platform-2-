import { useState } from 'react';
import {
  Check,
  Copy,
  Eraser,
  Loader2,
  Play,
  Terminal as TerminalIcon,
  AlertTriangle,
  CheckCircle2,
  Clock,
} from 'lucide-react';

export default function TerminalPanel({
  stdin,
  onStdinChange,
  result,
  running,
  onRun,
  onClear,
}) {
  const [activeTab, setActiveTab] = useState('output');
  const [copied, setCopied] = useState(false);

  const outputText = [
    result?.stdout ? result.stdout : '',
    result?.stderr ? `[stderr]\n${result.stderr}` : '',
    result?.compileOutput && !result?.stderr ? `[compiler]\n${result.compileOutput}` : '',
    result?.errorMessage ? `[error]\n${result.errorMessage}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const handleCopy = async () => {
    if (!outputText) return;
    try {
      await navigator.clipboard.writeText(outputText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const renderStatusBadge = () => {
    if (running) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-bold text-cyan-300">
          <Loader2 className="h-3 w-3 animate-spin" />
          Executing...
        </span>
      );
    }
    if (!result) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">
          Idle
        </span>
      );
    }
    if (result.status === 'success') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
          <CheckCircle2 className="h-3 w-3" />
          Success ({result.executionTimeMs}ms)
        </span>
      );
    }
    if (result.status === 'timeout') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
          <Clock className="h-3 w-3" />
          Timed Out
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-bold text-rose-300">
        <AlertTriangle className="h-3 w-3" />
        {result.status === 'compile_error'
          ? 'Compilation Error'
          : result.status === 'api_error'
          ? 'Execution API Unavailable'
          : 'Runtime Error'}
      </span>
    );
  };

  return (
    <div className="h-60 shrink-0 border-t border-white/10 bg-[#13111C] text-white flex flex-col">
      {/* Terminal Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#181526] px-4 py-2">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
            <TerminalIcon className="h-4 w-4 text-cyan-400" />
            Terminal
          </div>

          <div className="flex items-center rounded-lg bg-[#12101B] p-0.5 border border-white/10">
            <button
              type="button"
              onClick={() => setActiveTab('output')}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                activeTab === 'output'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Output &amp; Errors
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('input')}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                activeTab === 'input'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Standard Input (stdin)
            </button>
          </div>

          {renderStatusBadge()}

          {result?.provider && result.provider !== 'unavailable' && (
            <span className="hidden sm:inline-block text-[11px] font-mono text-slate-400">
              via {result.provider}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            disabled={!outputText}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:bg-white/10 disabled:opacity-40"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            Copy Output
          </button>
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:bg-white/10"
          >
            <Eraser className="h-3.5 w-3.5" />
            Clear Output
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('output');
              onRun();
            }}
            disabled={running}
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-1 text-xs font-extrabold text-slate-950 hover:bg-cyan-400 disabled:opacity-60"
          >
            {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5 fill-current" />}
            Run Code
          </button>
        </div>
      </div>

      {/* Terminal Body */}
      <div className="flex-1 overflow-y-auto p-3 font-mono text-xs sm:text-sm">
        {activeTab === 'input' ? (
          <div className="h-full flex flex-col gap-1.5">
            <label htmlFor="stdin-input" className="text-[11px] text-slate-400">
              Provide standard input lines passed to your program when executed:
            </label>
            <textarea
              id="stdin-input"
              value={stdin}
              onChange={(e) => onStdinChange(e.target.value)}
              placeholder="Enter stdin input here..."
              className="flex-1 w-full resize-none rounded-lg border border-white/10 bg-[#1B1829] p-2.5 font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
          </div>
        ) : running ? (
          <div className="flex items-center gap-2 text-cyan-300">
            <Loader2 className="h-4 w-4 animate-spin" />
            Compiling and executing in isolated sandbox...
          </div>
        ) : !result ? (
          <p className="text-slate-500">
            Click <span className="text-cyan-400 font-bold">Run Code</span> to execute your program.
            Use the Standard Input tab to pass stdin.
          </p>
        ) : (
          <div className="space-y-2 whitespace-pre-wrap break-words">
            {result.stdout && <pre className="text-emerald-300">{result.stdout}</pre>}
            {result.compileOutput && result.status === 'compile_error' && (
              <pre className="text-rose-300">{result.compileOutput}</pre>
            )}
            {result.stderr && result.status !== 'compile_error' && (
              <pre className="text-rose-300">{result.stderr}</pre>
            )}
            {result.errorMessage && (
              <pre className="text-amber-300">{result.errorMessage}</pre>
            )}
            {!result.stdout && !result.stderr && !result.compileOutput && !result.errorMessage && (
              <p className="text-slate-400">(Program exited with code {result.exitCode} and no output)</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
