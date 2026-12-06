import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Code2,
  Cpu,
  FolderGit2,
  MessageSquare,
  Play,
  Sparkles,
  Terminal,
  Users,
  Zap,
  ShieldCheck,
  CheckCircle2,
  Globe,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import CodeSyncLogo from '../components/CodeSyncLogo';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    icon: Users,
    title: 'Real-Time Collaboration',
    description:
      'Conflict-free simultaneous code editing powered by Yjs CRDTs and Socket.IO with live participant awareness and colored cursors.',
    accent: 'bg-violet-100 text-violet-700',
  },
  {
    icon: Code2,
    title: 'Online Code Editor',
    description:
      'Full Monaco Editor workspace featuring syntax highlighting, smart auto-completion, formatting, line numbers, and full-screen focus.',
    accent: 'bg-cyan-100 text-cyan-700',
  },
  {
    icon: Globe,
    title: 'Multi-Language Support',
    description:
      'Switch effortlessly between C, C++, Java, Python, and JavaScript with automatic syntax modes and language starter templates.',
    accent: 'bg-indigo-100 text-indigo-700',
  },
  {
    icon: Terminal,
    title: 'Instant Code Execution',
    description:
      'Run programs securely via external sandboxed execution APIs with custom standard input, compiler diagnostics, and runtime feedback.',
    accent: 'bg-teal-100 text-teal-700',
  },
  {
    icon: FolderGit2,
    title: 'Room Management',
    description:
      'Create private rooms with unique Room IDs, manage participants from the room lobby, assign host controls, and save projects to MongoDB.',
    accent: 'bg-fuchsia-100 text-fuchsia-700',
  },
  {
    icon: MessageSquare,
    title: 'Team Communication',
    description:
      'Built-in room-scoped real-time chat with persistent message history so teams can discuss logic right alongside their code.',
    accent: 'bg-purple-100 text-purple-700',
  },
];

const WORKFLOW_STEPS = [
  { step: '01', title: 'Register an account', desc: 'Create your secure CodeSync profile in seconds.' },
  { step: '02', title: 'Create or join a room', desc: 'Start a fresh coding room or enter an existing Room ID.' },
  { step: '03', title: 'Invite team members', desc: 'Share your unique Room ID from the lobby to bring teammates in.' },
  { step: '04', title: 'Write code together', desc: 'Collaborate simultaneously inside the synchronized Monaco IDE.' },
  { step: '05', title: 'Execute and view output', desc: 'Provide stdin, run code across 5 languages, and inspect live results.' },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [infoModal, setInfoModal] = useState(null);

  return (
    <div id="home" className="min-h-screen bg-[#F8F7FC] text-[#181826]">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden cs-soft-grid">
        <div className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-violet-300/25 blur-3xl pointer-events-none" />
        <div className="absolute top-20 -right-24 h-96 w-96 rounded-full bg-cyan-300/25 blur-3xl pointer-events-none" />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white/90 px-4 py-1.5 text-xs font-bold text-violet-700 shadow-sm">
                <Sparkles className="h-3.5 w-3.5 text-cyan-500" />
                REAL-TIME MERN COLLABORATIVE CODING PLATFORM
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] text-[#181826]">
                Code Together.{' '}
                <span className="cs-gradient-text">Build Together.</span>
              </h1>

              <p className="text-lg sm:text-xl text-[#5B5B73] leading-relaxed max-w-xl">
                Collaborate, write, execute, and share code in real time. Bring your team together
                in one powerful online coding workspace.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Link
                  to={isAuthenticated ? '/dashboard' : '/register'}
                  className="inline-flex items-center gap-2 rounded-2xl cs-gradient-bg px-7 py-3.5 text-base font-bold text-white shadow-lg shadow-violet-600/30 hover:opacity-95 transition-all"
                >
                  Start Coding
                  <ArrowRight className="h-5 w-5" />
                </Link>
                <a
                  href="#features"
                  className="inline-flex items-center gap-2 rounded-2xl border border-[#E5E1F5] bg-white px-7 py-3.5 text-base font-bold text-[#181826] shadow-sm hover:border-violet-300 hover:bg-violet-50/60 transition-all"
                >
                  Explore Features
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-2 text-sm font-semibold text-[#5B5B73]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-teal-600" />5 Languages (C, C++, Java, Python, JS)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-violet-600" />
                  Yjs CRDT + Socket.IO Sync
                </span>
              </div>
            </div>

            {/* Interactive Workspace Visual Preview */}
            <div className="lg:col-span-6">
              <div className="cs-float rounded-2xl border border-violet-500/25 bg-[#151321] text-white shadow-2xl shadow-violet-950/25 overflow-hidden">
                {/* Mock IDE Topbar */}
                <div className="flex items-center justify-between border-b border-white/10 bg-[#1D1A2B] px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full bg-rose-400" />
                    <span className="h-3 w-3 rounded-full bg-amber-400" />
                    <span className="h-3 w-3 rounded-full bg-emerald-400" />
                    <span className="ml-3 rounded-md bg-violet-500/20 px-2.5 py-0.5 font-mono text-xs text-violet-200 border border-violet-400/30">
                      Room CS-84K2M9
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      3 Online
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-cyan-500 px-2.5 py-1 text-xs font-bold text-slate-950">
                      <Play className="h-3 w-3 fill-current" /> Run
                    </span>
                  </div>
                </div>

                {/* Mock Code Editor + Live Cursors */}
                <div className="grid grid-cols-12">
                  <div className="col-span-8 p-4 font-mono text-xs sm:text-sm leading-6 border-r border-white/10">
                    <div className="text-slate-500 text-[11px] mb-2">main.py • Python 3</div>
                    <div>
                      <span className="text-slate-500 mr-3">1</span>
                      <span className="text-violet-300">def</span>{' '}
                      <span className="text-cyan-300">merge_sort</span>(arr):
                    </div>
                    <div>
                      <span className="text-slate-500 mr-3">2</span>
                      {'  '}
                      <span className="text-violet-300">if</span> len(arr) &lt;= 1:
                    </div>
                    <div className="relative bg-violet-500/10 rounded px-1">
                      <span className="text-slate-500 mr-3">3</span>
                      {'    '}
                      <span className="text-violet-300">return</span> arr
                      <span className="ml-2 inline-flex items-center rounded bg-violet-600 px-1.5 py-0.5 text-[10px] font-sans font-bold text-white">
                        Aarav
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 mr-3">4</span>
                      {'  '}mid = len(arr) // 2
                    </div>
                    <div className="relative bg-cyan-500/10 rounded px-1">
                      <span className="text-slate-500 mr-3">5</span>
                      {'  '}print(<span className="text-emerald-300">"Synced!"</span>, mid)
                      <span className="ml-2 inline-flex items-center rounded bg-cyan-400 px-1.5 py-0.5 text-[10px] font-sans font-bold text-slate-950">
                        Maya
                      </span>
                    </div>
                  </div>

                  {/* Mock Live Chat */}
                  <div className="col-span-4 p-3 bg-[#191626] flex flex-col justify-between text-xs">
                    <div className="space-y-2.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Team Chat
                      </div>
                      <div className="rounded-lg bg-white/5 p-2">
                        <span className="font-bold text-violet-300">Aarav:</span>{' '}
                        <span className="text-slate-300">Base case looks good!</span>
                      </div>
                      <div className="rounded-lg bg-white/5 p-2">
                        <span className="font-bold text-cyan-300">Maya:</span>{' '}
                        <span className="text-slate-300">Running test input now.</span>
                      </div>
                    </div>
                    <div className="mt-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2 font-mono text-[11px] text-emerald-300">
                      $ Output: Synced! 3
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-white border-y border-[#E5E1F5]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="inline-block rounded-full bg-violet-100 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-violet-700">
              Platform Capabilities
            </span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold text-[#181826]">
              Everything teams need to code in sync
            </h2>
            <p className="mt-3 text-[#5B5B73]">
              Built on the MERN stack with CRDT conflict resolution and multi-language execution.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="group rounded-2xl border border-[#E5E1F5] bg-[#F8F7FC]/60 p-6 hover:bg-white hover:border-violet-300 hover:shadow-xl hover:shadow-violet-500/5 transition-all"
                >
                  <div className={`h-12 w-12 rounded-xl ${feat.accent} flex items-center justify-center mb-4`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-bold text-[#181826] group-hover:text-violet-700 transition-colors">
                    {feat.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#5B5B73] leading-relaxed">{feat.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-20 bg-[#F8F7FC]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="inline-block rounded-full bg-cyan-100 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-cyan-800">
              Simple 5-Step Workflow
            </span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold text-[#181826]">
              From sign-up to live execution in seconds
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="relative rounded-2xl border border-[#E5E1F5] bg-white p-6 shadow-sm hover:border-violet-300 transition-all"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl cs-gradient-bg font-mono text-sm font-bold text-white shadow-md shadow-violet-600/20">
                  {item.step}
                </span>
                <h3 className="mt-4 text-base font-bold text-[#181826]">{item.title}</h3>
                <p className="mt-1.5 text-sm text-[#5B5B73] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-20 bg-white border-t border-[#E5E1F5]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-violet-200 bg-gradient-to-br from-violet-50 via-white to-cyan-50 p-8 sm:p-12 grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-violet-700">
                <Cpu className="h-4 w-4 text-cyan-600" />
                About CodeSync
              </div>
              <h2 className="text-3xl font-extrabold text-[#181826]">
                Why collaborative programming matters
              </h2>
              <p className="text-[#5B5B73] leading-relaxed">
                Traditional coding assignments, technical interviews, and remote pair programming
                often suffer from screen-sharing lag, mismatched local compilers, and fragmented
                chat tools. CodeSync eliminates setup friction by combining an industrial-grade
                Monaco code editor, conflict-free Yjs real-time synchronization, room-based access
                control, integrated team chat, and sandboxed multi-language code execution inside a
                single browser workspace.
              </p>
              <div className="pt-2">
                <Link
                  to={isAuthenticated ? '/dashboard' : '/register'}
                  className="inline-flex items-center gap-2 rounded-xl cs-gradient-bg px-6 py-3 text-sm font-bold text-white shadow-md shadow-violet-600/20 hover:opacity-95"
                >
                  <Zap className="h-4 w-4" />
                  Launch Your Workspace
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-2 gap-4">
              <div className="rounded-2xl bg-white p-5 border border-[#E5E1F5] shadow-sm">
                <p className="text-3xl font-extrabold cs-gradient-text">5+</p>
                <p className="mt-1 text-sm font-semibold text-[#181826]">Compiled & Scripted Languages</p>
              </div>
              <div className="rounded-2xl bg-white p-5 border border-[#E5E1F5] shadow-sm">
                <p className="text-3xl font-extrabold cs-gradient-text">CRDT</p>
                <p className="mt-1 text-sm font-semibold text-[#181826]">Conflict-Free Yjs Sync</p>
              </div>
              <div className="rounded-2xl bg-white p-5 border border-[#E5E1F5] shadow-sm">
                <p className="text-3xl font-extrabold cs-gradient-text">JWT</p>
                <p className="mt-1 text-sm font-semibold text-[#181826]">Protected Room Access</p>
              </div>
              <div className="rounded-2xl bg-white p-5 border border-[#E5E1F5] shadow-sm">
                <p className="text-3xl font-extrabold cs-gradient-text">MERN</p>
                <p className="mt-1 text-sm font-semibold text-[#181826]">MongoDB Persistence</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E5E1F5] bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col items-center md:items-start gap-2">
            <CodeSyncLogo size="sm" />
            <p className="text-xs text-[#5B5B73]">
              Code Together. Build Together. — Academic MERN Stack Project
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-sm font-semibold text-[#5B5B73]">
            <a href="#about" className="hover:text-violet-700 transition-colors">
              About
            </a>
            <a href="#features" className="hover:text-violet-700 transition-colors">
              Features
            </a>
            <button
              type="button"
              onClick={() => setInfoModal('contact')}
              className="hover:text-violet-700 transition-colors"
            >
              Contact
            </button>
            <button
              type="button"
              onClick={() => setInfoModal('privacy')}
              className="hover:text-violet-700 transition-colors"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => setInfoModal('terms')}
              className="hover:text-violet-700 transition-colors"
            >
              Terms and Conditions
            </button>
          </div>

          <p className="text-xs text-[#5B5B73]">
            &copy; {new Date().getFullYear()} CodeSync. All rights reserved.
          </p>
        </div>
      </footer>

      <Modal
        isOpen={Boolean(infoModal)}
        onClose={() => setInfoModal(null)}
        title={
          infoModal === 'contact'
            ? 'Contact CodeSync'
            : infoModal === 'privacy'
            ? 'Privacy Policy'
            : 'Terms and Conditions'
        }
      >
        {infoModal === 'contact' && (
          <div className="space-y-3 text-sm text-[#5B5B73]">
            <p>
              Need help setting up a collaborative room or configuring an execution API provider?
            </p>
            <p className="font-semibold text-[#181826]">Email: support@codesync.local</p>
            <p>Project Architecture: MERN Stack (MongoDB, Express, React, Node.js, Socket.IO, Yjs).</p>
          </div>
        )}
        {infoModal === 'privacy' && (
          <div className="space-y-3 text-sm text-[#5B5B73]">
            <p>
              CodeSync hashes all user passwords using bcryptjs before persistence and authenticates
              API and Socket.IO requests with signed JWT tokens.
            </p>
            <p>
              Room code, saved projects, and chat messages are stored in MongoDB and accessible only
              to authorized room participants or project owners.
            </p>
          </div>
        )}
        {infoModal === 'terms' && (
          <div className="space-y-3 text-sm text-[#5B5B73]">
            <p>
              Submitted programs are executed inside isolated external sandboxes with strict rate
              limits and execution timeouts.
            </p>
            <p>
              Users agree not to submit abusive, resource-exhausting, or malicious payloads.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
