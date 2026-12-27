import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { ArtImages } from '../components/ArtImages';
import {
  BookIcon,
  PlayIcon,
  ShareIcon,
  StopIcon,
  VideoIcon,
} from '../components/Icons';
import { voiceError } from '../components/ReadAloud';
import { Button, Card, Chip, Row, UIText } from '../components/ui';
import { ALL_ART, WaqiaArt } from '../components/WaqiaArt';
import { digits, StringKey, translate } from '../i18n';
import { useKeepAwake, useKeepRunning } from '../keepAwake';
import { waqiaById } from '../library';
import {
  BG_NONE,
  BG_OWN,
  BG_VOLUMES,
  bgSoundUri,
  nasheedById,
  NASHEEDS,
  soundName,
} from '../nasheeds';
import { recitation, usePreviewing } from '../recitation';
import { hasOtherScript } from '../speech';
import {
  endCredits,
  SHORTS_SECONDS,
  storyVideo,
  useStoryVideo,
  VIDEO_OF,
  videoDescription,
  videoLines,
  videoSeconds,
} from '../storyVideo';
import { colors } from '../theme';
import type { RootStackParamList } from '../types';
import { useReading, useVoiceModel, voice } from '../voice';
import { Voices } from './VoiceScreen';
import { refLabel } from '../components/RefChips';

type Props = NativeStackScreenProps<RootStackParamList, 'StoryVideo'>;

/** A picture of the video: one of the app's drawings, or a photo of the user's. */
type Picture = { art: string } | { photo: string };
const MAX_PICTURES = 8;
const MAX_TEXT = 5000;
const OWN_ART = 'minaret';

/** The video is in Hindi, whatever the app's language. */
const inHindi = (
  key: StringKey,
  vars?: Record<string, string | number>,
): string => translate('hi', key, vars);

/** What went wrong, for an error's code of the video or of the voice. */
const videoError = (code: string): StringKey =>
  ((
    {
      video: 'storyVideoErr',
      gone: 'storyVideoErr',
      picture: 'storyVideoErrPicture',
      sound: 'storyVideoErrSound',
    } as Record<string, StringKey>
  )[code] ?? voiceError(code));

const mmss = (s: number) =>
  `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/**
 * Makes a video of a story of the library (opened from its page), or of the user's own Hindi
 * text (opened from the home page): its pictures, shape, voice and sound are chosen here, then
 * the phone makes it (storyVideo.ts).
 */
export default function StoryVideoScreen({ route, navigation }: Props) {
  const { t, lang, settings, update } = useApp();
  const insets = useSafeAreaInsets();
  const found = route.params
    ? waqiaById(route.params.book, route.params.id)
    : null;
  const model = useVoiceModel();
  const reading = useReading();
  const video = useStoryVideo();
  const busy = video.step !== 'idle';

  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [pictures, setPictures] = useState<Picture[]>([
    { art: found?.waqia.art ?? OWN_ART },
  ]);
  const [images, setImages] = useState<Record<string, string>>({});
  const [portrait, setPortrait] = useState(true);
  const [sound, setSound] = useState(settings.bgSound);
  const [volume, setVolume] = useState<number>(settings.bgVolume);

  useKeepAwake(busy);
  useKeepRunning(t('storyVideo'), t('storyVideoRunning'), busy);
  useEffect(() => {
    voice.check().catch(() => {});
    return () => {
      storyVideo.clear();
      recitation.stopPreview();
    };
  }, []);

  const story = useMemo(
    () =>
      found
        ? {
            title: found.waqia.title,
            kicker: found.book.title.hi,
            paras: found.waqia.paras,
            lesson: found.waqia.lesson,
            lessonLabel: inHindi('storyLesson'),
          }
        : {
            title: title.trim(),
            kicker: '',
            paras: text.split('\n'),
            lesson: '',
            lessonLabel: '',
          },
    [found, title, text],
  );
  const { spoken } = useMemo(() => videoLines(story), [story]);
  const seconds = videoSeconds(spoken);

  const onImage = useCallback(
    (art: string, png: string) => setImages(i => ({ ...i, [art]: png })),
    [],
  );
  const arts = pictures.flatMap(p => ('art' in p ? [p.art] : []));
  const waiting = arts.filter(a => !images[a]);
  const nasheed = nasheedById(sound);
  const soundUri = bgSoundUri({
    bgSound: sound,
    screenSound: settings.screenSound,
  });

  const sources = found
    ? found.waqia.refs.map(r => refLabel(r, 'hi', inHindi)).join(' • ')
    : '';
  const make = () => {
    recitation.stopPreview();
    const stamp = new Date().toISOString().slice(0, 19).replace(/\D/g, '');
    const credits = endCredits(nasheed);
    storyVideo.make({
      ...story,
      sources: found
        ? { label: inHindi('storySources'), text: sources, small: credits }
        : { label: '', text: credits, small: '' },
      pictures: pictures.map(p => ('art' in p ? images[p.art] : p.photo)),
      sound: soundUri,
      volume,
      portrait,
      voice: settings.voice,
      name: `${found ? found.waqia.id : 'video'}-${stamp}`,
    });
  };

  const toLive = () => {
    if (!video.made) return;
    const { uri, name } = video.made;
    update({
      videoFiles: [
        ...settings.videoFiles.filter(v => v.uri !== uri),
        { uri, name },
      ],
      liveSource: 'videos',
    });
    navigation.navigate('VideoLive');
  };
  const describe = () =>
    Share.share({
      message: videoDescription({
        title: story.title,
        kicker: story.kicker,
        sources,
        sourcesLabel: inHindi('storySources'),
        sound: nasheed,
      }),
    }).catch(() => {});

  const ready =
    model.ready === true && spoken.length > 0 && !waiting.length && !busy;
  return (
    <View style={styles.root}>
      <ArtImages arts={waiting} onImage={onImage} />
      <ScrollView
        style={styles.page}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 24 },
        ]}
      >
        <Card style={styles.card}>
          <UIText style={styles.body}>{t('storyVideoIntro')}</UIText>
          {model.ready === false ? (
            <>
              <UIText style={styles.warn}>{t('storyVideoNeedVoice')}</UIText>
              <Button
                label={t('voiceStudio')}
                onPress={() => navigation.navigate('Voice')}
              />
            </>
          ) : null}
        </Card>

        <View
          style={[styles.gap14, busy && styles.dim]}
          pointerEvents={busy ? 'none' : 'auto'}
        >
          <Card style={styles.card}>
            {found ? (
              <>
                <UIText style={styles.note}>{found.book.title[lang]}</UIText>
                <Text style={styles.story}>{found.waqia.title}</Text>
              </>
            ) : (
              <>
                <Button
                  variant="outline"
                  label={t('storyVideoFromLibrary')}
                  icon={<BookIcon size={18} color={colors.primary} />}
                  onPress={() => navigation.navigate('Library')}
                />
                <UIText style={styles.title}>{t('storyVideoOwnText')}</UIText>
                <TextInput
                  value={title}
                  onChangeText={setTitle}
                  maxLength={80}
                  placeholder={t('storyVideoTitle')}
                  placeholderTextColor={colors.muted}
                  style={styles.input}
                />
                <TextInput
                  value={text}
                  onChangeText={setText}
                  multiline
                  maxLength={MAX_TEXT}
                  placeholder={t('voiceTextHint')}
                  placeholderTextColor={colors.muted}
                  style={[styles.input, styles.area]}
                />
                {hasOtherScript(title + text) ? (
                  <UIText style={styles.note}>{t('voiceOnlyHindi')}</UIText>
                ) : null}
                <UIText style={styles.note}>{t('voiceNotQuran')}</UIText>
              </>
            )}
            {seconds ? (
              <UIText style={styles.note}>
                {t('storyVideoLength', { t: mmss(seconds) })}{' '}
                {portrait
                  ? t(
                      seconds < SHORTS_SECONDS
                        ? 'storyVideoShort'
                        : 'storyVideoLong',
                    )
                  : null}
              </UIText>
            ) : null}
          </Card>

          <Pictures pictures={pictures} onChange={setPictures} />

          <Card style={styles.card}>
            <UIText style={styles.title}>{t('storyVideoShape')}</UIText>
            <Row style={styles.chips}>
              <Chip
                label={t('shapeVertical')}
                active={portrait}
                onPress={() => setPortrait(true)}
              />
              <Chip
                label={t('shapeHorizontal')}
                active={!portrait}
                onPress={() => setPortrait(false)}
              />
            </Row>
          </Card>

          {model.ready ? <Voices /> : null}

          <Sound
            sound={sound}
            uri={soundUri}
            onChange={setSound}
            volume={volume}
            onVolume={setVolume}
          />
        </View>

        <Card style={styles.card}>
          {busy ? (
            <>
              <UIText style={styles.title}>
                {video.step === 'voice'
                  ? t('storyVideoVoice', {
                      n: digits(
                        reading.of === VIDEO_OF ? reading.made : 0,
                        lang,
                      ),
                      total: digits(spoken.length, lang),
                    })
                  : t('storyVideoPicture', {
                      p: digits(Math.round(video.done * 100), lang),
                    })}
              </UIText>
              <View style={styles.track}>
                <View
                  style={[
                    styles.fill,
                    {
                      width: `${
                        100 *
                        (video.step === 'voice'
                          ? reading.made / Math.max(1, spoken.length)
                          : video.done)
                      }%`,
                    },
                  ]}
                />
              </View>
              <UIText style={styles.note}>{t('storyVideoStay')}</UIText>
              <Button
                variant="outline"
                label={t('cancel')}
                icon={<StopIcon size={18} color={colors.primary} />}
                onPress={storyVideo.clear}
              />
            </>
          ) : (
            <Button
              label={t('storyVideoMake')}
              icon={<VideoIcon size={18} color={colors.white} />}
              disabled={!ready}
              onPress={make}
            />
          )}
          {video.error ? (
            <UIText style={styles.error}>{t(videoError(video.error))}</UIText>
          ) : null}
          {video.made ? (
            <>
              <UIText style={styles.good}>
                {t('storyVideoDone', {
                  t: mmss(Math.round(video.made.seconds)),
                })}
              </UIText>
              <Row style={styles.row}>
                <Button
                  label={t('storyVideoWatch')}
                  icon={<PlayIcon size={18} color={colors.white} />}
                  onPress={() => storyVideo.watch(video.made!.uri)}
                  style={styles.flex}
                />
                <Button
                  variant="outline"
                  label={t('share')}
                  icon={<ShareIcon size={18} color={colors.primary} />}
                  onPress={() => storyVideo.share(video.made!.uri)}
                  style={styles.flex}
                />
              </Row>
              <Button
                variant="outline"
                label={t('storyVideoDescription')}
                onPress={describe}
              />
              <UIText style={styles.note}>
                {t('storyVideoDescriptionNote')}
              </UIText>
              <Button
                variant="outline"
                label={t('storyVideoToLive')}
                onPress={toLive}
              />
            </>
          ) : null}
        </Card>
      </ScrollView>
    </View>
  );
}

/** The video's pictures, in their order: the app's drawings and the user's photos. */
function Pictures({
  pictures,
  onChange,
}: {
  pictures: Picture[];
  onChange: (p: Picture[]) => void;
}) {
  const { t } = useApp();
  const full = pictures.length >= MAX_PICTURES;
  const without = (i: number) =>
    pictures.length > 1 && onChange(pictures.filter((_, k) => k !== i));
  const toggle = (art: string) => {
    const at = pictures.findIndex(p => 'art' in p && p.art === art);
    if (at >= 0) without(at);
    else if (!full) onChange([...pictures, { art }]);
  };
  const photos = async () => {
    const uris = await storyVideo.pickPhotos().catch(() => null);
    if (uris?.length)
      onChange(
        [...pictures, ...uris.map(photo => ({ photo }))].slice(0, MAX_PICTURES),
      );
  };
  return (
    <Card style={styles.card}>
      <UIText style={styles.title}>{t('storyVideoPictures')}</UIText>
      <Row style={styles.chips}>
        {pictures.map((p, i) => (
          <Pressable
            key={'art' in p ? p.art : `${i}-${p.photo}`}
            onPress={() => without(i)}
            accessibilityRole="button"
          >
            {'art' in p ? (
              <WaqiaArt art={p.art} size={72} radius={14} />
            ) : (
              <Image source={{ uri: p.photo }} style={styles.photo} />
            )}
          </Pressable>
        ))}
      </Row>
      <UIText style={styles.note}>{t('storyVideoPicturesNote')}</UIText>
      <FlatList
        horizontal
        data={ALL_ART}
        keyExtractor={a => a}
        initialNumToRender={8}
        windowSize={5}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.shelf}
        extraData={pictures}
        renderItem={({ item }) => {
          const on = pictures.some(p => 'art' in p && p.art === item);
          return (
            <Pressable
              onPress={() => toggle(item)}
              disabled={!on && full}
              style={[styles.pick, on && styles.pickOn]}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
            >
              <WaqiaArt art={item} size={56} radius={12} />
            </Pressable>
          );
        }}
      />
      <Button
        variant="outline"
        label={t('storyVideoPhotos')}
        disabled={full}
        onPress={photos}
      />
      <UIText style={styles.note}>{t('storyVideoPhotosNote')}</UIText>
    </Card>
  );
}

/** The sound behind the voice: one of the app's, the user's own file, or none. */
function Sound({
  sound,
  uri,
  onChange,
  volume,
  onVolume,
}: {
  sound: string;
  uri: string | null;
  onChange: (id: string) => void;
  volume: number;
  onVolume: (v: number) => void;
}) {
  const { t, lang, settings } = useApp();
  const previewing = usePreviewing();
  const pick = (id: string) => {
    recitation.stopPreview();
    onChange(id);
  };
  return (
    <Card style={styles.card}>
      <UIText style={styles.title}>{t('bgSound')}</UIText>
      <Row style={styles.chips}>
        <Chip
          label={t('bgNone')}
          active={!uri}
          onPress={() => pick(BG_NONE)}
        />
        {NASHEEDS.map(n => (
          <Chip
            key={n.id}
            label={soundName(n, lang)}
            active={sound === n.id}
            onPress={() => pick(n.id)}
          />
        ))}
        {settings.screenSound ? (
          <Chip
            label={settings.screenSound.name}
            active={sound === BG_OWN}
            onPress={() => pick(BG_OWN)}
          />
        ) : null}
      </Row>
      {uri ? (
        <>
          <Button
            variant="outline"
            label={t(previewing ? 'stop' : 'listen')}
            icon={
              previewing ? (
                <StopIcon size={18} color={colors.primary} />
              ) : (
                <PlayIcon size={18} color={colors.primary} />
              )
            }
            onPress={() =>
              previewing ? recitation.stopPreview() : recitation.preview(uri)
            }
          />
          <UIText style={styles.note}>{t('bgVolume')}</UIText>
          <Row style={styles.chips}>
            {BG_VOLUMES.map(v => (
              <Chip
                key={v}
                label={digits(`${v * 100}%`, lang)}
                active={volume === v}
                onPress={() => onVolume(v)}
              />
            ))}
          </Row>
        </>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  // Opaque: it covers the small drawings of ArtImages.
  page: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 14 },
  gap14: { gap: 14 },
  dim: { opacity: 0.45 },
  card: { gap: 10 },
  flex: { flex: 1 },
  row: { gap: 10 },
  chips: { flexWrap: 'wrap', gap: 8 },
  title: { color: colors.primary, fontSize: 16, fontWeight: '800' },
  story: {
    color: colors.primary,
    fontSize: 19,
    lineHeight: 30,
    fontWeight: '800',
    textAlign: 'left',
    writingDirection: 'ltr',
  },
  body: { color: colors.text, fontSize: 14.5, lineHeight: 22 },
  note: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  warn: { color: '#6B5414', fontSize: 14, lineHeight: 21, fontWeight: '600' },
  error: { color: colors.danger, fontSize: 13.5, lineHeight: 20 },
  good: { color: colors.primary, fontSize: 14, lineHeight: 21, fontWeight: '700' },
  input: {
    backgroundColor: colors.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.text,
    textAlign: 'left',
    writingDirection: 'ltr',
  },
  area: { minHeight: 130, textAlignVertical: 'top' },
  photo: { width: 72, height: 72, borderRadius: 14 },
  shelf: { gap: 8 },
  pick: {
    padding: 3,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  pickOn: { borderColor: colors.gold },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  fill: { height: 8, backgroundColor: colors.primary },
});
