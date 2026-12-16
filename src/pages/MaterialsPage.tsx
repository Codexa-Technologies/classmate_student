import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, FileText, Film, Download, Eye, X,
  BookOpen, FileCheck, ClipboardList, ScrollText,
  PenLine, Video, FolderOpen, SlidersHorizontal,
  Sparkles, ExternalLink,
} from 'lucide-react';
import { formatDate } from '../utils/helpers';
import { stagger, fadeUp, modalBackdrop, modalContent, scaleIn } from '../animations/variants';
import type { LearningMaterial, MaterialCategory, ClassItem } from '../types';

// ─── Category config ────────────────────────────────────────────────────────
interface CatConfig {
  label: MaterialCategory | 'All';
  icon: React.ElementType;
  color: string;
  bg: string;
}

const CATEGORIES: CatConfig[] = [
  { label: 'All',              icon: FolderOpen,    color: 'text-slate-600',   bg: 'bg-slate-100' },
  { label: 'Lecture Notes',    icon: BookOpen,      color: 'text-blue-600',    bg: 'bg-blue-50' },
  { label: 'Tutorial Sheets',  icon: PenLine,       color: 'text-violet-600',  bg: 'bg-violet-50' },
  { label: 'Past Papers',      icon: ScrollText,    color: 'text-amber-600',   bg: 'bg-amber-50' },
  { label: 'Model Papers',     icon: ClipboardList, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  { label: 'Term Test Papers', icon: FileCheck,     color: 'text-orange-600',  bg: 'bg-orange-50' },
  { label: 'Answer Sheets',    icon: FileText,      color: 'text-teal-600',    bg: 'bg-teal-50' },
  { label: 'Marking Schemes',  icon: FileCheck,     color: 'text-rose-600',    bg: 'bg-rose-50' },
  { label: 'Video Lessons',    icon: Video,         color: 'text-purple-600',  bg: 'bg-purple-50' },
  { label: 'Other',            icon: FolderOpen,    color: 'text-slate-500',   bg: 'bg-slate-50' },
];

const FORMAT_STYLES: Record<string, { color: string; bg: string }> = {
  PDF:  { color: 'text-red-600',    bg: 'bg-red-50' },
  DOCX: { color: 'text-blue-600',   bg: 'bg-blue-50' },
  PPTX: { color: 'text-orange-600', bg: 'bg-orange-50' },
  MP4:  { color: 'text-purple-600', bg: 'bg-purple-50' },
  XLSX: { color: 'text-emerald-600',bg: 'bg-emerald-50' },
};

const SUBJECT_COLORS: Record<string, { color: string; bg: string }> = {
  Mathematics: { color: 'text-primary-600', bg: 'bg-primary-50' },
  Science:     { color: 'text-emerald-600', bg: 'bg-emerald-50' },
};

function formatSize(mb: number) {
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.round(mb * 1024)} KB`;
}

function getCatConfig(cat: MaterialCategory): CatConfig {
  return CATEGORIES.find(c => c.label === cat) ?? CATEGORIES[CATEGORIES.length - 1];
}

// ─── Resource Card ───────────────────────────────────────────────────────────
function MaterialCard({
  material,
  onPreview,
  onDownload,
}: {
  material: LearningMaterial;
  onPreview: (m: LearningMaterial) => void;
  onDownload: (m: LearningMaterial) => void;
}) {
  const cat    = getCatConfig(material.category);
  const fmt    = FORMAT_STYLES[material.format] ?? FORMAT_STYLES.PDF;
  const subCol = SUBJECT_COLORS[material.subject] ?? { color: 'text-slate-600', bg: 'bg-slate-50' };
  const CatIcon = cat.icon;
  const isVideo = material.format === 'MP4';

  return (
    <motion.div
      variants={fadeUp}
      whileHover={{ y: -4, boxShadow: '0 12px 32px -8px rgba(37,99,235,0.13)' }}
      className="card overflow-hidden flex flex-col group"
    >
      {/* Thumbnail area */}
      <div className={`relative h-28 flex items-center justify-center ${cat.bg} border-b border-slate-100`}>
        {isVideo ? (
          <div className="flex flex-col items-center gap-1.5">
            <div className="w-12 h-12 bg-purple-100 rounded-2xl flex items-center justify-center">
              <Film size={24} className="text-purple-600" />
            </div>
            <span className="text-xs font-semibold text-purple-600">Video Lesson</span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1.5">
            <div className={`w-12 h-12 ${fmt.bg} rounded-2xl flex items-center justify-center`}>
              <FileText size={24} className={fmt.color} />
            </div>
            <span className={`text-xs font-bold uppercase tracking-wider ${fmt.color}`}>{material.format}</span>
          </div>
        )}

        {/* New badge */}
        {material.isNew && (
          <div className="absolute top-2.5 right-2.5">
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="flex items-center gap-1 bg-primary-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow"
            >
              <Sparkles size={9} />
              NEW
            </motion.span>
          </div>
        )}

        {/* Category icon top-left */}
        <div className={`absolute top-2.5 left-2.5 w-7 h-7 ${cat.bg} rounded-lg flex items-center justify-center border border-white/60`}>
          <CatIcon size={13} className={cat.color} />
        </div>
      </div>

      {/* Body */}
      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-start gap-2 mb-2">
          <h3 className="text-sm font-bold text-text-primary leading-snug flex-1 line-clamp-2 group-hover:text-primary-600 transition-colors">
            {material.title}
          </h3>
        </div>

        <p className="text-xs text-text-muted leading-relaxed line-clamp-2 mb-3 flex-1">
          {material.description}
        </p>

        {/* Meta chips */}
        <div className="flex flex-wrap gap-1.5 mb-3">
          <span className={`badge ${subCol.bg} ${subCol.color}`}>{material.subject}</span>
          <span className={`badge ${cat.bg} ${cat.color}`}>{material.category}</span>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <div>
            <p className="text-[10px] text-text-muted">{formatDate(material.uploadedDate)}</p>
            <p className="text-[10px] text-text-muted">{formatSize(material.sizeMB)}</p>
          </div>
          <div className="flex gap-1.5">
            {!isVideo && material.previewUrl && (
              <motion.button
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.93 }}
                onClick={() => onPreview(material)}
                className="w-8 h-8 rounded-xl bg-primary-50 flex items-center justify-center text-primary-600 hover:bg-primary-600 hover:text-white transition-all"
                title="Preview"
              >
                <Eye size={14} />
              </motion.button>
            )}
            <motion.button
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.93 }}
              onClick={() => onDownload(material)}
              className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 hover:bg-emerald-600 hover:text-white transition-all"
              title="Download"
            >
              <Download size={14} />
            </motion.button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Preview Modal ────────────────────────────────────────────────────────────
function PreviewModal({
  material,
  onClose,
  onDownload,
}: {
  material: LearningMaterial | null;
  onClose: () => void;
  onDownload: (m: LearningMaterial) => void;
}) {
  if (!material) return null;
  const cat    = getCatConfig(material.category);
  const CatIcon = cat.icon;

  return (
    <AnimatePresence>
      {material && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          variants={modalBackdrop}
          initial="hidden"
          animate="show"
          exit="exit"
        >
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            className="relative bg-white rounded-xl3 shadow-modal w-full max-w-3xl max-h-[90vh] flex flex-col"
            variants={modalContent}
            initial="hidden"
            animate="show"
            exit="exit"
          >
            {/* Header */}
            <div className="flex items-start justify-between px-5 py-4 border-b border-slate-100 flex-shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-9 h-9 ${cat.bg} rounded-xl flex items-center justify-center flex-shrink-0`}>
                  <CatIcon size={17} className={cat.color} />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-text-primary text-sm leading-snug line-clamp-1">{material.title}</p>
                  <p className="text-xs text-text-muted mt-0.5">{material.subject} · {material.category} · {formatSize(material.sizeMB)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => onDownload(material)}
                  className="flex items-center gap-1.5 text-xs font-semibold bg-primary-600 text-white px-3 py-1.5 rounded-xl hover:bg-primary-700 transition-colors"
                >
                  <Download size={13} />
                  Download
                </motion.button>
                {material.previewUrl && (
                  <motion.a
                    href={material.previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="flex items-center gap-1.5 text-xs font-semibold border border-slate-200 text-text-secondary px-3 py-1.5 rounded-xl hover:bg-slate-50 transition-colors"
                  >
                    <ExternalLink size={13} />
                    Open
                  </motion.a>
                )}
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={onClose}
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-text-muted hover:bg-slate-100 hover:text-text-primary transition-colors"
                >
                  <X size={16} />
                </motion.button>
              </div>
            </div>

            {/* Demo notice */}
            <div className="mx-5 mt-3 flex-shrink-0 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2 flex items-center gap-2">
              <Sparkles size={13} className="text-amber-600 flex-shrink-0" />
              <p className="text-xs text-amber-700 font-medium">
                Demo preview — this is a sample PDF. Real teacher-uploaded files will appear here.
              </p>
            </div>

            {/* PDF iframe */}
            <div className="flex-1 mx-5 my-3 rounded-xl overflow-hidden border border-slate-200 min-h-0">
              {material.previewUrl ? (
                <iframe
                  src={material.previewUrl}
                  className="w-full h-full min-h-[400px]"
                  title={material.title}
                />
              ) : (
                <div className="flex flex-col items-center justify-center h-64 text-center p-6">
                  <Film size={36} className="text-purple-400 mb-3" />
                  <p className="font-semibold text-text-primary">Video Preview Unavailable</p>
                  <p className="text-sm text-text-muted mt-1">Video lessons will be streamed directly in a future update.</p>
                </div>
              )}
            </div>

            {/* Description */}
            <div className="px-5 pb-4 flex-shrink-0">
              <p className="text-xs text-text-muted leading-relaxed">{material.description}</p>
              <p className="text-xs text-text-muted mt-1">Uploaded by <strong className="text-text-secondary">{material.uploadedBy}</strong> on {formatDate(material.uploadedDate)}</p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ─── Download Toast ───────────────────────────────────────────────────────────
function DownloadToast({ title, onDone }: { title: string; onDone: () => void }) {
  return (
    <motion.div
      variants={scaleIn}
      initial="hidden"
      animate="show"
      exit="exit"
      onAnimationComplete={() => setTimeout(onDone, 2200)}
      className="fixed bottom-6 right-6 z-50 bg-emerald-600 text-white rounded-xl shadow-modal px-4 py-3 flex items-center gap-3 max-w-xs"
    >
      <Download size={16} className="flex-shrink-0" />
      <div className="min-w-0">
        <p className="text-xs font-bold">Download Started</p>
        <p className="text-xs text-emerald-100 truncate">{title}</p>
      </div>
    </motion.div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
interface MaterialsPageProps {
  materials: LearningMaterial[];
  classes: ClassItem[];
}

type SortKey = 'newest' | 'oldest' | 'name' | 'size';

export default function MaterialsPage({ materials, classes }: MaterialsPageProps) {
  const [search,      setSearch]      = useState('');
  const [catFilter,   setCatFilter]   = useState<MaterialCategory | 'All'>('All');
  const [subFilter,   setSubFilter]   = useState<string>('All');
  const [sortKey,     setSortKey]     = useState<SortKey>('newest');
  const [preview,     setPreview]     = useState<LearningMaterial | null>(null);
  const [toast,       setToast]       = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  // Only show materials for enrolled classes
  const enrolledIds = new Set(classes.map(c => c.id));
  const accessible  = materials.filter(m => enrolledIds.has(m.classId));

  const filtered = useMemo(() => {
    let list = [...accessible];
    if (search)              list = list.filter(m => m.title.toLowerCase().includes(search.toLowerCase()) || m.description.toLowerCase().includes(search.toLowerCase()));
    if (catFilter !== 'All') list = list.filter(m => m.category === catFilter);
    if (subFilter !== 'All') list = list.filter(m => m.subject === subFilter);
    switch (sortKey) {
      case 'newest': list.sort((a, b) => new Date(b.uploadedDate).getTime() - new Date(a.uploadedDate).getTime()); break;
      case 'oldest': list.sort((a, b) => new Date(a.uploadedDate).getTime() - new Date(b.uploadedDate).getTime()); break;
      case 'name':   list.sort((a, b) => a.title.localeCompare(b.title)); break;
      case 'size':   list.sort((a, b) => b.sizeMB - a.sizeMB); break;
    }
    return list;
  }, [accessible, search, catFilter, subFilter, sortKey]);

  const recentlyUploaded = [...accessible]
    .sort((a, b) => new Date(b.uploadedDate).getTime() - new Date(a.uploadedDate).getTime())
    .slice(0, 4);

  const newCount = accessible.filter(m => m.isNew).length;

  const subjects = ['All', ...Array.from(new Set(accessible.map(m => m.subject)))];

  // Category counts
  const catCounts = useMemo(() => {
    const map: Record<string, number> = { All: accessible.length };
    accessible.forEach(m => { map[m.category] = (map[m.category] ?? 0) + 1; });
    return map;
  }, [accessible]);

  const handleDownload = (m: LearningMaterial) => {
    setToast(m.title);
    if (m.downloadUrl) {
      const a = document.createElement('a');
      a.href = m.downloadUrl;
      a.download = m.title;
      a.target = '_blank';
      a.click();
    }
  };

  return (
    <div className="max-w-6xl space-y-6">
      {/* Hero stats */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="bg-navy rounded-xl3 p-6 relative overflow-hidden"
      >
        <div className="absolute -top-10 -right-10 w-48 h-48 bg-primary-600/10 rounded-full" />
        <div className="absolute bottom-0 right-24 w-28 h-28 bg-purple/10 rounded-full" />
        <div className="relative">
          <div className="flex items-center gap-2 mb-2">
            <BookOpen size={18} className="text-blue-300" />
            <p className="text-blue-300/80 text-sm font-medium">Learning Materials</p>
          </div>
          <h2 className="text-2xl font-bold text-white mb-1">Study Resource Library</h2>
          <p className="text-blue-300/70 text-sm mb-4">Access notes, papers and resources uploaded by your teacher.</p>
          <div className="flex flex-wrap gap-3">
            {[
              { label: 'Total Resources', value: accessible.length },
              { label: 'New This Week',   value: newCount },
              { label: 'Subjects',        value: subjects.length - 1 },
              { label: 'Categories',      value: new Set(accessible.map(m => m.category)).size },
            ].map(({ label, value }) => (
              <div key={label} className="bg-white/8 border border-white/10 rounded-xl px-4 py-2">
                <p className="text-blue-400/70 text-[10px] font-medium uppercase tracking-wider">{label}</p>
                <p className="text-white font-bold text-lg leading-none mt-0.5">{value}</p>
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Recently uploaded */}
      <motion.div variants={fadeUp} initial="hidden" animate="show" transition={{ delay: 0.05 }}>
        <div className="flex items-center gap-2 mb-3">
          <Sparkles size={15} className="text-primary-600" />
          <p className="section-title">Recently Uploaded</p>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {recentlyUploaded.map((m, i) => {
            const cat = getCatConfig(m.category);
            const CatIcon = cat.icon;
            const subCol = SUBJECT_COLORS[m.subject] ?? { color: 'text-slate-600', bg: 'bg-slate-50' };
            return (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 + i * 0.06 }}
                whileHover={{ y: -2 }}
                onClick={() => m.previewUrl ? setPreview(m) : handleDownload(m)}
                className="card p-3.5 cursor-pointer hover:border-primary-200 transition-all"
              >
                <div className="flex items-center gap-2.5 mb-2">
                  <div className={`w-8 h-8 ${cat.bg} rounded-xl flex items-center justify-center flex-shrink-0`}>
                    <CatIcon size={15} className={cat.color} />
                  </div>
                  {m.isNew && (
                    <span className="badge bg-primary-50 text-primary-600 text-[9px]">
                      <Sparkles size={8} /> NEW
                    </span>
                  )}
                </div>
                <p className="text-xs font-semibold text-text-primary line-clamp-2 leading-snug mb-1.5">{m.title}</p>
                <span className={`badge text-[10px] ${subCol.bg} ${subCol.color}`}>{m.subject}</span>
              </motion.div>
            );
          })}
        </div>
      </motion.div>

      {/* Search + filter bar */}
      <motion.div variants={fadeUp} initial="hidden" animate="show" transition={{ delay: 0.1 }} className="card p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              className="input pl-9 py-2.5"
              placeholder="Search resources by title or description…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          {/* Subject filter */}
          <select
            value={subFilter}
            onChange={e => setSubFilter(e.target.value)}
            className="input py-2.5 sm:w-44"
          >
            {subjects.map(s => <option key={s} value={s}>{s === 'All' ? 'All Subjects' : s}</option>)}
          </select>
          {/* Sort */}
          <select
            value={sortKey}
            onChange={e => setSortKey(e.target.value as SortKey)}
            className="input py-2.5 sm:w-40"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="name">Name A–Z</option>
            <option value="size">Largest First</option>
          </select>
          {/* Filter toggle (mobile) */}
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowFilters(v => !v)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all sm:hidden ${showFilters ? 'bg-primary-600 text-white border-primary-600' : 'border-slate-200 text-text-secondary'}`}
          >
            <SlidersHorizontal size={15} />
            Filters
          </motion.button>
        </div>
      </motion.div>

      {/* Category tabs */}
      <motion.div variants={fadeUp} initial="hidden" animate="show" transition={{ delay: 0.12 }}>
        <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
          {CATEGORIES.map(({ label, icon: Icon, color, bg }) => {
            const count = catCounts[label] ?? 0;
            const active = catFilter === label;
            return (
              <motion.button
                key={label}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setCatFilter(label as MaterialCategory | 'All')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border flex-shrink-0 ${
                  active
                    ? 'bg-primary-600 text-white border-primary-600 shadow-sm'
                    : `${bg} ${color} border-transparent hover:border-slate-200`
                }`}
              >
                <Icon size={13} />
                {label}
                {count > 0 && (
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${active ? 'bg-white/20 text-white' : 'bg-white/80 text-text-secondary'}`}>
                    {count}
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>
      </motion.div>

      {/* Results count */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-text-muted">
          Showing <span className="font-semibold text-text-primary">{filtered.length}</span> resource{filtered.length !== 1 ? 's' : ''}
          {catFilter !== 'All' && <span> in <span className="font-semibold text-text-primary">{catFilter}</span></span>}
          {subFilter !== 'All' && <span> for <span className="font-semibold text-text-primary">{subFilter}</span></span>}
        </p>
        {(search || catFilter !== 'All' || subFilter !== 'All') && (
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => { setSearch(''); setCatFilter('All'); setSubFilter('All'); }}
            className="text-xs text-primary-600 font-semibold hover:underline flex items-center gap-1"
          >
            <X size={12} /> Clear filters
          </motion.button>
        )}
      </div>

      {/* Grid */}
      {filtered.length > 0 ? (
        <motion.div
          variants={stagger(0.05)}
          initial="hidden"
          animate="show"
          className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
        >
          {filtered.map(m => (
            <MaterialCard
              key={m.id}
              material={m}
              onPreview={setPreview}
              onDownload={handleDownload}
            />
          ))}
        </motion.div>
      ) : (
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="show"
          className="card p-14 flex flex-col items-center text-center"
        >
          <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mb-4">
            <FolderOpen size={28} className="text-slate-400" />
          </div>
          <p className="font-bold text-text-primary text-base mb-1">No resources found</p>
          <p className="text-sm text-text-muted max-w-xs">
            {search ? `No results for "${search}". Try a different search term.` : 'No materials available in this category yet.'}
          </p>
          {(search || catFilter !== 'All') && (
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => { setSearch(''); setCatFilter('All'); setSubFilter('All'); }}
              className="mt-4 btn-primary py-2 px-5 text-xs"
            >
              Clear filters
            </motion.button>
          )}
        </motion.div>
      )}

      {/* Preview Modal */}
      <PreviewModal
        material={preview}
        onClose={() => setPreview(null)}
        onDownload={handleDownload}
      />

      {/* Download toast */}
      <AnimatePresence>
        {toast && (
          <DownloadToast title={toast} onDone={() => setToast(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
