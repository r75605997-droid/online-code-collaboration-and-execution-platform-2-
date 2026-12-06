import { Code2 } from 'lucide-react';

export default function CodeSyncLogo({ dark = false, size = 'md' }) {
  const iconSize = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconSize} rounded-xl cs-gradient-bg flex items-center justify-center shadow-md shadow-violet-600/25`}
      >
        <Code2 className="h-5 w-5 text-white" />
      </div>
      <div className="flex items-baseline gap-1">
        <span
          className={`${textSize} font-extrabold tracking-tight ${
            dark ? 'text-white' : 'text-[#181826]'
          }`}
        >
          Code<span className="cs-gradient-text">Sync</span>
        </span>
      </div>
    </div>
  );
}
