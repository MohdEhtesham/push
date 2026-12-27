import React from 'react';
import type { EncTopic } from '../encHadith';
import { DuaArt } from './DuaArt';
import { WaqiaArt } from './WaqiaArt';

/** The picture of a subject of hadiths, in a mihrab: one the app has for duas or stories. */
export const TopicArt = ({ topic, size }: { topic: EncTopic; size: number }) =>
  'dua' in topic.art ? (
    <DuaArt cat={topic.art.dua} size={size} arch />
  ) : (
    <WaqiaArt art={topic.art.waqia} size={size} arch />
  );
