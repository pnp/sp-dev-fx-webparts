import * as React from 'react';
import styles from './WorkHub.module.scss';
import type { TagTone } from '../models/IWorkHubData';

export interface IStatusTagProps {
  tone: TagTone;
  label: string;
}

const TONE_CLASS: Record<TagTone, string> = {
  ok: styles.tagOk,
  warn: styles.tagWarn,
  red: styles.tagRed,
  mute: styles.tagMute
};

export const StatusTag: React.FC<IStatusTagProps> = ({ tone, label }) => (
  <span className={`${styles.tag} ${TONE_CLASS[tone]}`}>{label}</span>
);
