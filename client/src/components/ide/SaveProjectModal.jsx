import { useEffect, useState } from 'react';
import { FolderOpen, Loader2, Save } from 'lucide-react';
import Modal from '../Modal';
import { getLanguageMeta } from '../../utils/languages';

export default function SaveProjectModal({
  isOpen,
  onClose,
  activeProject,
  savedProjects,
  language,
  onSaveNew,
  onUpdateExisting,
  onLoadProject,
  saving,
}) {
  const [projectName, setProjectName] = useState('');
  const [tab, setTab] = useState('save');

  useEffect(() => {
    if (isOpen) {
      setProjectName(activeProject?.projectName || '');
      setTab('save');
    }
  }, [isOpen, activeProject]);

  const handleSave = (e) => {
    e.preventDefault();
    if (!projectName.trim()) return;
    if (activeProject && projectName.trim() === activeProject.projectName) {
      onUpdateExisting(activeProject._id, projectName.trim());
    } else {
      onSaveNew(projectName.trim());
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Save & Manage Code" maxWidth="max-w-lg" dark>
      <div className="flex gap-2 mb-5 border-b border-white/10 pb-3">
        <button
          type="button"
          onClick={() => setTab('save')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
            tab === 'save' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Save className="h-3.5 w-3.5" />
          Save Code
        </button>
        <button
          type="button"
          onClick={() => setTab('load')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
            tab === 'load' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
          }`}
        >
          <FolderOpen className="h-3.5 w-3.5" />
          Load Saved ({savedProjects.length})
        </button>
      </div>

      {tab === 'save' ? (
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-300 mb-1.5">
              Project Name
            </label>
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="e.g., Binary Search Solution"
              className="w-full rounded-xl border border-white/15 bg-[#12101B] px-4 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
            />
          </div>

          <div className="text-xs text-slate-400">
            Language: <strong className="text-cyan-300">{getLanguageMeta(language).name}</strong>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            {activeProject && (
              <button
                type="button"
                disabled={saving}
                onClick={() => onUpdateExisting(activeProject._id, projectName.trim() || activeProject.projectName)}
                className="rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-4 py-2 text-xs font-bold text-cyan-300 hover:bg-cyan-500/25"
              >
                Update "{activeProject.projectName}"
              </button>
            )}
            <button
              type="submit"
              disabled={saving || !projectName.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-bold text-white hover:bg-violet-500 disabled:opacity-50"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {activeProject && projectName.trim() === activeProject.projectName
                ? 'Update Project'
                : 'Save as New Project'}
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-2.5 max-h-72 overflow-y-auto">
          {savedProjects.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">No saved projects found.</p>
          ) : (
            savedProjects.map((proj) => (
              <div
                key={proj._id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#12101B] p-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">{proj.projectName}</p>
                  <p className="text-xs text-slate-400">
                    {getLanguageMeta(proj.language).name} &bull;{' '}
                    {new Date(proj.updatedAt).toLocaleDateString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onLoadProject(proj)}
                  className="shrink-0 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-violet-500"
                >
                  Load
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </Modal>
  );
}
