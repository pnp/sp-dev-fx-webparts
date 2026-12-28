import { IAppData } from '../../../services/models/IAppData';
import { IBookmark } from '../../../services/models/IBookmark';

export interface IBookmarkHubState {
  bookmarks: IBookmark[];
  appData: IAppData;
  isLoading: boolean;
  hasCopilotSuggestions: boolean;
  copilotStatus?: string;
  preSuggestionAppData?: IAppData;
  searchQuery: string;
  activeLabelFilters: string[];
}
