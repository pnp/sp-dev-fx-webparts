import * as React from 'react';
import * as ReactDom from 'react-dom';
import { Version } from '@microsoft/sp-core-library';
import {
  type IPropertyPaneConfiguration,
  PropertyPaneTextField,
  PropertyPaneDropdown,
  PropertyPaneSlider
} from '@microsoft/sp-property-pane';
import { BaseClientSideWebPart } from '@microsoft/sp-webpart-base';
import { IReadonlyTheme } from '@microsoft/sp-component-base';
import { initializeIcons } from '@fluentui/react/lib/Icons';

import * as strings from 'BookmarksWebPartStrings';
import Bookmarks from './components/Bookmarks';
import { IBookmarksProps, BookmarkPhase } from './components/IBookmarksProps';
import { IBookmark } from './models/IBookmark';
import { BookmarksService } from './services/BookmarksService';
import { IStandardWebPartProps, computeFrameStyle, shouldShowTitle, standardPaneFields } from './standardProps';

export interface IBookmarksWebPartProps extends IStandardWebPartProps {
  title: string;
  layout: string;      // list | grid | compact
  columns: number;
  marker: string;      // star | heart
  showCount: number;   // how many to show before "Show more"
  listTitle: string;
}

export default class BookmarksWebPart extends BaseClientSideWebPart<IBookmarksWebPartProps> {

  private _accent: string = '#0f6cbd';
  private _svc: BookmarksService | undefined = undefined;
  private _userId: number = 0;
  private _items: IBookmark[] = [];
  private _phase: BookmarkPhase = 'loading';
  private _error: string | undefined = undefined;
  private _canCreateList: boolean = true;
  private _loadSeq: number = 0;         // guards against a stale load overwriting a newer one
  private _reordering: boolean = false; // prevents overlapping reorder writes

  protected onInit(): Promise<void> {
    return super.onInit().then(async () => {
      initializeIcons(undefined, { disableWarnings: true });
      this._svc = new BookmarksService(
        this.context.spHttpClient,
        this.context.pageContext.web.absoluteUrl,
        this.properties.listTitle || 'Bookmarks'
      );
      await this._load();
    });
  }

  private _service(): BookmarksService {
    // Rebuilt when the list name changes in the property pane.
    return new BookmarksService(
      this.context.spHttpClient,
      this.context.pageContext.web.absoluteUrl,
      this.properties.listTitle || 'Bookmarks'
    );
  }

  private async _load(): Promise<void> {
    const seq = ++this._loadSeq;
    const svc = this._service();
    this._svc = svc;
    this._phase = 'loading';
    this._error = undefined;
    this._safeRender();

    try {
      this._userId = await svc.getCurrentUserId();
    } catch {
      if (seq !== this._loadSeq) { return; }
      this._phase = 'error';
      this._error = 'Could not identify the current user.';
      this._safeRender();
      return;
    }
    if (seq !== this._loadSeq) { return; }

    try {
      await svc.ensureList();
      const items = await svc.listMine(this._userId);
      if (seq !== this._loadSeq) { return; }
      this._items = items;
      this._phase = 'ready';
    } catch {
      const exists = await svc.listExists().catch(() => false);
      if (seq !== this._loadSeq) { return; }
      if (exists) {
        try {
          const items = await svc.listMine(this._userId);
          if (seq !== this._loadSeq) { return; }
          this._items = items;
          this._phase = 'ready';
        } catch {
          this._phase = 'error';
          this._error = 'Could not load your bookmarks.';
        }
      } else {
        this._phase = 'needsSetup';
        this._canCreateList = true;
      }
    }
    if (seq !== this._loadSeq) { return; }
    this._safeRender();
  }

  private _setup = async (): Promise<void> => {
    try {
      await this._svc!.ensureList();
      this._items = await this._svc!.listMine(this._userId);
      this._phase = 'ready';
    } catch {
      this._phase = 'error';
      this._error = 'Could not create the bookmarks list. You may not have permission - ask a site owner to add it, or to grant you Contribute rights on this site.';
    }
    this._safeRender();
  };

  private _add = async (label: string, url: string): Promise<void> => {
    // New bookmarks go to the top: one below the current smallest order (0 when empty).
    const minOrder = this._items.reduce((m, b) => Math.min(m, b.order), 0);
    await this._svc!.add(label, url, this._items.length === 0 ? 0 : minOrder - 1);
    await this._reload();
  };

  private _reorder = async (id: number, direction: 'up' | 'down'): Promise<void> => {
    if (this._reordering) { return; }   // ignore rapid double-clicks while a move is saving

    let idx = -1;
    for (let k = 0; k < this._items.length; k++) {
      if (this._items[k].id === id) { idx = k; break; }
    }
    const swapWith = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || swapWith < 0 || swapWith >= this._items.length) { return; }

    const arr = this._items.slice();
    const tmp = arr[idx]; arr[idx] = arr[swapWith]; arr[swapWith] = tmp;

    // Normalise to sequential 0..n-1 and persist only the items whose order changed.
    const writes: Promise<void>[] = [];
    for (let i = 0; i < arr.length; i++) {
      if (arr[i].order !== i) {
        writes.push(this._svc!.updateOrder(arr[i].id, i));
        arr[i] = { ...arr[i], order: i };
      }
    }
    this._items = arr;        // optimistic: show the new order immediately
    this._safeRender();

    this._reordering = true;
    try {
      await Promise.all(writes);
    } catch {
      await this._reload();   // on any failure, fall back to the stored order
    } finally {
      this._reordering = false;
    }
  };

  private _update = async (id: number, label: string, url: string): Promise<void> => {
    await this._svc!.update(id, label, url);
    await this._reload();
  };

  private _remove = async (id: number): Promise<void> => {
    await this._svc!.remove(id);
    await this._reload();
  };

  private async _reload(): Promise<void> {
    this._items = await this._svc!.listMine(this._userId);
    this._safeRender();
  }

  public render(): void {
    const element: React.ReactElement<IBookmarksProps> = React.createElement(
      Bookmarks,
      {
        title: this.properties.title || 'My bookmarks',
        layout: this.properties.layout || 'list',
        showTitle: shouldShowTitle(this.properties),
        frameStyle: computeFrameStyle(this.properties, this._accent),
        columns: this.properties.columns || 3,
        accent: this._accent,
        marker: this.properties.marker || 'star',
        showCount: this.properties.showCount || 10,
        phase: this._phase,
        items: this._items,
        error: this._error,
        canCreateList: this._canCreateList,
        onAdd: this._add,
        onUpdate: this._update,
        onRemove: this._remove,
        onReorder: this._reorder,
        onSetup: this._setup
      }
    );
    ReactDom.render(element, this.domElement);
  }

  private _safeRender(): void {
    if (this.domElement && this.properties) { this.render(); }
  }

  protected onPropertyPaneFieldChanged(path: string): void {
    if (path === 'backgroundMode') { this.context.propertyPane.refresh(); }
    if (path === 'listTitle') {
      this._load().catch(() => { /* handled inside _load */ });
    }
  }

  protected onThemeChanged(currentTheme: IReadonlyTheme | undefined): void {
    if (!currentTheme) { return; }
    if (currentTheme.palette && currentTheme.palette.themePrimary) {
      this._accent = currentTheme.palette.themePrimary;
    }
    this._safeRender();
  }

  protected onDispose(): void {
    ReactDom.unmountComponentAtNode(this.domElement);
  }

  protected get dataVersion(): Version {
    return Version.parse('1.0');
  }

  private _resetToDefault(): void {
    this.properties.title = 'My bookmarks';
    this.properties.layout = 'list';
    this.properties.columns = 3;
    this.properties.marker = 'star';
    this.properties.showCount = 10;
    this.properties.showTitle = true;
    this.properties.showBorder = false;
    this.properties.backgroundMode = 'transparent';
    this.properties.backgroundColor = '#eef3f8';
    this.context.propertyPane.refresh();
    this._safeRender();
  }

  protected getPropertyPaneConfiguration(): IPropertyPaneConfiguration {
    return {
      pages: [
        {
          header: { description: strings.PropertyPaneDescription },
          groups: [
            {
              groupName: strings.AppearanceGroupName,
              groupFields: [
                PropertyPaneTextField('title', { label: strings.TitleFieldLabel }),
                PropertyPaneDropdown('layout', {
                  label: strings.LayoutFieldLabel,
                  options: [
                    { key: 'list', text: 'List' },
                    { key: 'grid', text: 'Grid' },
                    { key: 'compact', text: 'Compact' }
                  ]
                }),
                PropertyPaneDropdown('marker', {
                  label: strings.MarkerFieldLabel,
                  options: [
                    { key: 'star', text: 'Star' },
                    { key: 'heart', text: 'Heart' }
                  ]
                }),
                PropertyPaneSlider('columns', { label: strings.ColumnsFieldLabel, min: 2, max: 6, step: 1 }),
                PropertyPaneSlider('showCount', { label: strings.ShowCountFieldLabel, min: 3, max: 50, step: 1 })
              ]
            },
            {
              groupName: strings.DataGroupName,
              groupFields: [
                PropertyPaneTextField('listTitle', { label: strings.ListFieldLabel, placeholder: 'Bookmarks' })
              ]
            },
            {
              groupName: 'Container',
              groupFields: standardPaneFields(this.properties.backgroundMode || 'transparent', () => this._resetToDefault())
            }
          ]
        }
      ]
    };
  }
}
