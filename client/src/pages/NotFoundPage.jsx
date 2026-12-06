import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import CodeSyncLogo from '../components/CodeSyncLogo';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#F8F7FC] cs-soft-grid flex flex-col items-center justify-center p-6 text-center">
      <div className="mb-8">
        <CodeSyncLogo />
      </div>
      <div className="max-w-md rounded-3xl border border-[#E5E1F5] bg-white p-8 shadow-xl shadow-violet-500/5">
        <div className="h-14 w-14 rounded-2xl bg-violet-100 text-violet-700 flex items-center justify-center mx-auto mb-4">
          <Compass className="h-7 w-7" />
        </div>
        <p className="font-mono text-sm font-bold text-violet-600">ERROR 404</p>
        <h1 className="mt-1 text-2xl font-extrabold text-[#181826]">Page Not Found</h1>
        <p className="mt-2 text-sm text-[#5B5B73]">
          The route you requested doesn&apos;t exist or may have moved.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E1F5] px-4 py-2.5 text-sm font-bold text-[#181826] hover:bg-violet-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Home
          </Link>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-xl cs-gradient-bg px-5 py-2.5 text-sm font-bold text-white"
          >
            Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
