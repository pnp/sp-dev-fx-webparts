import * as React from 'react';

// Self-contained SVG icon set so the web part needs no icon font or extra package.
// Colored brand / file icons plus monochrome UI glyphs, all sized by a `size` prop.

export interface IIconProps { size?: number; className?: string; }

const box = (size: number): React.CSSProperties => ({ width: size, height: size, display: 'inline-block', verticalAlign: 'middle', flex: `0 0 ${size}px` });

// ---- File type icons (colored) ----
const FileBadge: React.FC<{ size: number; color: string; label: string; className?: string }> = ({ size, color, label, className }) => (
  <svg viewBox="0 0 32 32" style={box(size)} className={className} aria-hidden="true">
    <path d="M7 2h12l6 6v22a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" fill="#fff" stroke="#e1dfdd" />
    <path d="M19 2l6 6h-6z" fill="#e1dfdd" />
    <rect x="4" y="16" width="20" height="12" rx="2" fill={color} />
    <text x="14" y="25" textAnchor="middle" fontSize="8" fontWeight="700" fill="#fff" fontFamily="Segoe UI, sans-serif">{label}</text>
  </svg>
);

export const ExcelIcon: React.FC<IIconProps> = ({ size = 28, className }) => <FileBadge size={size} color="#217346" label="X" className={className} />;
export const PowerPointIcon: React.FC<IIconProps> = ({ size = 28, className }) => <FileBadge size={size} color="#c43e1c" label="P" className={className} />;
export const WordIcon: React.FC<IIconProps> = ({ size = 28, className }) => <FileBadge size={size} color="#2b579a" label="W" className={className} />;
export const PdfIcon: React.FC<IIconProps> = ({ size = 28, className }) => <FileBadge size={size} color="#d13438" label="PDF" className={className} />;
export const CsvIcon: React.FC<IIconProps> = ({ size = 28, className }) => <FileBadge size={size} color="#217346" label="CSV" className={className} />;
export const GenericFileIcon: React.FC<IIconProps> = ({ size = 28, className }) => (
  <svg viewBox="0 0 32 32" style={box(size)} className={className} aria-hidden="true">
    <path d="M7 2h12l6 6v22a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" fill="#fff" stroke="#c8c6c4" />
    <path d="M19 2l6 6h-6z" fill="#c8c6c4" />
    <rect x="9" y="15" width="14" height="2" rx="1" fill="#a19f9d" />
    <rect x="9" y="20" width="14" height="2" rx="1" fill="#a19f9d" />
    <rect x="9" y="25" width="9" height="2" rx="1" fill="#a19f9d" />
  </svg>
);

export const FolderIcon: React.FC<IIconProps> = ({ size = 28, className }) => (
  <svg viewBox="0 0 32 32" style={box(size)} className={className} aria-hidden="true">
    <path d="M3 8a2 2 0 0 1 2-2h7l3 3h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8z" fill="#ffb900" />
    <path d="M3 12h26v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9z" fill="#ffd34d" />
  </svg>
);

// ---- Brand / source icons ----
export const OneDriveIcon: React.FC<IIconProps> = ({ size = 24, className }) => (
  <svg viewBox="0 0 32 24" style={box(size)} className={className} aria-hidden="true">
    <path d="M12 7a7 7 0 0 1 12.8 2.2A5.5 5.5 0 0 1 26 20H9a6 6 0 0 1-1.3-11.9A7 7 0 0 1 12 7z" fill="#0364b8" />
    <path d="M9 20h17a5.5 5.5 0 0 0 1.5-10.8A7 7 0 0 0 16 9.2 6 6 0 0 0 9 20z" fill="#0f78d4" />
    <ellipse cx="17" cy="16" rx="12" ry="5" fill="#1490df" />
  </svg>
);

export const SharePointIcon: React.FC<IIconProps> = ({ size = 24, className }) => (
  <svg viewBox="0 0 32 32" style={box(size)} className={className} aria-hidden="true">
    <circle cx="13" cy="9" r="7" fill="#036c70" />
    <circle cx="21" cy="16" r="7" fill="#1a9ba1" />
    <circle cx="14" cy="23" r="6" fill="#37c6d0" />
    <text x="13" y="13" textAnchor="middle" fontSize="9" fontWeight="700" fill="#fff" fontFamily="Segoe UI, sans-serif">S</text>
  </svg>
);

export const ShieldIcon: React.FC<IIconProps & { color?: string }> = ({ size = 24, className, color = '#0f6cbd' }) => (
  <svg viewBox="0 0 24 24" style={box(size)} className={className} aria-hidden="true">
    <path d="M12 2l8 3v6c0 5-3.4 8.7-8 11-4.6-2.3-8-6-8-11V5l8-3z" fill={color} />
    <path d="M10.5 13.5l-2-2-1.3 1.3 3.3 3.3 5.3-5.3-1.3-1.3z" fill="#fff" />
  </svg>
);

// ---- Monochrome UI glyphs (inherit currentColor) ----
const Svg: React.FC<{ size: number; className?: string; children: React.ReactNode }> = ({ size, className, children }) => (
  <svg viewBox="0 0 24 24" style={box(size)} className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);

export const LinkGlyph: React.FC<IIconProps> = ({ size = 14, className }) => (
  <Svg size={size} className={className}><path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1" /><path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1" /></Svg>
);
export const PeopleGlyph: React.FC<IIconProps> = ({ size = 14, className }) => (
  <Svg size={size} className={className}><circle cx="9" cy="8" r="3" /><path d="M3 20a6 6 0 0 1 12 0" /><path d="M16 6a3 3 0 0 1 0 6" /><path d="M18 20a6 6 0 0 0-3-5" /></Svg>
);
export const PersonExternalGlyph: React.FC<IIconProps> = ({ size = 14, className }) => (
  <Svg size={size} className={className}><circle cx="9" cy="8" r="3" /><path d="M3 20a6 6 0 0 1 11-3" /><path d="M16 8h5m0 0v5m0-5l-6 6" /></Svg>
);
export const ChevronGlyph: React.FC<IIconProps & { up?: boolean }> = ({ size = 16, className, up }) => (
  <Svg size={size} className={className}>{up ? <path d="M6 15l6-6 6 6" /> : <path d="M6 9l6 6 6-6" />}</Svg>
);
export const InfoGlyph: React.FC<IIconProps> = ({ size = 16, className }) => (
  <Svg size={size} className={className}><circle cx="12" cy="12" r="9" /><path d="M12 11v5" /><path d="M12 8h.01" /></Svg>
);
export const MoreGlyph: React.FC<IIconProps> = ({ size = 18, className }) => (
  <svg viewBox="0 0 24 24" style={box(size)} className={className} fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></svg>
);

// Pick a file icon component from a name/kind.
export function fileIconFor(name: string, kind: 'file' | 'folder', size: number): React.ReactElement {
  if (kind === 'folder') { return <FolderIcon size={size} />; }
  const ext = (name.split('.').pop() || '').toLowerCase();
  switch (ext) {
    case 'xlsx': case 'xls': return <ExcelIcon size={size} />;
    case 'csv': return <CsvIcon size={size} />;
    case 'pptx': case 'ppt': return <PowerPointIcon size={size} />;
    case 'docx': case 'doc': return <WordIcon size={size} />;
    case 'pdf': return <PdfIcon size={size} />;
    default: return <GenericFileIcon size={size} />;
  }
}
