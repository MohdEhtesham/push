import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useLayoutEffect } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { useLiveScroll } from '../appLive';
import { HeadingBar } from '../components/HeadingBar';
import { ChevronIcon } from '../components/Icons';
import { Appear } from '../components/Motion';
import { NumberBadge, Row } from '../components/ui';
import { WaqiaArt } from '../components/WaqiaArt';
import { digits } from '../i18n';
import { bookById, Waqia } from '../library';
import { colors, shadow } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'LibraryBook'>;

/** The first sentence of a story, to show under its title. */
const opening = (w: Waqia) => {
  const p = w.paras[0];
  const end = p.indexOf('।');
  return end > 0 ? p.slice(0, end + 1) : p;
};

/**
 * One book of the library: its stories in order, each with its picture, its title and how it
 * begins. The book's name stays above the list (during a live the list scrolls by itself).
 */
export default function LibraryBookScreen({ route, navigation }: Props) {
  const book = bookById(route.params.book);
  const { t, lang, rtl } = useApp();
  const insets = useSafeAreaInsets();
  const scroll = useLiveScroll<FlatList<Waqia>>();

  useLayoutEffect(() => {
    navigation.setOptions({ title: book.title[lang] });
  }, [navigation, book, lang]);

  const renderItem = ({ item, index }: { item: Waqia; index: number }) => (
    <Appear delay={index < 10 ? index * 40 : 0}>
      <Pressable
        onPress={() =>
          navigation.navigate('Waqia', { book: book.id, id: item.id })
        }
        style={styles.card}
        android_ripple={{ color: colors.primarySoft }}
      >
        <Row style={styles.gap12}>
          <View>
            <WaqiaArt art={item.art} size={52} arch />
            <View style={styles.badge}>
              <NumberBadge n={digits(index + 1, lang)} size={24} />
            </View>
          </View>
          <View style={styles.flex}>
            {/* The stories are in Hindi: left to right whatever the app's language. */}
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.opening} numberOfLines={2}>
              {opening(item)}
            </Text>
          </View>
          <ChevronIcon size={20} color={colors.muted} flip={rtl} />
        </Row>
      </Pressable>
    </Appear>
  );

  return (
    <View style={styles.root}>
      <HeadingBar
        id="libraryBookPattern"
        art={<WaqiaArt art={book.art} size={46} arch />}
        kicker={t('library')}
        title={book.title[lang]}
        meta={t('storiesN', { n: book.waqiat.length })}
      />
      <FlatList
        {...scroll}
        data={book.waqiat}
        keyExtractor={w => w.id}
        renderItem={renderItem}
        initialNumToRender={10}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + 24 },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  gap12: { gap: 12 },
  list: { paddingTop: 4 },
  card: {
    backgroundColor: colors.card,
    marginHorizontal: 14,
    marginTop: 10,
    borderRadius: 16,
    padding: 12,
    borderWidth: 0.8,
    borderColor: colors.goldLine,
    ...shadow,
  },
  badge: { position: 'absolute', bottom: -6, right: -6 },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 24,
    textAlign: 'left',
    writingDirection: 'ltr',
  },
  opening: {
    color: colors.muted,
    fontSize: 13.5,
    lineHeight: 21,
    marginTop: 2,
    textAlign: 'left',
    writingDirection: 'ltr',
  },
});
