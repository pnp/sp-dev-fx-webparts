import * as React from 'react';
import { IReadinessService } from '../services/IReadinessService';
import { IThresholds } from '../services/scoring';
import { SignalKey } from '../models/IReadiness';

export interface ICopilotReadinessProps {
  /** Factory that builds the data source for a scope, so the in-card toggle switches services live. */
  resolveService: (scope: 'site' | 'tenant') => IReadinessService;
  /** Bumped by the web part when scope/governance-list properties change, to force a re-fetch. */
  reloadKey: number;
  scope: 'site' | 'tenant';
  weights: Record<SignalKey, number>;
  thresholds: IThresholds;
  isDarkTheme: boolean;
  hasTeamsContext: boolean;
  /** CSS custom properties derived from the section theme (surface/ink/brand). */
  themeStyle: React.CSSProperties;
}
