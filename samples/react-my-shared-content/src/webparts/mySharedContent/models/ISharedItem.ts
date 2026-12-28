// Data model for the My Shared Content web part (part of CopilotGovernance).
// An item the signed-in user has shared, and who can currently reach it.

export type AudienceKind =
  | 'anyoneLink'      // anyone with the link, no sign in (highest risk)
  | 'externalLink'    // a link that reaches named external people
  | 'companyLink'     // a link that works for everyone in the organisation
  | 'companyGroup'    // Everyone / Everyone except external users granted directly
  | 'externalUser'    // a named external / guest person granted directly
  | 'internalUser';   // a named colleague granted directly (normal, low risk)

export type RiskLevel = 'high' | 'medium' | 'low';

// Where the item lives, used to group the list.
export type SourceKind = 'onedrive' | 'sharepoint';

// One "who can reach this" line on an item, in plain language.
export interface IAudience {
  kind: AudienceKind;
  label: string;          // e.g. "Anyone with the link" / "Everyone in your company"
  external: boolean;
  risk: RiskLevel;
  permissionId?: string;  // Graph permission id, used to tighten (delete) the share; absent when not removable
  managed?: boolean;      // true when the grant is inherited from the site and must be fixed at the site level
}

// One of the user's own items that is shared beyond themselves.
export interface ISharedItem {
  id: string;             // driveItem id
  driveId: string;        // parent drive id, so a share can be tightened in any drive/site
  name: string;
  webUrl: string;
  kind: 'file' | 'folder';
  source: SourceKind;     // onedrive | sharepoint (drives the grouping)
  location: string;       // display label, e.g. "OneDrive" or a site name
  audiences: IAudience[];
  risk: RiskLevel;        // the worst audience on the item
}

// Rolled-up numbers for the exposure header.
export interface IExposureSummary {
  total: number;
  anyone: number;         // items reachable by anyone-with-the-link
  company: number;        // items reachable company-wide
  external: number;       // items reachable by external people
}
