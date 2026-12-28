import * as React from 'react';
import { IBookmark } from '../models/IBookmark';

export type BookmarkPhase = 'loading' | 'needsSetup' | 'ready' | 'error';

export interface IBookmarksProps {
  title: string;
  layout: string;               // list | grid | compact
  showTitle: boolean;
  frameStyle: React.CSSProperties;
  columns: number;              // used by the grid layout
  accent: string;
  marker: string;               // star | heart
  showCount: number;            // how many to show before "Show more"

  phase: BookmarkPhase;
  items: IBookmark[];
  error?: string;
  canCreateList: boolean;       // show the "Create list" button on the setup card

  onAdd: (label: string, url: string) => Promise<void>;
  onUpdate: (id: number, label: string, url: string) => Promise<void>;
  onRemove: (id: number) => Promise<void>;
  onReorder: (id: number, direction: 'up' | 'down') => Promise<void>;
  onSetup: () => Promise<void>;
}
