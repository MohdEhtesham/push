import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextStyle,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAyah, liveQuranTr, quranTrRtl } from '../api';
import { useApp } from '../AppContext';
import { ListIcon, SwapIcon } from '../components/Icons';
import { ItemActions } from '../components/ItemActions';
import { HearButton } from '../components/KidsHear';
import { LiveHeaderButton } from '../components/LiveButton';
import { Button, Chip, NumberBadge, Row, UIText } from '../components/ui';
import { hifz } from '../hifz';
import { useAsync } from '../hooks';
import { digits } from '../i18n';
import { pageTurned } from '../khatm';
import {
  juzStart,
  Layout,
  layoutFor,
  mushafPage,
  mushafText,
  mushafVerseWords,
  pageEm,
  Row as LineRow,
  savedPage,
  Word,
  wordGap,
} from '../mushaf';
import { useKeepAwakeWhileFocused } from '../keepAwake';
import { SURAHS, surahTitle } from '../quranText';
import { colors, dirText } from '../theme';
import type { MushafStyle, QuranTr, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Mushaf'>;

const PAPER = '#FCF8EC';
const DESK = '#E9E1CB';
const INK = '#1D1B14';
const ar = (n: number) => digits(n, 'ar');
/** Urdu (extended Arabic-Indic) digits, as printed in Indo-Pak mushafs. */
const urdu = (n: number) =>
  String(n).replace(/[0-9]/g, d => String.fromCharCode(0x06f0 + Number(d)));
const clampPage = (p: number, count: number) =>
  Math.min(count, Math.max(1, Math.round(p) || 1));

/** DigitalKhatt typefaces, one per edition (android/app/src/main/assets/fonts). */
const FONT: Record<MushafStyle, string> = {
  indopak: 'DigitalKhattIndoPak',
  madani: 'DigitalKhattNewMadina',
};
const ROWS = 15;
/** Room a line needs, from its highest marks to its lowest letters, in em. */
const LINE_EM = 2;
/**
 * These fonts' highest marks and lowest letters reach a little past the line box, and Android
 * cuts off what a text view draws outside its box: this padding, in em, keeps them whole.
 */
const INK_PAD = 0.3;
/**
 * Height of a word's text view, in em: the fonts' line box (ascent 1.5 + descent 0.7, the same
 * in both) and the padding. It is given outright because a text view measured inside a shorter
 * row is cut down to the row's height, which would cut off the kasras and the lower letters.
 */
const WORD_H = 1.5 + 0.7 + 2 * INK_PAD;
/** Space between the lines and the gold rules above and below them. */
const BODY_PAD = 6;
/**
 * Some letters, such as an initial kaf or a final seen, reach up to 0.27 em past the width the
 * font gives their word, and Android also cuts off what a text view draws past its sides (there
 * padding does not help). So each word's view is this much wider on both sides, in em, with the
 * word centred in it, and a negative margin of the same size keeps the printed spacing.
 */
const WORD_PAD = 0.4;
/** Text size of the verse in the verse sheet. */
const SHEET_SIZE = 24;

type Selected = { surah: number; ayah: number; words: Word[] };
const keyOf = (surah: number, ayah: number) => `${surah}:${ayah}`;
const otherStyle = (s: MushafStyle): MushafStyle =>
  s === 'indopak' ? 'madani' : 'indopak';

export default function MushafScreen({ route, navigation }: Props) {
  const { t, lang, settings, update } = useApp();
  // The screen stays on while reading.
  useKeepAwakeWhileFocused();
  const insets = useSafeAreaInsets();
  const [style, setStyle] = useState<MushafStyle>(settings.mushafStyle);
  const layout = layoutFor(style);
  const count = layout.count;
  const [page, setPage] = useState(() => {
    const p = route.params;
    if (p?.surah) return layout.pageOf(p.surah, p.ayah ?? 1);
    return clampPage(p?.page ?? savedPage(settings, style) ?? 1, count);
  });
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [indexOpen, setIndexOpen] = useState(false);
  const listRef = useRef<FlatList<number>>(null);

  // Pages turn right to left like a printed mushaf: page 1 is the right-most item, so the
  // list holds the pages in reverse order and the next page comes in from the left.
  const pages = useMemo(
    () => Array.from({ length: count }, (_, i) => count - i),
    [count],
  );
  const indexOfPage = useCallback((p: number) => count - p, [count]);

  const surah = SURAHS[layout.pageStart(page).surah - 1];

  const switchStyle = useCallback(
    (next: MushafStyle) => {
      if (next === style) return;
      // Open the other edition at the first verse of this page.
      const start = layout.pageStart(page);
      setSelected(null);
      setIndexOpen(false);
      setStyle(next);
      setPage(layoutFor(next).pageOf(start.surah, start.ayah));
      update({ mushafStyle: next });
    },
    [style, layout, page, update],
  );

  useLayoutEffect(() => {
    navigation.setOptions({
      title: surahTitle(surah, lang),
      headerRight: headerActions({
        styleLabel: t(style === 'indopak' ? 'styleIndopak' : 'styleMadani'),
        styleHint: t('switchStyle'),
        onStyle: () => switchStyle(otherStyle(style)),
        indexLabel: t('index'),
        onIndex: () => setIndexOpen(true),
      }),
    });
  }, [navigation, surah, lang, t, style, switchStyle]);

  // A plan to finish the Quran (khatm.ts) moves on as its pages are read and turned.
  const khatm = useRef(settings.khatm);
  khatm.current = settings.khatm;
  const open = useRef({ page, style, at: Date.now() });
  useEffect(() => {
    const was = open.current;
    open.current = { page, style, at: Date.now() };
    if (was.style !== style || was.page === page) return;
    const next = pageTurned(
      khatm.current,
      style,
      was.page,
      page,
      Date.now() - was.at,
      new Date(),
    );
    if (next) update({ khatm: next });
  }, [page, style, update]);
  // A verse being heard ends with the page.
  useEffect(() => () => hifz.stop(), []);

  // Remember the page a moment after it stops changing.
  useEffect(() => {
    const id = setTimeout(
      () =>
        update(
          style === 'indopak'
            ? { lastPageIndopak: page, readMode: 'book' }
            : { lastPage: page, readMode: 'book' },
        ),
      600,
    );
    return () => clearTimeout(id);
  }, [page, style, update]);

  const onPageSettled = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (!box) return;
      const next = clampPage(
        count - Math.round(e.nativeEvent.contentOffset.x / box.w),
        count,
      );
      setPage(p => {
        if (p !== next) setSelected(null);
        return next;
      });
    },
    [box, count],
  );

  const jump = useCallback(
    (p: number) => {
      const target = clampPage(p, count);
      setIndexOpen(false);
      setSelected(null);
      setPage(target);
      listRef.current?.scrollToIndex({
        index: indexOfPage(target),
        animated: false,
      });
    },
    [count, indexOfPage],
  );

  // Opened again from another screen with a new verse or page: go there.
  const params = useRef(route.params);
  useEffect(() => {
    if (params.current === route.params) return;
    params.current = route.params;
    const p = route.params;
    if (p?.surah) jump(layout.pageOf(p.surah, p.ayah ?? 1));
    else if (p?.page) jump(p.page);
  }, [route.params, layout, jump]);

  const tipSeen = settings.bookTipSeen;
  const onSelect = useCallback(
    (sel: Selected) => {
      setSelected(cur =>
        cur && cur.surah === sel.surah && cur.ayah === sel.ayah ? null : sel,
      );
      if (!tipSeen) update({ bookTipSeen: true });
    },
    [tipSeen, update],
  );

  const selectedKey = selected ? keyOf(selected.surah, selected.ayah) : null;

  return (
    <View
      style={styles.root}
      onLayout={e => {
        const { width: w, height: h } = e.nativeEvent.layout;
        setBox(b => (b && b.w === w && b.h === h ? b : { w, h }));
      }}
    >
      {box ? (
        <FlatList
          ref={listRef}
          key={`${style}:${box.w}x${box.h}`}
          data={pages}
          keyExtractor={String}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          getItemLayout={(_, index) => ({
            length: box.w,
            offset: box.w * index,
            index,
          })}
          initialScrollIndex={indexOfPage(page)}
          initialNumToRender={1}
          maxToRenderPerBatch={2}
          windowSize={3}
          extraData={selectedKey}
          onMomentumScrollEnd={onPageSettled}
          renderItem={({ item }) => (
            <BookPage
              mushaf={style}
              n={item}
              width={box.w}
              height={box.h}
              bottomInset={insets.bottom}
              selectedKey={selectedKey}
              onSelect={onSelect}
            />
          )}
        />
      ) : null}

      {!tipSeen ? (
        <Pressable
          style={[styles.tip, { bottom: insets.bottom + 46 }]}
          onPress={() => update({ bookTipSeen: true })}
        >
          <UIText style={styles.tipText}>{t('bookTip')}</UIText>
          <Text style={styles.tipClose}>✕</Text>
        </Pressable>
      ) : null}

      {selected ? (
        <AyahSheet
          selected={selected}
          mushaf={style}
          onClose={() => setSelected(null)}
          onOpen={tr => {
            const target = selected;
            setSelected(null);
            if (settings.quranTr === 'none') update({ quranTr: tr });
            navigation.navigate('Surah', {
              n: target.surah,
              ayah: target.ayah,
            });
          }}
        />
      ) : null}

      <IndexModal
        visible={indexOpen}
        layout={layout}
        page={page}
        onClose={() => setIndexOpen(false)}
        onJump={jump}
        onStyle={switchStyle}
      />
    </View>
  );
}

/** Header buttons (edition, index); built outside the screen so they are not remade each render. */
function headerActions(a: {
  styleLabel: string;
  styleHint: string;
  onStyle: () => void;
  indexLabel: string;
  onIndex: () => void;
}) {
  return () => (
    <View style={styles.headerActions}>
      <LiveHeaderButton />
      <Pressable
        onPress={a.onStyle}
        hitSlop={8}
        accessibilityLabel={a.styleHint}
        style={styles.stylePill}
      >
        <SwapIcon size={15} color={colors.goldSoft} />
        <Text style={styles.stylePillText}>{a.styleLabel}</Text>
      </Pressable>
      <Pressable
        onPress={a.onIndex}
        hitSlop={14}
        accessibilityLabel={a.indexLabel}
      >
        <ListIcon size={24} color={colors.white} />
      </Pressable>
    </View>
  );
}

/* ------------------------------- One page ------------------------------- */

type PageProps = {
  mushaf: MushafStyle;
  n: number;
  width: number;
  height: number;
  bottomInset: number;
  selectedKey: string | null;
  /** Without it the words cannot be tapped (as on the live recitation screen). */
  onSelect?: (sel: Selected) => void;
};

/**
 * A page of the book, set line for line as printed, in a gold frame. Each verse line is spread
 * to its printed width by the space between its words. The text size comes from the widest line
 * of the page, measured ahead of time, so nothing has to be measured on the phone.
 * The live recitation screen shows the same page, with the verse being read marked.
 */
export const BookPage = memo(function BookPage({
  mushaf,
  n,
  width,
  height,
  bottomInset,
  selectedKey,
  onSelect,
}: PageProps) {
  const rows = useMemo(() => mushafPage(mushaf, n), [mushaf, n]);
  const [body, setBody] = useState<{ w: number; h: number } | null>(null);
  const layout = layoutFor(mushaf);
  const font = FONT[mushaf];
  const surah = layout.pageStart(n).surah;
  const juz = layout.juzOfPage(n);

  return (
    <View
      style={[
        styles.pageWrap,
        { width, height, paddingBottom: 8 + bottomInset },
      ]}
    >
      <View style={styles.paper}>
        <View style={styles.frame}>
          <View style={styles.pageHead}>
            <Text
              style={[styles.headName, { fontFamily: font }]}
              numberOfLines={1}
              allowFontScaling={false}
            >
              {mushafText(mushaf).surahNames[surah - 1]}
            </Text>
            {mushaf === 'indopak' ? (
              <Text
                style={styles.headPara}
                allowFontScaling={false}
              >{`پارہ ${urdu(juz)}`}</Text>
            ) : (
              <Text
                style={[styles.headJuz, { fontFamily: font }]}
                allowFontScaling={false}
              >
                {`الجزء ${ar(juz)}`}
              </Text>
            )}
          </View>
          <View style={styles.rule} />
          <View
            style={styles.body}
            onLayout={e => {
              const { width: w, height: h } = e.nativeEvent.layout;
              setBody(b => (b && b.w === w && b.h === h ? b : { w, h }));
            }}
          >
            {body ? (
              <Lines
                rows={rows}
                font={font}
                em={pageEm(mushaf, n)}
                gap={wordGap(mushaf)}
                opening={n <= 2}
                box={body}
                selectedKey={selectedKey}
                onSelect={onSelect}
                verse={(s, a) => mushafVerseWords(mushaf, s, a)}
              />
            ) : null}
          </View>
          <View style={styles.rule} />
          <View style={styles.pageFoot}>
            <View style={styles.pageNoStar} />
            <View style={[styles.pageNoStar, styles.rotated]} />
            <Text style={styles.pageNo} allowFontScaling={false}>
              {ar(n)}
            </Text>
          </View>
        </View>
        <Corner style={styles.cornerTL} />
        <Corner style={styles.cornerTR} />
        <Corner style={styles.cornerBL} />
        <Corner style={styles.cornerBR} />
      </View>
    </View>
  );
});

function Lines({
  rows,
  font,
  em,
  gap,
  opening,
  box,
  selectedKey,
  onSelect,
  verse,
}: {
  rows: LineRow[];
  font: string;
  em: number;
  gap: number;
  opening: boolean;
  box: { w: number; h: number };
  selectedKey: string | null;
  onSelect?: (sel: Selected) => void;
  verse: (surah: number, ayah: number) => Word[];
}) {
  const select = onSelect;
  // The measured box includes the body's padding; the lines go inside it.
  const rowH = (box.h - BODY_PAD * 2) / ROWS;
  // Fit the widest line with a little room to spare, and keep lines from touching.
  const size = Math.min((box.w * 0.985) / em, rowH / LINE_EM);
  const lineW = size * em;
  const pad = size * WORD_PAD;
  const text: TextStyle = {
    fontFamily: font,
    fontSize: size,
    color: INK,
    includeFontPadding: false,
    paddingVertical: size * INK_PAD,
    height: size * WORD_H,
    textAlign: 'center',
  };

  /**
   * One line of words, right to left. The words keep the widths the font gives them, and the
   * room left in the line is shared out between them, as in a justified printed line. A row
   * with no width of its own (a Bismillah) is as wide as its words with the smallest gap.
   */
  const line = (
    key: number,
    surah: number,
    words: Word[],
    width: number | null,
    press: (w: Word) => (() => void) | undefined,
  ) => {
    const inked = words.reduce((sum, w) => sum + w.w, 0) * size;
    const rowW =
      width === null ? inked + gap * size * (words.length - 1) : lineW * width;
    const space = words.length > 1 ? (rowW - inked) / (words.length - 1) : 0;
    // Where the selected verse runs in this line, from its right end.
    let from = -1;
    let to = -1;
    let x = 0;
    for (const w of words) {
      if (selectedKey === keyOf(surah, w.ayah)) {
        if (from < 0) from = x;
        to = x + w.w * size;
      }
      x += w.w * size + space;
    }
    return (
      <View
        key={key}
        style={[
          styles.lineRow,
          { height: rowH, width: rowW, columnGap: Math.max(0, space - 1) },
          words.length === 1 && styles.centred,
        ]}
      >
        {from >= 0 ? (
          <View
            pointerEvents="none"
            style={[
              styles.selected,
              { right: from - size * 0.12, width: to - from + size * 0.24 },
            ]}
          />
        ) : null}
        {words.map((w, j) => (
          <Text
            key={j}
            allowFontScaling={false}
            style={[
              text,
              { width: w.w * size + 2 * pad, marginHorizontal: -pad },
              w.mark && styles.mark,
            ]}
            onPress={press(w)}
          >
            {w.text}
          </Text>
        ))}
      </View>
    );
  };

  return (
    <View style={[styles.lines, { width: lineW }, opening && styles.opening]}>
      {rows.map((row, i) => {
        if (row.kind === 'title')
          return (
            <Title
              key={i}
              name={row.name}
              font={font}
              size={size}
              height={rowH}
            />
          );
        if (row.kind === 'bismillah') {
          const ayah = row.ayah;
          return line(i, row.surah, row.words, row.width, () =>
            ayah !== null && select
              ? () => select({ surah: row.surah, ayah, words: row.words })
              : undefined,
          );
        }
        return line(i, row.surah, row.words, row.width, w =>
          select
            ? () =>
                select({
                  surah: row.surah,
                  ayah: w.ayah,
                  words: verse(row.surah, w.ayah),
                })
            : undefined,
        );
      })}
    </View>
  );
}

/** Surah title line: a double gold frame with a small star at each end, one line high. */
function Title({
  name,
  font,
  size,
  height,
}: {
  name: string;
  font: string;
  size: number;
  height: number;
}) {
  // The frame takes about 8 points; the name, with its padding, must fit in what is left.
  const nameSize = Math.min(size * 0.9, (height - 8) / 2.4);
  return (
    <View style={[styles.titleRow, { height }]}>
      <View style={styles.band}>
        <View style={styles.bandInner}>
          <Star size={9} />
          <Text
            allowFontScaling={false}
            style={[
              styles.bandText,
              {
                fontFamily: font,
                fontSize: nameSize,
                paddingVertical: nameSize * 0.1,
              },
            ]}
          >
            {name}
          </Text>
          <Star size={9} />
        </View>
      </View>
    </View>
  );
}

/* ------------------------------- Ornaments ------------------------------- */

/** Eight-pointed star made of two squares, the same motif as the number badges. */
function Star({ size, color = colors.gold }: { size: number; color?: string }) {
  return (
    <View style={[styles.starBox, { width: size * 1.45, height: size * 1.45 }]}>
      <View
        style={[
          styles.starSquare,
          { width: size, height: size, backgroundColor: color },
        ]}
      />
      <View
        style={[
          styles.starSquare,
          styles.rotated,
          { width: size, height: size, backgroundColor: color },
        ]}
      />
    </View>
  );
}

function Corner({ style }: { style: object }) {
  return (
    <View style={[styles.corner, style]} pointerEvents="none">
      <Star size={9} />
    </View>
  );
}

/* ------------------------------- Verse sheet ------------------------------- */

function AyahSheet({
  selected,
  mushaf,
  onClose,
  onOpen,
}: {
  selected: Selected;
  mushaf: MushafStyle;
  onClose: () => void;
  onOpen: (tr: QuranTr) => void;
}) {
  const { t, lang, settings } = useApp();
  const insets = useSafeAreaInsets();
  // Arabic readers have no translation chosen: show them the Tafsir al-Muyassar instead.
  // In Stream mode (a live made with another app, which copies the whole screen) only a
  // translation that may go on a stream. The app's own live never copies this sheet: a Modal
  // is a window of its own.
  const tr: QuranTr = settings.streamMode
    ? liveQuranTr(settings.quranTr)
    : settings.quranTr === 'none'
    ? 'ar.muyassar'
    : settings.quranTr;
  const { surah, ayah, words } = selected;
  const text = words.map(w => w.text).join(' ');
  const q = useAsync(() => getAyah(`${surah}:${ayah}`, tr), [surah, ayah, tr]);
  const s = SURAHS[surah - 1];
  const rtlTr = quranTrRtl(tr);
  const trText = q.data?.tr === tr ? q.data.translation : '';

  // Share the standard Uthmani text once it has loaded: every phone can show it.
  const share = () =>
    Share.share({
      message: [
        q.data?.arabic || text,
        trText,
        `— ${lang === 'hi' ? surahTitle(s, lang) : s.en} ${surah}:${ayah}`,
      ]
        .filter(Boolean)
        .join('\n\n'),
    });

  return (
    <Modal
      visible
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.sheetRoot}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel={t('close')}
        />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.grabber} />
          <UIText style={styles.sheetRef}>
            {surahTitle(s, lang)} · {digits(surah, lang)}:{digits(ayah, lang)}
          </UIText>
          <ScrollView
            style={styles.sheetScroll}
            contentContainerStyle={styles.sheetScrollContent}
          >
            {/* Word by word, like the page, so that no letter is cut off at a line's ends. */}
            <View
              style={[
                styles.sheetWords,
                { columnGap: wordGap(mushaf) * SHEET_SIZE * 1.5 },
              ]}
            >
              {words.map((w, i) => (
                <Text
                  key={i}
                  allowFontScaling={false}
                  style={[
                    styles.sheetWord,
                    {
                      fontFamily: FONT[mushaf],
                      width: (w.w + 2 * WORD_PAD) * SHEET_SIZE,
                    },
                    w.mark && styles.mark,
                  ]}
                >
                  {w.text}
                </Text>
              ))}
            </View>
            {trText ? (
              <Text
                style={[
                  styles.sheetTr,
                  dirText(rtlTr),
                  rtlTr && styles.sheetTrRtl,
                ]}
              >
                {trText}
              </Text>
            ) : q.error ? (
              <UIText style={styles.sheetMuted}>{t('loadError')}</UIText>
            ) : (
              <ActivityIndicator color={colors.primary} />
            )}
          </ScrollView>
          <Row style={styles.sheetIcons}>
            <ItemActions
              mark={{ k: 'q', surah, ayah, text: q.data?.arabic || text }}
              card={{ kind: 'ayah', surah, ayah }}
              onShare={share}
              before={onClose}
            />
          </Row>
          <Row style={styles.sheetActions}>
            {hifz.available ? (
              <View style={styles.flex}>
                <HearButton of={{ surah, ayahs: [ayah] }} />
              </View>
            ) : null}
            <Button
              label={t('openWithTranslation')}
              onPress={() => onOpen(tr)}
              style={styles.flex}
            />
          </Row>
        </View>
      </View>
    </Modal>
  );
}

/* ------------------------------- Index ------------------------------- */

const ROW_H = 66;
const JUZ = Array.from({ length: 30 }, (_, i) => i + 1);

function IndexModal({
  visible,
  layout,
  page,
  onClose,
  onJump,
  onStyle,
}: {
  visible: boolean;
  layout: Layout;
  page: number;
  onClose: () => void;
  onJump: (page: number) => void;
  onStyle: (style: MushafStyle) => void;
}) {
  const { t, lang } = useApp();
  const [tab, setTab] = useState<'surah' | 'juz'>('surah');
  const currentSurah = layout.pageStart(page).surah;
  const currentJuz = layout.juzOfPage(page);
  const rowLayout = (_: unknown, index: number) => ({
    length: ROW_H,
    offset: ROW_H * index,
    index,
  });

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.indexRoot}>
        <Row style={styles.indexHead}>
          <UIText style={styles.indexTitle}>{t('index')}</UIText>
          <Pressable
            onPress={onClose}
            hitSlop={12}
            accessibilityLabel={t('close')}
          >
            <Text style={styles.indexClose}>✕</Text>
          </Pressable>
        </Row>
        <Row style={styles.indexStyles}>
          <UIText style={styles.indexStyleLabel}>{t('mushafStyle')}</UIText>
          <Chip
            label={t('styleIndopak')}
            active={layout.style === 'indopak'}
            onPress={() => onStyle('indopak')}
          />
          <Chip
            label={t('styleMadani')}
            active={layout.style === 'madani'}
            onPress={() => onStyle('madani')}
          />
        </Row>
        <Row style={styles.indexTabs}>
          <Chip
            label={t('surahsTab')}
            active={tab === 'surah'}
            onPress={() => setTab('surah')}
          />
          <Chip
            label={t('juzTab')}
            active={tab === 'juz'}
            onPress={() => setTab('juz')}
          />
        </Row>
        {tab === 'surah' ? (
          <FlatList
            key={`surah:${layout.style}`}
            data={SURAHS}
            keyExtractor={s => String(s.n)}
            getItemLayout={rowLayout}
            initialScrollIndex={Math.max(0, currentSurah - 3)}
            renderItem={({ item }) => {
              const p = layout.surahStartPage(item.n);
              return (
                <IndexRow
                  n={item.n}
                  title={surahTitle(item, lang)}
                  sub={t('versesCount', { n: item.ayahs })}
                  side={t('pageN', { n: p })}
                  active={item.n === currentSurah}
                  onPress={() => onJump(p)}
                />
              );
            }}
          />
        ) : (
          <FlatList
            key={`juz:${layout.style}`}
            data={JUZ}
            keyExtractor={String}
            getItemLayout={rowLayout}
            initialScrollIndex={Math.max(0, currentJuz - 3)}
            renderItem={({ item }) => {
              const start = juzStart(item);
              const p = layout.juzStartPage(item);
              return (
                <IndexRow
                  n={item}
                  title={t('juzN', { n: item })}
                  sub={`${surahTitle(SURAHS[start.surah - 1], lang)} · ${t(
                    'verse',
                    { n: start.ayah },
                  )}`}
                  side={t('pageN', { n: p })}
                  active={item === currentJuz}
                  onPress={() => onJump(p)}
                />
              );
            }}
          />
        )}
      </View>
    </Modal>
  );
}

function IndexRow({
  n,
  title,
  sub,
  side,
  active,
  onPress,
}: {
  n: number;
  title: string;
  sub: string;
  side: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      android_ripple={{ color: colors.primarySoft }}
      style={[styles.indexRow, active && styles.indexRowActive]}
    >
      <Row style={styles.indexRowInner}>
        <NumberBadge n={n} size={34} />
        <View style={styles.flex}>
          <UIText style={styles.indexName} numberOfLines={1}>
            {title}
          </UIText>
          <UIText style={styles.indexSub} numberOfLines={1}>
            {sub}
          </UIText>
        </View>
        <UIText style={styles.indexSide}>{side}</UIText>
      </Row>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: DESK },
  flex: { flex: 1 },
  rotated: { transform: [{ rotate: '45deg' }] },
  // Behind the words of the selected verse in a line.
  selected: {
    position: 'absolute',
    top: 2,
    bottom: 2,
    borderRadius: 4,
    backgroundColor: 'rgba(201,162,75,0.28)',
  },
  mark: { color: colors.primary2 },

  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  stylePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: 'rgba(240,226,190,0.55)',
    borderRadius: 14,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  stylePillText: { color: colors.goldSoft, fontSize: 12.5, fontWeight: '700' },

  pageWrap: { paddingHorizontal: 10, paddingTop: 10 },
  paper: {
    flex: 1,
    backgroundColor: PAPER,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#D9C99A',
    padding: 6,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  frame: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: colors.gold,
    borderRadius: 3,
    paddingHorizontal: 12,
  },
  pageHead: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    height: 40,
    paddingHorizontal: 4,
    gap: 12,
  },
  // As wide as the header allows, so that a final letter's tail is not cut off.
  headName: {
    fontSize: 14,
    color: colors.primary,
    includeFontPadding: false,
    paddingVertical: 4,
    flex: 1,
    textAlign: 'right',
  },
  headJuz: {
    fontSize: 14,
    color: colors.primary,
    includeFontPadding: false,
    paddingVertical: 4,
  },
  headPara: { fontSize: 14, color: colors.primary, fontWeight: '700' },
  rule: {
    height: 1,
    backgroundColor: 'rgba(201,162,75,0.55)',
    marginHorizontal: 4,
  },
  body: { flex: 1, paddingVertical: BODY_PAD },
  pageFoot: { height: 34, alignItems: 'center', justifyContent: 'center' },
  pageNoStar: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderWidth: 1,
    borderColor: colors.gold,
    backgroundColor: PAPER,
  },
  pageNo: { fontSize: 12, color: colors.primary, fontWeight: '700' },
  corner: { position: 'absolute' },
  cornerTL: { top: -1, left: -1 },
  cornerTR: { top: -1, right: -1 },
  cornerBL: { bottom: -1, left: -1 },
  cornerBR: { bottom: -1, right: -1 },
  starSquare: { position: 'absolute' },
  starBox: { alignItems: 'center', justifyContent: 'center' },

  // Lines run right to left whatever the phone's language.
  lines: { flex: 1, alignSelf: 'center', direction: 'ltr' },
  opening: { justifyContent: 'center' },
  // Words run right to left and are spread over the row; a row narrower than the page is centred.
  lineRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'center',
  },
  centred: { justifyContent: 'center' },
  titleRow: { justifyContent: 'center' },
  band: {
    borderWidth: 1.5,
    borderColor: colors.gold,
    borderRadius: 4,
    padding: 2,
  },
  bandInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(201,162,75,0.7)',
    borderRadius: 2,
    backgroundColor: colors.goldSoft,
    paddingHorizontal: 8,
  },
  bandText: {
    color: colors.primary,
    textAlign: 'center',
    flex: 1,
    includeFontPadding: false,
  },

  tip: {
    position: 'absolute',
    left: 24,
    right: 24,
    backgroundColor: 'rgba(11,61,46,0.94)',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tipText: { flex: 1, color: colors.white, fontSize: 13.5, lineHeight: 20 },
  tipClose: { color: colors.goldSoft, fontSize: 15, fontWeight: '700' },

  sheetRoot: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  sheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 18,
    paddingTop: 8,
    gap: 10,
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
  },
  sheetRef: { fontSize: 14, fontWeight: '800', color: colors.gold },
  sheetScroll: { maxHeight: 380 },
  sheetScrollContent: { gap: 10, paddingBottom: 4 },
  // Right to left whatever the phone's language, as on the page.
  sheetWords: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    direction: 'ltr',
    paddingVertical: SHEET_SIZE * 0.3,
  },
  // Lines may come closer than the text views are tall: the marks above and below have room.
  sheetWord: {
    fontSize: SHEET_SIZE,
    color: INK,
    includeFontPadding: false,
    paddingVertical: SHEET_SIZE * INK_PAD,
    height: SHEET_SIZE * WORD_H,
    marginVertical: -SHEET_SIZE * 0.25,
    marginHorizontal: -SHEET_SIZE * WORD_PAD,
    textAlign: 'center',
  },
  sheetTr: { color: '#2C3A33', fontSize: 15.5, lineHeight: 25 },
  sheetTrRtl: { fontSize: 18, lineHeight: 34 },
  sheetMuted: { color: colors.muted, fontSize: 14 },
  sheetIcons: { justifyContent: 'center', marginTop: 12 },
  sheetActions: { gap: 10 },

  indexRoot: { flex: 1, backgroundColor: colors.bg },
  indexHead: {
    backgroundColor: colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 16,
    justifyContent: 'space-between',
  },
  indexTitle: { color: colors.white, fontSize: 18, fontWeight: '800' },
  indexClose: { color: colors.white, fontSize: 18, fontWeight: '700' },
  indexStyles: {
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 12,
    flexWrap: 'wrap',
  },
  indexStyleLabel: {
    fontSize: 13.5,
    color: colors.muted,
    fontWeight: '700',
    marginEnd: 4,
  },
  indexTabs: { gap: 8, padding: 12 },
  indexRow: {
    height: ROW_H,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  indexRowActive: { backgroundColor: colors.goldSoft },
  indexRowInner: { gap: 12 },
  indexName: { fontSize: 15.5, fontWeight: '700', color: colors.text },
  indexSub: { fontSize: 12.5, color: colors.muted, marginTop: 2 },
  indexSide: { fontSize: 12.5, color: colors.primary2, fontWeight: '700' },
});
