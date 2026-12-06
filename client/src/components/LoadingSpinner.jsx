import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ fullScreen = false, label = 'Loading CodeSync...' }) {
  if (fullScreen) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8F7FC] gap-3">
        <div className="h-12 w-12 rounded-2xl bg-violet-100 flex items-center justify-center">
          <Loader2 className="h-6 w-6 text-violet-600 animate-spin" />
        </div>
        <p className="text-sm font-medium text-[#5B5B73]">{label}</p>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center py-8 gap-2.5 text-[#5B5B73]">
      <Loader2 className="h-5 w-5 text-violet-600 animate-spin" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
