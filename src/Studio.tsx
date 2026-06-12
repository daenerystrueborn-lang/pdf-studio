import { useState, useEffect, useRef, useCallback } from 'react';
import { Plus, Trash2, Download, FileText, Image as ImageIcon, Type, Layout, Settings2, ChevronDown, Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight, AlignJustify, Upload, X, MoveUp, MoveDown, Copy } from 'lucide-react';
import type { StudioDoc, Page, PageSize, Orientation, BorderStyle, TextAlign } from './types';
import { DEFAULT_PAGE, PAGE_DIMENSIONS } from './types';
import { FONTS, loadGoogleFont, getFontByName } from './lib/fonts';
import { saveDoc, loadDoc } from './lib/storage';
import { generateAndDownloadPDF } from './lib/pdf';

function makeId() {
  return Math.random().toString(36).slice(2, 10);
}

function makePage(label: string, isCover = false): Page {
  return { ...DEFAULT_PAGE, id: makeId(), label, isCover, images: [] };
}

function makeDefaultDoc(): StudioDoc {
  return {
    id: makeId(),
    settings: { title: 'My Document', pageSize: 'A4', orientation: 'portrait' },
    pages: [makePage('Page 1')],
  };
}

// ─── Colour swatch ───────────────────────────────────────────────────────────
function ColorPicker({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs text-muted-foreground">{label}</span>
      <div className="flex items-center gap-1.5">
        <div className="w-6 h-6 rounded border border-border overflow-hidden cursor-pointer relative">
          <input type="color" value={value} onChange={e => onChange(e.target.value)}
            className="absolute inset-0 w-8 h-8 -translate-x-1 -translate-y-1 cursor-pointer opacity-0" />
          <div className="w-full h-full" style={{ background: value }} />
        </div>
        <input value={value} onChange={e => onChange(e.target.value)}
          className="w-20 text-xs bg-background border border-border rounded px-1.5 py-0.5 font-mono" />
      </div>
    </div>
  );
}

// ─── Slider row ──────────────────────────────────────────────────────────────
function SliderRow({ label, value, min, max, step, unit, onChange }: {
  label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="flex justify-between mb-1">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="text-xs font-mono text-foreground">{value}{unit ?? ''}</span>
      </div>
      <input type="range" min={min} max={max} step={step ?? 1} value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full h-1.5 accent-primary rounded-full cursor-pointer" />
    </div>
  );
}

// ─── Section ─────────────────────────────────────────────────────────────────
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="border-b border-border last:border-0">
      <button onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-secondary/50 transition-colors">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</span>
        <ChevronDown size={13} className={`text-muted-foreground transition-transform ${open ? '' : '-rotate-90'}`} />
      </button>
      {open && <div className="px-4 pb-4 pt-1 flex flex-col gap-3">{children}</div>}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function Studio() {
  const [doc, setDoc] = useState<StudioDoc>(makeDefaultDoc);
  const [selectedId, setSelectedId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'text' | 'page' | 'images' | 'document'>('text');
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved');
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load from localStorage on mount
  useEffect(() => {
    const saved = loadDoc();
    if (saved && saved.pages?.length) {
      setDoc(saved);
      setSelectedId(saved.pages[0].id);
    } else {
      const d = makeDefaultDoc();
      setDoc(d);
      setSelectedId(d.pages[0].id);
    }
  }, []);

  // Load Google Fonts for all pages
  useEffect(() => {
    doc.pages.forEach(p => {
      const f = getFontByName(p.fontFamily);
      if (f) loadGoogleFont(f);
    });
  }, [doc.pages]);

  // Auto-save with debounce
  useEffect(() => {
    setSaveStatus('unsaved');
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveDoc(doc);
      setSaveStatus('saved');
    }, 800);
    return () => { if (saveTimer.current) clearTimeout(saveTimer.current); };
  }, [doc]);

  const selectedPage = doc.pages.find(p => p.id === selectedId) ?? doc.pages[0];

  const updateDoc = useCallback((fn: (d: StudioDoc) => StudioDoc) => setDoc(fn), []);

  const updatePage = useCallback((id: string, patch: Partial<Page>) => {
    setDoc(d => ({ ...d, pages: d.pages.map(p => p.id === id ? { ...p, ...patch } : p) }));
  }, []);

  const addPage = () => {
    const label = `Page ${doc.pages.filter(p => !p.isCover).length + 1}`;
    const np = makePage(label);
    // Inherit current page style
    if (selectedPage) {
      Object.assign(np, {
        bgColor: selectedPage.bgColor,
        borderColor: selectedPage.borderColor,
        borderWidth: selectedPage.borderWidth,
        borderStyle: selectedPage.borderStyle,
        fontFamily: selectedPage.fontFamily,
        fontSize: selectedPage.fontSize,
        textColor: selectedPage.textColor,
        textAlign: selectedPage.textAlign,
        lineHeight: selectedPage.lineHeight,
        marginTop: selectedPage.marginTop,
        marginBottom: selectedPage.marginBottom,
        marginLeft: selectedPage.marginLeft,
        marginRight: selectedPage.marginRight,
      });
    }
    setDoc(d => ({ ...d, pages: [...d.pages, np] }));
    setSelectedId(np.id);
  };

  const addCoverPage = () => {
    if (doc.pages.some(p => p.isCover)) return;
    const cp = makePage('Cover', true);
    if (selectedPage) cp.fontFamily = selectedPage.fontFamily;
    setDoc(d => ({ ...d, pages: [cp, ...d.pages] }));
    setSelectedId(cp.id);
  };

  const deletePage = (id: string) => {
    if (doc.pages.length <= 1) return;
    const idx = doc.pages.findIndex(p => p.id === id);
    setDoc(d => ({ ...d, pages: d.pages.filter(p => p.id !== id) }));
    setSelectedId(doc.pages[idx === 0 ? 1 : idx - 1]?.id ?? doc.pages[0].id);
  };

  const duplicatePage = (id: string) => {
    const src = doc.pages.find(p => p.id === id);
    if (!src) return;
    const dup = { ...src, id: makeId(), label: src.label + ' (copy)', isCover: false, images: src.images.map(i => ({ ...i, id: makeId() })) };
    const idx = doc.pages.findIndex(p => p.id === id);
    setDoc(d => {
      const pages = [...d.pages];
      pages.splice(idx + 1, 0, dup);
      return { ...d, pages };
    });
    setSelectedId(dup.id);
  };

  const movePage = (id: string, dir: -1 | 1) => {
    const idx = doc.pages.findIndex(p => p.id === id);
    const to = idx + dir;
    if (to < 0 || to >= doc.pages.length) return;
    setDoc(d => {
      const pages = [...d.pages];
      [pages[idx], pages[to]] = [pages[to], pages[idx]];
      return { ...d, pages };
    });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedPage) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const src = ev.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const maxW = 200;
        const ratio = img.naturalWidth > 0 ? img.naturalHeight / img.naturalWidth : 1;
        const imgEl = { id: makeId(), src, name: file.name, width: maxW, height: Math.round(maxW * ratio), x: 50, y: 50 };
        updatePage(selectedPage.id, { images: [...selectedPage.images, imgEl] });
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handlePDF = () => generateAndDownloadPDF(doc);

  const pageDim = PAGE_DIMENSIONS[doc.settings.pageSize];
  const isLandscape = doc.settings.orientation === 'landscape';
  const canvasW = isLandscape ? pageDim.h : pageDim.w;
  const canvasH = isLandscape ? pageDim.w : pageDim.h;

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      {/* Top bar */}
      <header className="h-12 flex items-center px-4 gap-3 bg-card border-b border-border flex-shrink-0 z-10">
        <div className="flex items-center gap-2 text-primary">
          <FileText size={18} />
          <span className="font-semibold text-sm">PDF Studio</span>
        </div>
        <div className="w-px h-5 bg-border" />
        <input
          value={doc.settings.title}
          onChange={e => updateDoc(d => ({ ...d, settings: { ...d.settings, title: e.target.value } }))}
          className="text-sm font-medium bg-transparent border-none outline-none flex-1 max-w-64 text-foreground placeholder:text-muted-foreground"
          placeholder="Document title..."
        />
        <span className={`text-xs ml-auto ${saveStatus === 'saved' ? 'text-muted-foreground' : 'text-amber-500'}`}>
          {saveStatus === 'saved' ? '✓ Saved' : saveStatus === 'saving' ? 'Saving…' : '● Unsaved'}
        </span>
        <button onClick={handlePDF}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 active:scale-95 transition-all">
          <Download size={14} />
          Export PDF
        </button>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Left: Pages list */}
        <aside className="w-48 flex-shrink-0 bg-sidebar flex flex-col border-r border-sidebar-border">
          <div className="p-3 border-b border-sidebar-border">
            <span className="text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/60">Pages</span>
          </div>
          <div className="flex-1 overflow-y-auto py-2 px-2 flex flex-col gap-1">
            {doc.pages.map((page, i) => {
              const dim = PAGE_DIMENSIONS[doc.settings.pageSize];
              const lW = isLandscape ? dim.h : dim.w;
              const lH = isLandscape ? dim.w : dim.h;
              const scale = 120 / lW;
              return (
                <div key={page.id} onClick={() => setSelectedId(page.id)}
                  className={`group relative rounded-lg overflow-hidden cursor-pointer border-2 transition-all ${selectedId === page.id ? 'border-primary' : 'border-transparent hover:border-sidebar-accent'}`}>
                  {/* Thumbnail */}
                  <div className="relative overflow-hidden rounded" style={{ height: Math.round(lH * scale), background: page.bgColor || '#fff' }}>
                    {page.borderWidth > 0 && (
                      <div className="absolute inset-1 rounded" style={{
                        border: `${Math.max(1, page.borderWidth * scale)}px ${page.borderStyle} ${page.borderColor}`
                      }} />
                    )}
                    {page.isCover ? (
                      <div className="absolute inset-0 flex flex-col items-center justify-center p-2">
                        <p className="text-center font-bold leading-tight" style={{ fontSize: 7, color: page.textColor, fontFamily: page.fontFamily }}>
                          {page.coverTitle || 'Cover'}
                        </p>
                      </div>
                    ) : (
                      <div className="absolute p-1" style={{ top: page.marginTop * scale, left: page.marginLeft * scale, right: page.marginRight * scale }}>
                        <p className="leading-tight line-clamp-6" style={{ fontSize: 4, color: page.textColor, fontFamily: page.fontFamily }}>
                          {page.content || ''}
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="px-2 py-1 flex items-center justify-between">
                    <span className="text-xs text-sidebar-foreground/70 truncate">{page.label}</span>
                    <span className="text-xs text-sidebar-foreground/40">{i + 1}</span>
                  </div>
                  {/* Hover actions */}
                  <div className="absolute top-1 right-1 hidden group-hover:flex gap-0.5">
                    <button onClick={e => { e.stopPropagation(); movePage(page.id, -1); }} className="p-0.5 rounded bg-black/40 text-white hover:bg-black/60"><MoveUp size={9} /></button>
                    <button onClick={e => { e.stopPropagation(); movePage(page.id, 1); }} className="p-0.5 rounded bg-black/40 text-white hover:bg-black/60"><MoveDown size={9} /></button>
                    <button onClick={e => { e.stopPropagation(); duplicatePage(page.id); }} className="p-0.5 rounded bg-black/40 text-white hover:bg-black/60"><Copy size={9} /></button>
                    <button onClick={e => { e.stopPropagation(); deletePage(page.id); }} className="p-0.5 rounded bg-red-500/70 text-white hover:bg-red-500"><Trash2 size={9} /></button>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="p-2 border-t border-sidebar-border flex flex-col gap-1.5">
            {!doc.pages.some(p => p.isCover) && (
              <button onClick={addCoverPage}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-md border border-dashed border-sidebar-border text-sidebar-foreground/60 text-xs hover:border-primary hover:text-primary transition-colors">
                <Plus size={11} /> Add Cover
              </button>
            )}
            <button onClick={addPage}
              className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-md border border-dashed border-sidebar-border text-sidebar-foreground/60 text-xs hover:border-primary hover:text-primary transition-colors">
              <Plus size={11} /> Add Page
            </button>
          </div>
        </aside>

        {/* Centre: canvas */}
        <main className="flex-1 min-w-0 overflow-auto bg-[#2a2a3e] flex flex-col items-center py-8 px-6 gap-4">
          {selectedPage && (
            <div
              className="page-canvas relative shadow-2xl"
              style={{
                width: canvasW,
                height: canvasH,
                background: selectedPage.bgColor || '#fff',
                border: selectedPage.borderWidth > 0
                  ? `${selectedPage.borderWidth}px ${selectedPage.borderStyle} ${selectedPage.borderColor}`
                  : 'none',
                borderRadius: selectedPage.borderRadius ? `${selectedPage.borderRadius}px` : 0,
                flexShrink: 0,
              }}
            >
              {selectedPage.isCover ? (
                /* Cover editor */
                <div className="absolute inset-0 flex flex-col items-center justify-center"
                  style={{ padding: `${selectedPage.marginTop}px ${selectedPage.marginRight}px ${selectedPage.marginBottom}px ${selectedPage.marginLeft}px` }}>
                  <div
                    contentEditable suppressContentEditableWarning
                    onBlur={e => updatePage(selectedPage.id, { coverTitle: e.currentTarget.textContent || '' })}
                    className="text-center font-bold outline-none w-full mb-3 border-b-2 border-transparent hover:border-primary/30 focus:border-primary/50 transition-colors"
                    style={{ fontFamily: selectedPage.fontFamily, fontSize: selectedPage.fontSize * 2.2, color: selectedPage.textColor, lineHeight: selectedPage.lineHeight }}
                    data-placeholder="Cover Title"
                  >
                    {selectedPage.coverTitle || 'Document Title'}
                  </div>
                  <div
                    contentEditable suppressContentEditableWarning
                    onBlur={e => updatePage(selectedPage.id, { coverSubtitle: e.currentTarget.textContent || '' })}
                    className="text-center outline-none w-full mb-6 border-b border-transparent hover:border-primary/30 focus:border-primary/50 transition-colors"
                    style={{ fontFamily: selectedPage.fontFamily, fontSize: selectedPage.fontSize * 1.2, color: selectedPage.textColor, lineHeight: selectedPage.lineHeight }}
                  >
                    {selectedPage.coverSubtitle || 'Subtitle'}
                  </div>
                  {selectedPage.images[0] && (
                    <div className="relative group mb-6">
                      <img src={selectedPage.images[0].src} alt="" className="max-w-full max-h-64 object-contain" />
                      <button onClick={() => updatePage(selectedPage.id, { images: [] })}
                        className="absolute top-1 right-1 hidden group-hover:flex p-1 rounded-full bg-black/50 text-white"><X size={10} /></button>
                    </div>
                  )}
                  <div
                    contentEditable suppressContentEditableWarning
                    onBlur={e => updatePage(selectedPage.id, { coverAuthor: e.currentTarget.textContent || '' })}
                    className="text-center outline-none mt-auto border-b border-transparent hover:border-primary/30 focus:border-primary/50 transition-colors italic"
                    style={{ fontFamily: selectedPage.fontFamily, fontSize: selectedPage.fontSize, color: selectedPage.textColor }}
                  >
                    {selectedPage.coverAuthor || 'Author name'}
                  </div>
                </div>
              ) : (
                /* Content page */
                <div className="absolute inset-0 overflow-hidden">
                  <textarea
                    value={selectedPage.content}
                    onChange={e => updatePage(selectedPage.id, { content: e.target.value })}
                    placeholder="Start typing your content here..."
                    className="absolute inset-0 w-full h-full resize-none bg-transparent outline-none border-none"
                    style={{
                      padding: `${selectedPage.marginTop}px ${selectedPage.marginRight}px ${selectedPage.marginBottom}px ${selectedPage.marginLeft}px`,
                      fontFamily: selectedPage.fontFamily,
                      fontSize: selectedPage.fontSize,
                      color: selectedPage.textColor,
                      textAlign: selectedPage.textAlign,
                      lineHeight: selectedPage.lineHeight,
                      letterSpacing: selectedPage.letterSpacing ? `${selectedPage.letterSpacing}px` : 'normal',
                      fontWeight: selectedPage.bold ? 'bold' : 'normal',
                      fontStyle: selectedPage.italic ? 'italic' : 'normal',
                      textDecoration: selectedPage.underline ? 'underline' : 'none',
                    }}
                  />
                </div>
              )}

              {/* Images overlay (for content pages) */}
              {!selectedPage.isCover && selectedPage.images.map(img => (
                <div key={img.id} className="absolute group"
                  style={{ left: img.x, top: img.y, width: img.width, height: img.height }}>
                  <img src={img.src} alt={img.name} className="w-full h-full object-contain" />
                  <div className="absolute inset-0 hidden group-hover:flex items-start justify-end p-0.5 gap-0.5">
                    <button onClick={() => updatePage(selectedPage.id, { images: selectedPage.images.filter(i => i.id !== img.id) })}
                      className="p-0.5 rounded bg-red-500/80 text-white"><X size={10} /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>

        {/* Right: Style panel */}
        <aside className="w-64 flex-shrink-0 flex flex-col bg-card border-l border-border overflow-y-auto">
          {/* Tabs */}
          <div className="flex border-b border-border flex-shrink-0">
            {(['text', 'page', 'images', 'document'] as const).map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className={`flex-1 py-2.5 text-xs font-medium transition-colors ${activeTab === tab ? 'border-b-2 border-primary text-primary' : 'text-muted-foreground hover:text-foreground'}`}>
                {tab === 'text' ? <Type size={13} className="mx-auto" /> : tab === 'page' ? <Layout size={13} className="mx-auto" /> : tab === 'images' ? <ImageIcon size={13} className="mx-auto" /> : <Settings2 size={13} className="mx-auto" />}
                <span className="block mt-0.5 capitalize">{tab}</span>
              </button>
            ))}
          </div>

          {selectedPage && activeTab === 'text' && (
            <div className="flex-1 overflow-y-auto">
              <Section title="Font">
                <div>
                  <span className="text-xs text-muted-foreground block mb-1.5">Family</span>
                  <select value={selectedPage.fontFamily}
                    onChange={e => {
                      const f = getFontByName(e.target.value);
                      if (f) loadGoogleFont(f);
                      updatePage(selectedPage.id, { fontFamily: e.target.value });
                    }}
                    className="w-full text-xs bg-background border border-border rounded px-2 py-1.5 outline-none focus:ring-1 focus:ring-primary">
                    {(['sans-serif', 'serif', 'display', 'monospace'] as const).map(cat => (
                      <optgroup key={cat} label={cat.charAt(0).toUpperCase() + cat.slice(1)}>
                        {FONTS.filter(f => f.category === cat).map(f => (
                          <option key={f.name} value={f.name}>{f.name}</option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
                <SliderRow label="Size" value={selectedPage.fontSize} min={8} max={72} onChange={v => updatePage(selectedPage.id, { fontSize: v })} unit="px" />
                <SliderRow label="Line Height" value={selectedPage.lineHeight} min={1} max={3} step={0.05}
                  onChange={v => updatePage(selectedPage.id, { lineHeight: v })} />
                <SliderRow label="Letter Spacing" value={selectedPage.letterSpacing} min={-2} max={10} step={0.5}
                  onChange={v => updatePage(selectedPage.id, { letterSpacing: v })} unit="px" />
              </Section>

              <Section title="Style">
                <div className="flex gap-1.5">
                  {([['bold', 'B', <Bold size={13} />], ['italic', 'I', <Italic size={13} />], ['underline', 'U', <Underline size={13} />]] as const).map(([k, , icon]) => (
                    <button key={k} onClick={() => updatePage(selectedPage.id, { [k]: !selectedPage[k as keyof Page] } as Partial<Page>)}
                      className={`flex-1 flex items-center justify-center py-1.5 rounded border transition-colors ${selectedPage[k as keyof Page] ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:bg-secondary'}`}>
                      {icon}
                    </button>
                  ))}
                </div>
                <div className="flex gap-1">
                  {([['left', <AlignLeft size={13} />], ['center', <AlignCenter size={13} />], ['right', <AlignRight size={13} />], ['justify', <AlignJustify size={13} />]] as const).map(([v, icon]) => (
                    <button key={v} onClick={() => updatePage(selectedPage.id, { textAlign: v as TextAlign })}
                      className={`flex-1 flex items-center justify-center py-1.5 rounded border transition-colors ${selectedPage.textAlign === v ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:bg-secondary'}`}>
                      {icon}
                    </button>
                  ))}
                </div>
                <ColorPicker label="Text color" value={selectedPage.textColor}
                  onChange={v => updatePage(selectedPage.id, { textColor: v })} />
              </Section>

              <Section title="Margins">
                {(['marginTop', 'marginBottom', 'marginLeft', 'marginRight'] as const).map(k => (
                  <SliderRow key={k} label={k.replace('margin', '')} value={selectedPage[k]} min={0} max={200}
                    onChange={v => updatePage(selectedPage.id, { [k]: v })} unit="px" />
                ))}
              </Section>

              {selectedPage.isCover && (
                <Section title="Cover Text">
                  <div>
                    <span className="text-xs text-muted-foreground block mb-1">Title</span>
                    <input value={selectedPage.coverTitle}
                      onChange={e => updatePage(selectedPage.id, { coverTitle: e.target.value })}
                      className="w-full text-xs bg-background border border-border rounded px-2 py-1.5 outline-none focus:ring-1 focus:ring-primary" />
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground block mb-1">Subtitle</span>
                    <input value={selectedPage.coverSubtitle}
                      onChange={e => updatePage(selectedPage.id, { coverSubtitle: e.target.value })}
                      className="w-full text-xs bg-background border border-border rounded px-2 py-1.5 outline-none focus:ring-1 focus:ring-primary" />
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground block mb-1">Author</span>
                    <input value={selectedPage.coverAuthor}
                      onChange={e => updatePage(selectedPage.id, { coverAuthor: e.target.value })}
                      className="w-full text-xs bg-background border border-border rounded px-2 py-1.5 outline-none focus:ring-1 focus:ring-primary" />
                  </div>
                </Section>
              )}
            </div>
          )}

          {selectedPage && activeTab === 'page' && (
            <div className="flex-1 overflow-y-auto">
              <Section title="Background">
                <ColorPicker label="Colour" value={selectedPage.bgColor}
                  onChange={v => updatePage(selectedPage.id, { bgColor: v })} />
                <div className="grid grid-cols-5 gap-1">
                  {['#ffffff', '#f8f8f0', '#fff8f0', '#f0f8ff', '#f5f0ff', '#fff0f5', '#1a1a2e', '#0f0f0f', '#2d1b69', '#1a2e1a'].map(c => (
                    <button key={c} onClick={() => updatePage(selectedPage.id, { bgColor: c })}
                      className="w-full aspect-square rounded border-2 transition-all hover:scale-110"
                      style={{ background: c, borderColor: selectedPage.bgColor === c ? 'hsl(var(--primary))' : 'transparent' }} />
                  ))}
                </div>
              </Section>

              <Section title="Border">
                <div>
                  <span className="text-xs text-muted-foreground block mb-1.5">Style</span>
                  <select value={selectedPage.borderStyle}
                    onChange={e => updatePage(selectedPage.id, { borderStyle: e.target.value as BorderStyle })}
                    className="w-full text-xs bg-background border border-border rounded px-2 py-1.5 outline-none">
                    {(['none', 'solid', 'dashed', 'dotted', 'double'] as const).map(s => (
                      <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                    ))}
                  </select>
                </div>
                <ColorPicker label="Colour" value={selectedPage.borderColor}
                  onChange={v => updatePage(selectedPage.id, { borderColor: v })} />
                <SliderRow label="Width" value={selectedPage.borderWidth} min={0} max={20}
                  onChange={v => updatePage(selectedPage.id, { borderWidth: v })} unit="px" />
                <SliderRow label="Radius" value={selectedPage.borderRadius} min={0} max={48}
                  onChange={v => updatePage(selectedPage.id, { borderRadius: v })} unit="px" />
              </Section>

              <Section title="Apply to all pages">
                <button onClick={() => {
                  const style = { bgColor: selectedPage.bgColor, borderColor: selectedPage.borderColor, borderWidth: selectedPage.borderWidth, borderStyle: selectedPage.borderStyle, borderRadius: selectedPage.borderRadius };
                  setDoc(d => ({ ...d, pages: d.pages.map(p => ({ ...p, ...style })) }));
                }}
                  className="w-full py-1.5 text-xs rounded border border-border hover:bg-secondary transition-colors">
                  Copy page style to all
                </button>
                <button onClick={() => {
                  const style = { fontFamily: selectedPage.fontFamily, fontSize: selectedPage.fontSize, textColor: selectedPage.textColor, textAlign: selectedPage.textAlign, lineHeight: selectedPage.lineHeight, letterSpacing: selectedPage.letterSpacing, bold: selectedPage.bold, italic: selectedPage.italic };
                  setDoc(d => ({ ...d, pages: d.pages.map(p => ({ ...p, ...style })) }));
                }}
                  className="w-full py-1.5 text-xs rounded border border-border hover:bg-secondary transition-colors">
                  Copy text style to all
                </button>
              </Section>
            </div>
          )}

          {selectedPage && activeTab === 'images' && (
            <div className="flex-1 overflow-y-auto">
              <Section title="Upload Image">
                <label className="flex flex-col items-center justify-center gap-2 p-4 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary hover:bg-accent/30 transition-colors">
                  <Upload size={20} className="text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Click to upload PNG / JPG / GIF</span>
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
              </Section>
              {selectedPage.images.length > 0 && (
                <Section title="Images on page">
                  <div className="flex flex-col gap-3">
                    {selectedPage.images.map(img => (
                      <div key={img.id} className="border border-border rounded-lg overflow-hidden">
                        <div className="flex items-center justify-between px-2 py-1.5 bg-secondary/40">
                          <span className="text-xs truncate text-muted-foreground">{img.name}</span>
                          <button onClick={() => updatePage(selectedPage.id, { images: selectedPage.images.filter(i => i.id !== img.id) })}
                            className="text-destructive hover:text-destructive/80"><X size={12} /></button>
                        </div>
                        <img src={img.src} alt={img.name} className="w-full object-contain max-h-32" />
                        <div className="p-2 flex flex-col gap-2">
                          <SliderRow label="X position" value={img.x} min={0} max={canvasW}
                            onChange={v => updatePage(selectedPage.id, { images: selectedPage.images.map(i => i.id === img.id ? { ...i, x: v } : i) })} unit="px" />
                          <SliderRow label="Y position" value={img.y} min={0} max={canvasH}
                            onChange={v => updatePage(selectedPage.id, { images: selectedPage.images.map(i => i.id === img.id ? { ...i, y: v } : i) })} unit="px" />
                          <SliderRow label="Width" value={img.width} min={20} max={canvasW}
                            onChange={v => {
                              const ratio = img.height / img.width;
                              updatePage(selectedPage.id, { images: selectedPage.images.map(i => i.id === img.id ? { ...i, width: v, height: Math.round(v * ratio) } : i) });
                            }} unit="px" />
                        </div>
                      </div>
                    ))}
                  </div>
                </Section>
              )}
            </div>
          )}

          {activeTab === 'document' && (
            <div className="flex-1 overflow-y-auto">
              <Section title="Page Size">
                <div className="grid grid-cols-2 gap-1.5">
                  {(['A4', 'A5', 'Letter', 'Legal'] as PageSize[]).map(s => (
                    <button key={s} onClick={() => updateDoc(d => ({ ...d, settings: { ...d.settings, pageSize: s } }))}
                      className={`py-1.5 text-xs rounded border transition-colors ${doc.settings.pageSize === s ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:bg-secondary'}`}>
                      {s}
                    </button>
                  ))}
                </div>
              </Section>
              <Section title="Orientation">
                <div className="grid grid-cols-2 gap-1.5">
                  {(['portrait', 'landscape'] as Orientation[]).map(o => (
                    <button key={o} onClick={() => updateDoc(d => ({ ...d, settings: { ...d.settings, orientation: o } }))}
                      className={`py-1.5 text-xs rounded border transition-colors capitalize ${doc.settings.orientation === o ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:bg-secondary'}`}>
                      {o}
                    </button>
                  ))}
                </div>
              </Section>
              <Section title="Export">
                <button onClick={handlePDF}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 active:scale-95 transition-all">
                  <Download size={15} /> Download PDF
                </button>
                <p className="text-xs text-muted-foreground text-center">
                  All settings are auto-saved to your browser and will be here when you return.
                </p>
              </Section>
              <Section title="Reset">
                <button onClick={() => {
                  if (confirm('Reset document? This cannot be undone.')) {
                    const d = makeDefaultDoc();
                    setDoc(d);
                    setSelectedId(d.pages[0].id);
                    saveDoc(d);
                  }
                }}
                  className="w-full py-1.5 text-xs rounded border border-destructive/40 text-destructive hover:bg-destructive/10 transition-colors">
                  Reset document
                </button>
              </Section>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
