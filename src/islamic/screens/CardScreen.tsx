import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import {
  ARABIC_FIRST,
  CardOf,
  CardText,
  duaById,
  duaOnCard,
  lookById,
  LOOKS,
  ShapeId,
  SHAPES,
  TALL_FIRST,
  textLength,
  versesCard,
} from '../card';
import { sourceLabel, timesLabel } from '../components/DuaCard';
import { CheckIcon, ShareIcon } from '../components/Icons';
import { Poster, TextCard } from '../components/ShareCard';
import {
  Button,
  Chip,
  ErrorState,
  Loader,
  Row,
  UIText,
} from '../components/ui';
import { ALL_ART, hasWaqiaArt, WaqiaArt } from '../components/WaqiaArt';
import { useAsync } from '../hooks';
import { digits, isRtlLang, StringKey } from '../i18n';
import { waqiaById } from '../library';
import { picture, PictureError, pictureError } from '../picture';
import { SURAHS } from '../quranText';
import { colors } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Card'>;

const SHAPE_NAMES: [ShapeId, StringKey][] = [
  ['post', 'cardPost'],
  ['story', 'cardStory'],
  ['thumb', 'cardThumb'],
];
const ERRORS: Record<PictureError, StringKey> = {
  old: 'cardErrOld',
  full: 'cardErrFull',
  gone: 'cardErr',
  picture: 'cardErr',
};
/** The tallest the card shows on the page, so that its buttons stay in sight. */
const TALL = 430;
/** Verses on one card at most. */
const VERSES = 6;

let made = 0;

/**
 * Where a picture is made to be sent out: a verse, a hadith or a dua on a card, or a poster with
 * a name on it, also as a YouTube thumbnail. What shows is what is sent.
 */
export default function CardScreen({ route }: Props) {
  const of: CardOf = route.params?.of ?? { kind: 'own' };
  const { t, lang, settings } = useApp();
  const insets = useSafeAreaInsets();
  const { width: screen } = useWindowDimensions();
  // Names the card for the native side; another one is made if the page is opened twice.
  const [id] = useState(() => `card-${(made += 1)}`);

  const story = of.kind === 'waqia' ? waqiaById(of.book, of.id) : undefined;
  const poster = of.kind === 'waqia' || of.kind === 'own';

  const [shape, setShape] = useState<ShapeId | null>(poster ? 'thumb' : null);
  const [lookId, setLook] = useState('emerald');
  const [art, setArt] = useState<string | null>(
    poster ? story?.waqia.art ?? 'masjid-night' : null,
  );
  const [arabic, setArabic] = useState<boolean | null>(null);
  const [meaning, setMeaning] = useState(true);
  const [last, setLast] = useState(of.kind === 'ayah' ? of.ayah : 0);
  const [title, setTitle] = useState(story?.waqia.title ?? '');
  const [line, setLine] = useState(story?.book.title.hi ?? '');
  const [live, setLive] = useState(false);
  const [note, setNote] = useState(false);
  const [fits, setFits] = useState(false);

  const q = useAsync<CardText | null>(async () => {
    if (of.kind === 'ayah')
      return versesCard(of.surah, of.ayah, last, settings.quranTr, lang, t);
    if (of.kind === 'dua') {
      const dua = duaById(of.id);
      if (!dua) return null;
      return duaOnCard(
        dua,
        lang,
        t,
        dua.sources.map(s => sourceLabel(s, lang, t)).join(' · '),
        n => timesLabel(n, lang, t),
      );
    }
    if (of.kind === 'hadith')
      return {
        kicker: t('hadith'),
        blocks: [{ ar: of.arabic, text: of.text }],
        rtl: of.rtl,
        source: of.source,
        credit: of.credit ?? null,
      };
    return null;
  }, [last, lang, settings.quranTr]);
  const text = q.data;

  const look = lookById(lookId);
  const long = text ? textLength(text) > TALL_FIRST : false;
  const shown: ShapeId = shape ?? (long ? 'story' : 'post');
  // A hadith's Arabic, with its narrators, may be very long: then the meaning comes first.
  const hasBoth = !!text?.blocks.some(b => b.ar && b.text);
  const withArabic =
    arabic ??
    !(
      of.kind === 'hadith' &&
      hasBoth &&
      (text?.blocks[0].ar?.length ?? 0) > ARABIC_FIRST
    );

  const { w, h } = SHAPES[shown];
  const width = Math.min(screen - 32, (TALL * w) / h, 460);

  /* ---- Keeping and sending ---- */

  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<StringKey | null>(null);
  const [bad, setBad] = useState(false);
  // The picture already kept, until something on the card changes.
  const kept = useRef<string | null>(null);
  const looks = JSON.stringify([
    shown,
    lookId,
    art,
    withArabic,
    meaning,
    title,
    line,
    live,
    note,
    text,
  ]);
  useEffect(() => {
    kept.current = null;
    setSaid(null);
  }, [looks]);

  const make = useCallback(
    async (send: boolean) => {
      setBusy(true);
      setBad(false);
      try {
        if (!kept.current) {
          const stamp = new Date()
            .toISOString()
            .replace(/[-:T]/g, '')
            .slice(0, 14);
          kept.current = await picture.make(id, w, h, `IslamicNoor-${stamp}`);
        }
        setSaid('cardSaved');
        if (send) picture.share(kept.current);
      } catch (e) {
        setBad(true);
        setSaid(ERRORS[pictureError(e)]);
      } finally {
        setBusy(false);
      }
    },
    [id, w, h],
  );

  const ready = fits && (poster ? !!title.trim() : !!text);
  const surah = of.kind === 'ayah' ? SURAHS[of.surah - 1] : null;
  const arts = useMemo(
    () =>
      (poster ? ALL_ART : [null, ...ALL_ART]).filter(a => !a || hasWaqiaArt(a)),
    [poster],
  );

  const common = { id, shape: shown, look, width, onFit: setFits };
  return (
    <View style={styles.root}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        <View style={styles.stage}>
          {poster ? (
            <Poster
              {...common}
              title={title.trim() || t('cardYourWords')}
              line={line.trim()}
              note={note ? story?.waqia.lesson : undefined}
              live={live}
              art={art ?? 'masjid-night'}
            />
          ) : text ? (
            <TextCard
              {...common}
              text={text}
              arabic={withArabic}
              meaning={meaning}
              art={art}
            />
          ) : q.error ? (
            <ErrorState onRetry={q.reload} />
          ) : (
            <Loader />
          )}
        </View>

        <View style={styles.page}>
          {!fits && !q.loading && (poster || text) ? (
            <TooLong tall={shown === 'story'} />
          ) : null}
          {text?.noMeaning ? (
            <UIText style={styles.hint}>{t('cardNoMeaning')}</UIText>
          ) : null}

          <Row style={styles.gap}>
            <Button
              label={t('cardShare')}
              icon={<ShareIcon size={18} color={colors.white} />}
              onPress={() => make(true)}
              disabled={!ready || busy || !picture.available}
              style={styles.flex}
            />
            <Button
              variant="outline"
              label={t('cardSave')}
              onPress={() => make(false)}
              disabled={!ready || busy || !picture.available}
              style={styles.flex}
            />
          </Row>
          {said ? (
            <Row style={styles.gap}>
              {bad ? null : <CheckIcon size={18} color={colors.primary2} />}
              <UIText style={[styles.said, bad && styles.bad]}>
                {t(said)}
              </UIText>
            </Row>
          ) : null}
          {picture.available ? null : (
            <UIText style={styles.bad}>{t('cardErrOld')}</UIText>
          )}

          <UIText style={styles.label}>{t('cardShape')}</UIText>
          <Row style={styles.wrap}>
            {SHAPE_NAMES.map(([s, name]) => (
              <Chip
                key={s}
                label={t(name)}
                active={s === shown}
                onPress={() => setShape(s)}
              />
            ))}
          </Row>

          {poster ? (
            <>
              <UIText style={styles.label}>{t('cardWords')}</UIText>
              <TextInput
                value={line}
                onChangeText={setLine}
                placeholder={t('cardLine')}
                placeholderTextColor={colors.muted}
                maxLength={60}
                style={[styles.input, isRtlLang(lang) && styles.rtl]}
              />
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder={t('cardYourWords')}
                placeholderTextColor={colors.muted}
                maxLength={120}
                multiline
                style={[
                  styles.input,
                  styles.inputBig,
                  isRtlLang(lang) && styles.rtl,
                ]}
              />
              <Row style={styles.wrap}>
                <Chip
                  label={t('cardLive')}
                  active={live}
                  onPress={() => setLive(v => !v)}
                />
                {story && shown !== 'thumb' ? (
                  <Chip
                    label={t('storyLesson')}
                    active={note}
                    onPress={() => setNote(v => !v)}
                  />
                ) : null}
              </Row>
            </>
          ) : (
            <>
              {hasBoth ? (
                <>
                  <UIText style={styles.label}>{t('cardShow')}</UIText>
                  <Row style={styles.wrap}>
                    {(
                      [
                        ['cardBoth', true, true],
                        ['cardArabic', true, false],
                        ['cardMeaning', false, true],
                      ] as [StringKey, boolean, boolean][]
                    ).map(([name, a, m]) => (
                      <Chip
                        key={name}
                        label={t(name)}
                        active={withArabic === a && meaning === m}
                        onPress={() => {
                          setArabic(a);
                          setMeaning(m);
                        }}
                      />
                    ))}
                  </Row>
                </>
              ) : null}
              {of.kind === 'ayah' && surah ? (
                <>
                  <UIText style={styles.label}>{t('cardVerses')}</UIText>
                  <Row style={styles.verses}>
                    <Step
                      label="−"
                      name={t('cardFewer')}
                      disabled={last <= of.ayah}
                      onPress={() => setLast(n => n - 1)}
                    />
                    <Text style={styles.range}>
                      {digits(of.ayah, lang)}
                      {last > of.ayah ? ` – ${digits(last, lang)}` : ''}
                    </Text>
                    <Step
                      label="+"
                      name={t('cardMore')}
                      disabled={
                        last >= surah.ayahs || last >= of.ayah + VERSES - 1
                      }
                      onPress={() => setLast(n => n + 1)}
                    />
                  </Row>
                </>
              ) : null}
            </>
          )}

          <UIText style={styles.label}>{t('cardColour')}</UIText>
          <Row style={styles.looks}>
            {LOOKS.map(l => (
              <Pressable
                key={l.id}
                onPress={() => setLook(l.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: l.id === lookId }}
                accessibilityLabel={`${t('cardColour')} ${l.id}`}
                style={[styles.swatch, l.id === lookId && styles.picked]}
              >
                <LinearGradient colors={l.bg} style={styles.swatchIn}>
                  <Text style={[styles.swatchText, { color: l.gold }]}>✦</Text>
                </LinearGradient>
              </Pressable>
            ))}
          </Row>
          <UIText style={styles.label}>{t('cardPicture')}</UIText>
        </View>
        <FlatList
          horizontal
          data={arts}
          keyExtractor={a => a ?? 'none'}
          initialNumToRender={7}
          windowSize={5}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.shelf}
          extraData={art}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => setArt(item)}
              accessibilityRole="button"
              accessibilityState={{ selected: item === art }}
              style={[styles.art, item === art && styles.picked]}
            >
              {item ? (
                <WaqiaArt art={item} size={64} radius={12} />
              ) : (
                <View style={styles.plain}>
                  <Text style={styles.plainText}>{t('cardPlain')}</Text>
                </View>
              )}
            </Pressable>
          )}
        />
      </ScrollView>
    </View>
  );
}

/** Shown a moment late, as the text settles into its size within a few frames. */
function TooLong({ tall }: { tall: boolean }) {
  const { t } = useApp();
  const [on, setOn] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setOn(true), 900);
    return () => clearTimeout(timer);
  }, []);
  return on ? (
    <UIText style={styles.bad}>
      {t(tall ? 'cardTooLong' : 'cardTooLongTall')}
    </UIText>
  ) : null;
}

function Step({
  label,
  name,
  disabled,
  onPress,
}: {
  label: string;
  name: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={name}
      style={[styles.step, disabled && styles.off]}
    >
      <Text style={styles.stepText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  gap: { gap: 10 },
  stage: { paddingVertical: 16, minHeight: 200, justifyContent: 'center' },
  page: { paddingHorizontal: 16, gap: 10 },
  hint: { color: colors.muted, fontSize: 13, lineHeight: 20 },
  said: { color: colors.primary2, fontSize: 13.5, flex: 1, lineHeight: 21 },
  bad: { color: colors.danger, fontSize: 13.5, lineHeight: 21 },
  label: {
    color: colors.primary,
    fontSize: 14.5,
    fontWeight: '800',
    marginTop: 8,
  },
  wrap: { flexWrap: 'wrap', gap: 8 },
  looks: { flexWrap: 'wrap', gap: 6 },
  verses: { gap: 16 },
  range: { color: colors.text, fontSize: 17, fontWeight: '700' },
  step: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  off: { opacity: 0.35 },
  stepText: { color: colors.white, fontSize: 21, fontWeight: '700' },
  input: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.goldLine,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15.5,
    color: colors.text,
  },
  inputBig: { fontSize: 18, fontWeight: '700', minHeight: 56 },
  rtl: { textAlign: 'right' },
  swatch: { borderRadius: 25, borderWidth: 3, borderColor: 'transparent' },
  swatchIn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.goldLine,
  },
  swatchText: { fontSize: 17 },
  picked: { borderColor: colors.gold },
  shelf: { paddingHorizontal: 14, paddingTop: 10, gap: 4 },
  art: { borderRadius: 16, borderWidth: 3, borderColor: 'transparent' },
  plain: {
    width: 64,
    height: 64,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  plainText: { color: colors.primary, fontSize: 12.5, fontWeight: '700' },
});
