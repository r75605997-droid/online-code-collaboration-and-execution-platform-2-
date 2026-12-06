import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import {
  ArrowLeft,
  Check,
  Copy,
  FileCode2,
  Maximize2,
  MessageSquare,
  Minimize2,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  Users,
  Wand2,
  Wifi,
  WifiOff,
  Loader2,
} from 'lucide-react';
import CodeSyncLogo from '../components/CodeSyncLogo';
import LoadingSpinner from '../components/LoadingSpinner';
import ParticipantPanel from '../components/ide/ParticipantPanel';
import TerminalPanel from '../components/ide/TerminalPanel';
import ChatPanel from '../components/ide/ChatPanel';
import SaveProjectModal from '../components/ide/SaveProjectModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCollaborativeEditor } from '../hooks/useCollaborativeEditor';
import api, { extractErrorMessage } from '../services/api';
import { LANGUAGES, getLanguageMeta } from '../utils/languages';
import { setupMonaco } from '../utils/monacoSetup';

setupMonaco();

export default function EditorWorkspacePage() {
  const { roomId } = useParams();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [room, setRoom] = useState(null);
  const [accessError, setAccessError] = useState('');
  const [language, setLanguage] = useState('javascript');

  const [showParticipants, setShowParticipants] = useState(true);
  const [showChat, setShowChat] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  // Code Execution state
  const [stdin, setStdin] = useState('');
  const [execResult, setExecResult] = useState(null);
  const [executing, setExecuting] = useState(false);

  // Save / Load Project state
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [savedProjects, setSavedProjects] = useState([]);
  const [activeProject, setActiveProject] = useState(null);
  const [savingProject, setSavingProject] = useState(false);

  const editorInstanceRef = useRef(null);
  const workspaceContainerRef = useRef(null);
  const initialProjectLoadedRef = useRef(false);

  const handleLanguageSync = useCallback((syncedLang) => {
    setLanguage(syncedLang);
  }, []);

  const handleSystemNotice = useCallback(
    (msg) => {
      toast.info(msg);
    },
    [toast]
  );

  const handleRoomRemoved = useCallback(
    (msg) => {
      toast.error(msg);
      navigate('/dashboard');
    },
    [toast, navigate]
  );

  const {
    connected,
    synced,
    onlineUsers,
    messages,
    setMessages,
    bindMonacoEditor,
    getCode,
    replaceCode,
    changeLanguage,
    resetToStarterCode,
    sendChatMessage,
  } = useCollaborativeEditor({
    roomId,
    user,
    onLanguageSync: handleLanguageSync,
    onSystemNotice: handleSystemNotice,
    onRoomRemoved: handleRoomRemoved,
  });

  useEffect(() => {
    let active = true;
    async function loadInitialData() {
      setLoading(true);
      setAccessError('');
      try {
        const [roomRes, msgRes, projRes] = await Promise.all([
          api.get(`/rooms/${roomId}`),
          api.get(`/rooms/${roomId}/messages`),
          api.get('/projects'),
        ]);
        if (!active) return;

        setRoom(roomRes.data.room);
        setLanguage(roomRes.data.room.language || 'javascript');
        setMessages(msgRes.data.messages || []);
        setSavedProjects(projRes.data.projects || []);
      } catch (err) {
        if (!active) return;
        setAccessError(extractErrorMessage(err, 'Unable to open collaborative editor'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadInitialData();
    return () => {
      active = false;
    };
  }, [roomId, setMessages]);

  // If ?projectId=... is present and Yjs is synced, load that saved project
  useEffect(() => {
    const projectId = searchParams.get('projectId');
    if (!projectId || !synced || initialProjectLoadedRef.current || savedProjects.length === 0) {
      return;
    }
    const found = savedProjects.find((p) => p._id === projectId);
    if (found) {
      initialProjectLoadedRef.current = true;
      setActiveProject(found);
      changeLanguage(found.language, false);
      setLanguage(found.language);
      replaceCode(found.sourceCode);
      toast.success(`Loaded project "${found.projectName}"`);
    }
  }, [searchParams, synced, savedProjects, changeLanguage, replaceCode, toast]);

  const handleEditorDidMount = (editor) => {
    editorInstanceRef.current = editor;
    bindMonacoEditor(editor);
  };

  const handleLanguageChange = (e) => {
    const newLang = e.target.value;
    setLanguage(newLang);
    changeLanguage(newLang, true);
    toast.info(`Switched language to ${getLanguageMeta(newLang).name}`);
  };

  const handleFormatCode = () => {
    const action = editorInstanceRef.current?.getAction('editor.action.formatDocument');
    if (action) {
      action.run();
      toast.success('Formatted code');
    } else {
      toast.info('Formatter is available for JavaScript/JSON in Monaco');
    }
  };

  const handleResetCode = () => {
    resetToStarterCode();
    toast.info('Reset code to starter template');
  };

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await (workspaceContainerRef.current || document.documentElement).requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  };

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleRunCode = async () => {
    const sourceCode = getCode();
    if (!sourceCode.trim()) {
      toast.warning('Write some code before running!');
      return;
    }
    setExecuting(true);
    try {
      const res = await api.post(
        '/execute',
        {
          language,
          sourceCode,
          stdin,
        },
        { timeout: 35000 }
      );
      setExecResult(res.data.result);
    } catch (err) {
      const fallbackResult = err?.response?.data?.result;
      if (fallbackResult) {
        setExecResult(fallbackResult);
      } else {
        setExecResult({
          provider: 'unavailable',
          language,
          status: 'api_error',
          stdout: '',
          stderr: '',
          compileOutput: '',
          exitCode: -1,
          executionTimeMs: 0,
          errorMessage: extractErrorMessage(err, 'Failed to execute code'),
        });
      }
      toast.error(extractErrorMessage(err, 'Execution request failed'));
    } finally {
      setExecuting(false);
    }
  };

  const handleSaveNewProject = async (projectName) => {
    setSavingProject(true);
    try {
      const res = await api.post('/projects', {
        projectName,
        language,
        sourceCode: getCode(),
        roomId: room.roomId,
      });
      const created = res.data.project;
      setSavedProjects((prev) => [created, ...prev]);
      setActiveProject(created);
      setSaveModalOpen(false);
      toast.success(`Saved project "${created.projectName}"`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to save project'));
    } finally {
      setSavingProject(false);
    }
  };

  const handleUpdateProject = async (projectId, projectName) => {
    setSavingProject(true);
    try {
      const res = await api.put(`/projects/${projectId}`, {
        projectName,
        language,
        sourceCode: getCode(),
      });
      const updated = res.data.project;
      setSavedProjects((prev) => prev.map((p) => (p._id === updated._id ? updated : p)));
      setActiveProject(updated);
      setSaveModalOpen(false);
      toast.success(`Updated "${updated.projectName}"`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update project'));
    } finally {
      setSavingProject(false);
    }
  };

  const handleLoadProject = (proj) => {
    setActiveProject(proj);
    changeLanguage(proj.language, false);
    setLanguage(proj.language);
    replaceCode(proj.sourceCode);
    setSaveModalOpen(false);
    toast.success(`Loaded "${proj.projectName}" into editor`);
  };

  const handleCopyRoomId = async () => {
    try {
      await navigator.clipboard.writeText(room.roomId);
      setCopiedId(true);
      toast.success(`Copied Room ID: ${room.roomId}`);
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      toast.info(`Room ID: ${room.roomId}`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#13111C] text-white flex items-center justify-center">
        <LoadingSpinner label="Connecting to collaborative workspace..." />
      </div>
    );
  }

  if (accessError || !room) {
    return (
      <div className="min-h-screen bg-[#13111C] text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl border border-white/10 bg-[#181526] p-8 text-center space-y-4">
          <h1 className="text-xl font-extrabold">Cannot Open Editor</h1>
          <p className="text-sm text-slate-300">{accessError}</p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              to={`/join-room?roomId=${roomId}`}
              className="rounded-xl cs-gradient-bg px-5 py-2.5 text-sm font-bold text-white"
            >
              Join Room
            </Link>
            <Link
              to="/dashboard"
              className="rounded-xl border border-white/15 px-5 py-2.5 text-sm font-bold text-slate-200 hover:bg-white/5"
            >
              Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const langMeta = getLanguageMeta(language);

  return (
    <div
      ref={workspaceContainerRef}
      className="h-screen w-screen overflow-hidden bg-[#13111C] text-white flex flex-col"
    >
      {/* Top IDE Toolbar */}
      <header className="h-14 shrink-0 border-b border-white/10 bg-[#181526] px-3 sm:px-4 flex items-center justify-between gap-3 overflow-x-auto">
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to={`/room/${room.roomId}`}
            title="Back to Room Lobby"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:bg-white/10"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Lobby
          </Link>

          <div className="hidden md:block">
            <CodeSyncLogo dark size="sm" />
          </div>

          <div className="h-5 w-px bg-white/10 hidden md:block" />

          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-white truncate max-w-[140px]">
              {room.roomName}
            </span>
            <button
              type="button"
              onClick={handleCopyRoomId}
              className="inline-flex items-center gap-1 rounded-md bg-violet-500/20 border border-violet-400/30 px-2 py-0.5 font-mono text-xs font-bold text-violet-200 hover:bg-violet-500/30"
            >
              {room.roomId}
              {copiedId ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            </button>
          </div>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
              connected
                ? 'bg-emerald-500/15 text-emerald-300'
                : 'bg-amber-500/15 text-amber-300'
            }`}
          >
            {connected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            {connected ? 'Synced' : 'Connecting...'}
          </span>
        </div>

        {/* Center/Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {/* File Name Display */}
          <div className="hidden xl:inline-flex items-center gap-1.5 rounded-lg bg-[#12101B] border border-white/10 px-3 py-1.5 font-mono text-xs text-cyan-300">
            <FileCode2 className="h-3.5 w-3.5" />
            {langMeta.fileName}
            {activeProject && (
              <span className="text-slate-400">({activeProject.projectName})</span>
            )}
          </div>

          {/* Language Selector */}
          <select
            aria-label="Programming Language"
            value={language}
            onChange={handleLanguageChange}
            className="rounded-lg border border-white/15 bg-[#12101B] px-2.5 py-1.5 text-xs font-bold text-white focus:border-violet-500 focus:outline-none"
          >
            {LANGUAGES.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleFormatCode}
            title="Format Code"
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
          >
            <Wand2 className="h-3.5 w-3.5 text-violet-300" />
            <span className="hidden sm:inline">Format</span>
          </button>

          <button
            type="button"
            onClick={handleResetCode}
            title="Reset to Starter Code"
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
          >
            <RotateCcw className="h-3.5 w-3.5 text-amber-300" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            type="button"
            onClick={() => setSaveModalOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-violet-400/30 bg-violet-600/25 px-2.5 py-1.5 text-xs font-bold text-violet-100 hover:bg-violet-600/40"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save Code</span>
          </button>

          <button
            type="button"
            onClick={handleRunCode}
            disabled={executing}
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-cyan-400 disabled:opacity-60"
          >
            {executing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5 fill-current" />}
            RUN
          </button>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            title="Toggle Fullscreen"
            className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:bg-white/10"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setShowParticipants((p) => !p)}
            title="Toggle Participants"
            className={`rounded-lg border p-1.5 transition-colors ${
              showParticipants
                ? 'border-violet-500 bg-violet-600/30 text-white'
                : 'border-white/10 bg-white/5 text-slate-400'
            }`}
          >
            <Users className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowChat((p) => !p)}
            title="Toggle Chat"
            className={`rounded-lg border p-1.5 transition-colors ${
              showChat
                ? 'border-cyan-500 bg-cyan-500/25 text-white'
                : 'border-white/10 bg-white/5 text-slate-400'
            }`}
          >
            <MessageSquare className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main 3-Pane IDE Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {showParticipants && (
          <ParticipantPanel
            room={room}
            onlineUsers={onlineUsers}
            currentUserId={user?._id}
          />
        )}

        {/* Editor + Terminal Column */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          {/* Sub-bar showing file tab & Yjs status */}
          <div className="h-9 shrink-0 bg-[#151321] border-b border-white/10 px-4 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 font-mono text-slate-200">
              <Sparkles className="h-3.5 w-3.5 text-violet-400" />
              <span>{langMeta.fileName}</span>
              <span className="text-slate-500">&bull;</span>
              <span className="text-slate-400">{langMeta.version}</span>
            </div>
            <div className="text-[11px] text-slate-400">
              {synced ? 'Yjs CRDT Active' : 'Synchronizing document...'}
            </div>
          </div>

          <div className="flex-1 min-h-0">
            <Editor
              height="100%"
              language={langMeta.monacoMode}
              theme="vs-dark"
              onMount={handleEditorDidMount}
              options={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: 14,
                lineHeight: 22,
                minimap: { enabled: false },
                automaticLayout: true,
                tabSize: 2,
                insertSpaces: true,
                wordWrap: 'on',
                scrollBeyondLastLine: false,
                smoothScrolling: true,
                cursorBlinking: 'smooth',
                padding: { top: 12 },
              }}
            />
          </div>

          <TerminalPanel
            stdin={stdin}
            onStdinChange={setStdin}
            result={execResult}
            running={executing}
            onRun={handleRunCode}
            onClear={() => setExecResult(null)}
          />
        </div>

        {showChat && (
          <ChatPanel
            messages={messages}
            onSendMessage={sendChatMessage}
            currentUserId={user?._id}
          />
        )}
      </div>

      <SaveProjectModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        activeProject={activeProject}
        savedProjects={savedProjects}
        language={language}
        onSaveNew={handleSaveNewProject}
        onUpdateExisting={handleUpdateProject}
        onLoadProject={handleLoadProject}
        saving={savingProject}
      />
    </div>
  );
}
