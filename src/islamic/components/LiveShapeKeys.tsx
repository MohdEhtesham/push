import React from 'react';
import { StyleProp, StyleSheet, TextStyle } from 'react-native';
import { useApp } from '../AppContext';
import type { StringKey } from '../i18n';
import { LiveShape, shapeFor } from '../liveStream';
import { FacebookKey, LiveToChips } from './LiveDestination';
import { StreamKeyInput } from './StreamKeyInput';
import { Chip, Row, UIText } from './ui';

const SHAPES: { id: LiveShape; label: StringKey; note: StringKey }[] = [
  { id: 'vertical', label: 'shapeVertical', note: 'shapeVerticalNote' },
  { id: 'horizontal', label: 'shapeHorizontal', note: 'shapeHorizontalNote' },
  { id: 'dual', label: 'videoFormatDual', note: 'shapeDualNote' },
];

/**
 * Where a live of the app's window goes (Live Recitation and the app's screens), its shape and
 * the stream keys it needs: YouTube's usual one, in dual format the vertical one as well, and
 * Facebook's. A live only to Facebook has no dual format.
 */
export function LiveShapeKeys({
  labelStyle,
  noteStyle,
  keyNotes = false,
}: {
  labelStyle: StyleProp<TextStyle>;
  noteStyle: StyleProp<TextStyle>;
  /** Also how to get the usual key, and that it is asked for again after a live. */
  keyNotes?: boolean;
}) {
  const { t, settings, update } = useApp();
  const to = settings.liveTo;
  const shapeId = shapeFor(settings.liveShape, to);
  const shape = SHAPES.find(s => s.id === shapeId) ?? SHAPES[0];
  const dual = shape.id === 'dual';
  const youtube = to !== 'facebook';
  return (
    <>
      <LiveToChips labelStyle={labelStyle} />
      <UIText style={labelStyle}>{t('liveShape')}</UIText>
      <Row style={styles.chips}>
        {SHAPES.filter(s => youtube || s.id !== 'dual').map(s => (
          <Chip
            key={s.id}
            label={t(s.label)}
            active={shape.id === s.id}
            onPress={() => update({ liveShape: s.id })}
          />
        ))}
      </Row>
      <UIText style={noteStyle}>{t(shape.note)}</UIText>

      {/* In dual format, the vertical key: the one YouTube puts in its Shorts feed. */}
      {youtube && dual ? (
        <>
          <UIText style={labelStyle}>{t('videoVerticalKey')}</UIText>
          <StreamKeyInput
            value={settings.liveKeyVertical}
            onChangeText={liveKeyVertical => update({ liveKeyVertical })}
            placeholder={t('videoVerticalKey')}
          />
          <UIText style={noteStyle}>{t('videoVerticalKeyHow')}</UIText>
          <UIText style={labelStyle}>{t('videoHorizontalKey')}</UIText>
        </>
      ) : null}
      {youtube ? (
        <>
          {to === 'both' && !dual ? (
            <UIText style={labelStyle}>{`YouTube · ${t('liveKey')}`}</UIText>
          ) : null}
          <StreamKeyInput
            value={settings.liveKey}
            onChangeText={liveKey => update({ liveKey })}
            placeholder={dual ? t('videoHorizontalKey') : undefined}
          />
          {keyNotes || dual ? (
            <UIText style={noteStyle}>
              {t(dual ? 'videoHorizontalKeyHow' : 'liveKeyHow')}
            </UIText>
          ) : null}
          {keyNotes ? (
            <UIText style={noteStyle}>{t('liveKeyAgain')}</UIText>
          ) : null}
        </>
      ) : null}
      <FacebookKey labelStyle={labelStyle} noteStyle={noteStyle} />
    </>
  );
}

const styles = StyleSheet.create({
  chips: { flexWrap: 'wrap', gap: 8 },
});
