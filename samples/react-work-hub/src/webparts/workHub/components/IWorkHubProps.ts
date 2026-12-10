import type { WorkHubService } from '../services/WorkHubService';
import type { IWorkHubLists } from '../models/IWorkHubData';

export interface IWorkHubProps {
  service: WorkHubService;
  lists: IWorkHubLists;
  /** Changes whenever the data source properties change, so the hub reloads. */
  sourceKey: string;
  /** In read mode the hub covers the whole window; in edit mode SharePoint's own UI stays visible. */
  fullScreen: boolean;
  webUrl: string;
  pageUrl: string;
  siteTitle: string;
  userName: string;
  userEmail: string;
}
