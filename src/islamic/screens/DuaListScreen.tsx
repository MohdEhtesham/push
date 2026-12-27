import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useLayoutEffect, useMemo } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { useLiveScroll } from '../appLive';
import { DuaArt } from '../components/DuaArt';
import { DuaCard } from '../components/DuaCard';
import { HeadingBar } from '../components/HeadingBar';
import { Appear } from '../components/Motion';
import { Button } from '../components/ui';
import { Dua, DUA_CATS, duasOf } from '../duas';
import { useKeepAwakeWhileFocused } from '../keepAwake';
import { colors } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'DuaList'>;

/** Every dua of one kind, one card each. During a live of the app's screens it scrolls itself. */
export default function DuaListScreen({ route, navigation }: Props) {
  const { t, lang } = useApp();
  const insets = useSafeAreaInsets();
  useKeepAwakeWhileFocused();
  const scroll = useLiveScroll<FlatList<Dua>>();
  const cat = DUA_CATS.find(c => c.id === route.params.cat) ?? DUA_CATS[0];
  const all = useMemo(() => duasOf(cat.id), [cat.id]);
  // Opened from a bookmark: that dua, with a button to the rest of its kind.
  const { only } = route.params;
  const one = only ? all.filter(d => d.id === only) : [];
  const duas = one.length ? one : all;

  useLayoutEffect(() => {
    navigation.setOptions({ title: t('duas') });
  }, [navigation, t]);

  // Kept above the duas, not scrolled away with them: during a live or a screen share the page
  // scrolls by itself, and the kind of dua stays in sight.
  const header = (
    <HeadingBar
      id="duaListPattern"
      art={<DuaArt cat={cat.id} size={44} arch />}
      title={cat.title[lang]}
      meta={t('duasCount', { n: duas.length })}
    />
  );

  return (
    <View style={styles.root}>
      {header}
      <FlatList
        {...scroll}
        style={styles.root}
        data={duas}
        keyExtractor={d => d.id}
        renderItem={({ item, index }) => (
          <Appear delay={index < 4 ? 120 + index * 90 : 0}>
            <DuaCard dua={item} />
          </Appear>
        )}
        ListFooterComponent={
          one.length && all.length > 1 ? (
            <Button
              variant="outline"
              label={t('wholeList')}
              onPress={() => navigation.setParams({ only: undefined })}
              style={styles.rest}
            />
          ) : null
        }
        initialNumToRender={4}
        windowSize={7}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  rest: { margin: 16 },
});
