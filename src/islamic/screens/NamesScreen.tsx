import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { useLiveScroll } from '../appLive';
import { NumberBadge } from '../components/ui';
import { AllahName, nameLines, NAMES } from '../names';
import { colors, shadow } from '../theme';

export default function NamesScreen() {
  const { lang, rtl } = useApp();
  const insets = useSafeAreaInsets();
  // While the app's screens are live, the list rolls up slowly by itself.
  const scroll = useLiveScroll<FlatList<AllahName>>();
  return (
    <FlatList
      {...scroll}
      style={styles.root}
      data={NAMES}
      keyExtractor={n => String(n.number)}
      numColumns={2}
      columnWrapperStyle={[styles.column, { flexDirection: rtl ? 'row-reverse' : 'row' }]}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
      initialNumToRender={12}
      renderItem={({ item }) => {
        const { say, meaning } = nameLines(item, lang);
        return (
          <View style={styles.card}>
            <NumberBadge n={item.number} size={34} />
            <Text style={styles.arabic}>{item.arabic}</Text>
            {say ? <Text style={styles.translit}>{say}</Text> : null}
            {meaning ? (
              <Text style={[styles.meaning, rtl && styles.meaningRtl]}>{meaning}</Text>
            ) : null}
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 12 },
  column: { gap: 12 },
  card: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 18,
    paddingVertical: 16,
    paddingHorizontal: 10,
    alignItems: 'center',
    borderWidth: 0.8,
    borderColor: colors.goldLine,
    ...shadow,
  },
  // Full width: a centred text sized to itself is measured short on Android and loses a line.
  arabic: {
    alignSelf: 'stretch',
    fontSize: 27,
    lineHeight: 52,
    color: colors.primary,
    textAlign: 'center',
    marginTop: 4,
  },
  translit: {
    alignSelf: 'stretch',
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
  },
  meaning: {
    alignSelf: 'stretch',
    fontSize: 13.5,
    lineHeight: 20,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 3,
  },
  meaningRtl: { fontSize: 16, lineHeight: 28, writingDirection: 'rtl' },
});
