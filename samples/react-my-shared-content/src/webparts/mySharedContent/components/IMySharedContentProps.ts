import * as React from 'react';
import { SharingService } from '../services/SharingService';

export interface IMySharedContentProps {
  title: string;
  showTitle: boolean;
  frameStyle: React.CSSProperties;
  accent: string;

  // Data
  service?: SharingService;   // live Graph source (undefined only before onInit completes)
  scope: string;              // onedrive | onedriveShared
  includeSharePoint: boolean; // also scan host + followed SharePoint sites
  externalOnly: boolean;
  maxItems: number;

  // Behaviour
  showInsight: boolean;

  // Footer link to the tenant-wide scan tool
  showTenantTool: boolean;
  tenantToolLabel: string;
  tenantToolUrl: string;
}
