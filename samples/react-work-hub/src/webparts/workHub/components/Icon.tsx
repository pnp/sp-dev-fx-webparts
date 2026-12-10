import * as React from 'react';

export type IconName = 'home' | 'clock' | 'lifebuoy' | 'receipt' | 'folder' | 'link' | 'grid' | 'edit' | 'search';

// Simple 20px stroke icons drawn inline, so the package needs no icon font or CDN.
const PATHS: Record<IconName, string> = {
  home: 'M3.5 9.5 10 4l6.5 5.5V16a1 1 0 0 1-1 1h-3.5v-4.5h-4V17H4.5a1 1 0 0 1-1-1z',
  clock: 'M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM10 6.5V10l2.5 1.8',
  lifebuoy: 'M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM10 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM5 5l2.9 2.9M12.1 12.1 15 15M15 5l-2.9 2.9M7.9 12.1 5 15',
  receipt: 'M5 3h10v14l-2-1.3-1.7 1.3-1.3-1.3L8.7 17 7 15.7 5 17zM7.5 7h5M7.5 10h5M7.5 13h3',
  folder: 'M3 6a1 1 0 0 1 1-1h4l1.5 1.8H16a1 1 0 0 1 1 1V15a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z',
  link: 'M8.5 11.5a3 3 0 0 0 4.2 0l2.6-2.6a3 3 0 0 0-4.2-4.2l-.9.9M11.5 8.5a3 3 0 0 0-4.2 0l-2.6 2.6a3 3 0 0 0 4.2 4.2l.9-.9',
  grid: 'M4 4h5v5H4zM11 4h5v5h-5zM4 11h5v5H4zM11 11h5v5h-5z',
  edit: 'M12.5 4.5l3 3L8 15H5v-3zM11 6l3 3',
  search: 'M9 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM13.5 13.5 17 17'
};

export interface IIconProps {
  name: IconName;
  className?: string;
}

export const Icon: React.FC<IIconProps> = ({ name, className }) => (
  <svg className={className} width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d={PATHS[name]} />
  </svg>
);
