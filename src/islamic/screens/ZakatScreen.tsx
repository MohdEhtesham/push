import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { useStreaming } from '../appLive';
import { GoldFrame, Star8 } from '../components/Ornament';
import { RefChips } from '../components/RefChips';
import { Card, Chip, Notice, PatternBg, Row, UIText } from '../components/ui';
import { WaqiaArt } from '../components/WaqiaArt';
import { groupedNumber } from '../format';
import { digits, StringKey } from '../i18n';
import { colors, HERO } from '../theme';
import {
  NISAB,
  readNumber,
  RECEIVERS,
  RECEIVERS_REF,
  Reckoning,
  TOLA,
  Unit,
  UNITS,
  zakat,
  ZAKAT_RULES,
} from '../zakat';

type Entry = {
  goldPrice: string;
  goldUnit: Unit;
  silverPrice: string;
  silverUnit: Unit;
  gold: string;
  karat: number;
  silver: string;
  weight: 'g' | 'tola';
  cash: string;
  owed: string;
  goods: string;
  other: string;
  debts: string;
  by: 'gold' | 'silver';
  reckoning: Reckoning;
};
const EMPTY: Entry = {
  goldPrice: '',
  goldUnit: 'g10',
  silverPrice: '',
  silverUnit: 'kg',
  gold: '',
  karat: 22,
  silver: '',
  weight: 'g',
  cash: '',
  owed: '',
  goods: '',
  other: '',
  debts: '',
  by: 'silver',
  reckoning: 'subcontinent',
};
/**
 * What was typed is kept only while the app is open: it is still there on coming back to the
 * page, and nothing about the user's money is written to the phone.
 */
let kept = EMPTY;

const KARATS = [24, 22, 21, 18];
const GOLD_UNITS: Unit[] = ['g', 'g10', 'tola'];
const SILVER_UNITS: Unit[] = ['g', 'g10', 'tola', 'kg'];
const UNIT_NAMES: Record<Unit, StringKey> = {
  g: 'unitG',
  g10: 'unitG10',
  tola: 'unitTola',
  kg: 'unitKg',
};

/** How much zakat is due: prices and what is owned are typed in, the rest is worked out. */
export default function ZakatScreen() {
  const { t, lang } = useApp();
  const insets = useSafeAreaInsets();
  const streaming = useStreaming();
  const [e, setE] = useState<Entry>(kept);
  const set = (patch: Partial<Entry>) =>
    setE(was => {
      kept = { ...was, ...patch };
      return kept;
    });

  const grams = e.weight === 'tola' ? TOLA : 1;
  const r = zakat(
    {
      goldPrice: readNumber(e.goldPrice) / UNITS[e.goldUnit],
      silverPrice: readNumber(e.silverPrice) / UNITS[e.silverUnit],
      gold: (readNumber(e.gold) * grams * e.karat) / 24,
      silver: readNumber(e.silver) * grams,
      cash: readNumber(e.cash),
      owed: readNumber(e.owed),
      goods: readNumber(e.goods),
      other: readNumber(e.other),
      debts: readNumber(e.debts),
    },
    e.reckoning,
    e.by,
  );
  const money = (n: number) => groupedNumber(Math.round(n), lang);
  const nisab = NISAB[e.reckoning];

  const field = (key: keyof Entry, label: StringKey, hint?: StringKey) => (
    <View style={styles.field}>
      <UIText style={styles.label}>{t(label)}</UIText>
      <TextInput
        value={String(e[key])}
        onChangeText={v => set({ [key]: v } as Partial<Entry>)}
        keyboardType="decimal-pad"
        placeholder="0"
        placeholderTextColor={colors.muted}
        maxLength={16}
        accessibilityLabel={t(label)}
        style={styles.input}
      />
      {hint ? <UIText style={styles.hint}>{t(hint)}</UIText> : null}
    </View>
  );
  const units = (list: Unit[], value: Unit, key: 'goldUnit' | 'silverUnit') => (
    <Row style={styles.wrap}>
      {list.map(u => (
        <Chip
          key={u}
          label={t(UNIT_NAMES[u])}
          active={u === value}
          onPress={() => set({ [key]: u } as Partial<Entry>)}
        />
      ))}
    </Row>
  );

  return (
    <ScrollView
      style={styles.root}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + 24 },
      ]}
    >
      <LinearGradient colors={HERO} style={styles.hero}>
        <PatternBg id="zakatPattern" />
        <GoldFrame inset={7} radius={18} opacity={0.7} />
        <Row style={styles.heroRow}>
          <WaqiaArt art="coins" size={84} arch />
          <View style={styles.flex}>
            <UIText style={styles.heroLabel}>{t('zakatDue')}</UIText>
            <UIText style={styles.heroDue}>
              {r.need ? '–' : money(r.due)}
            </UIText>
            <UIText style={styles.heroSub}>
              {r.need
                ? t(r.need === 'gold' ? 'zakatNeedGold' : 'zakatNeedSilver')
                : r.due > 0
                ? t('zakatYes', { total: money(r.total) })
                : t('zakatNo', { nisab: money(r.nisab ?? 0) })}
            </UIText>
          </View>
        </Row>
      </LinearGradient>
      {streaming ? (
        <Notice text={t('zakatLive')} style={styles.notice} />
      ) : null}

      <Card style={styles.card}>
        <UIText style={styles.title}>{t('zakatPrices')}</UIText>
        <UIText style={styles.hint}>{t('zakatPricesHow')}</UIText>
        {field('silverPrice', 'zakatSilverPrice')}
        {units(SILVER_UNITS, e.silverUnit, 'silverUnit')}
        {field('goldPrice', 'zakatGoldPrice')}
        {units(GOLD_UNITS, e.goldUnit, 'goldUnit')}
      </Card>

      <Card style={styles.card}>
        <UIText style={styles.title}>{t('zakatHave')}</UIText>
        <Row style={styles.wrap}>
          <Chip
            label={t('unitGram')}
            active={e.weight === 'g'}
            onPress={() => set({ weight: 'g' })}
          />
          <Chip
            label={t('unitTolas')}
            active={e.weight === 'tola'}
            onPress={() => set({ weight: 'tola' })}
          />
        </Row>
        {field('gold', 'zakatGold')}
        <Row style={styles.wrap}>
          {KARATS.map(k => (
            <Chip
              key={k}
              label={t('karat', { n: k })}
              active={e.karat === k}
              onPress={() => set({ karat: k })}
            />
          ))}
        </Row>
        {field('silver', 'zakatSilver')}
        {field('cash', 'zakatCash')}
        {field('owed', 'zakatOwed', 'zakatOwedHow')}
        {field('goods', 'zakatGoods', 'zakatGoodsHow')}
        {field('other', 'zakatOther')}
        {field('debts', 'zakatDebts', 'zakatDebtsHow')}
      </Card>

      <Card style={styles.card}>
        <UIText style={styles.title}>{t('zakatNisab')}</UIText>
        <Row style={styles.wrap}>
          <Chip
            label={t('zakatBySilver', { g: digits(nisab.silver, lang) })}
            active={r.by === 'silver'}
            onPress={() => set({ by: 'silver' })}
          />
          <Chip
            label={t('zakatByGold', { g: digits(nisab.gold, lang) })}
            active={r.by === 'gold'}
            onPress={() => set({ by: 'gold' })}
          />
        </Row>
        <UIText style={styles.hint}>
          {r.onlyGold ? t('zakatOnlyGold') : t('zakatNisabHow')}
        </UIText>
        <Row style={styles.wrap}>
          <Chip
            label={t('zakatSub')}
            active={e.reckoning === 'subcontinent'}
            onPress={() => set({ reckoning: 'subcontinent' })}
          />
          <Chip
            label={t('zakatArab')}
            active={e.reckoning === 'arab'}
            onPress={() => set({ reckoning: 'arab' })}
          />
        </Row>
        {r.nisab !== null ? (
          <Sum
            rows={[
              ...(r.goldValue ? [[t('zakatGoldWorth'), r.goldValue]] : []),
              ...(r.silverValue
                ? [[t('zakatSilverWorth'), r.silverValue]]
                : []),
              [t('zakatTotal'), r.total],
              [t('zakatNisab'), r.nisab],
              [t('zakatDue'), r.due],
            ].map(([a, b]) => [String(a), money(Number(b))])}
          />
        ) : null}
      </Card>

      <Card style={styles.card}>
        <UIText style={styles.title}>{t('zakatRules')}</UIText>
        {ZAKAT_RULES.map((x, i) => (
          <View key={i} style={styles.rule}>
            <Row style={styles.ruleRow}>
              <Star8 size={12} dot={colors.gold} style={styles.star} />
              <UIText style={styles.ruleText}>{x.text[lang]}</UIText>
            </Row>
            <RefChips refs={x.refs} />
          </View>
        ))}
      </Card>

      <Card style={styles.card}>
        <UIText style={styles.title}>{t('zakatWho')}</UIText>
        <Row style={styles.wrap}>
          {RECEIVERS.map((x, i) => (
            <View key={i} style={styles.who}>
              <Text style={styles.whoText}>
                {digits(i + 1, lang)}. {x[lang]}
              </Text>
            </View>
          ))}
        </Row>
        <RefChips refs={[RECEIVERS_REF]} />
      </Card>

      <Notice text={t('zakatNote')} style={styles.notice} />
      <Row style={styles.wrap}>
        <Chip
          label={t('zakatClear')}
          onPress={() => {
            kept = { ...EMPTY, by: e.by, reckoning: e.reckoning };
            setE(kept);
          }}
        />
      </Row>
    </ScrollView>
  );
}

/** The sum, line by line; the last line is the zakat. */
function Sum({ rows }: { rows: string[][] }) {
  return (
    <View style={styles.sum}>
      {rows.map(([name, value], i) => (
        <Row
          key={name}
          style={[styles.sumRow, i === rows.length - 1 && styles.sumLast]}
        >
          <UIText
            style={[styles.sumName, i === rows.length - 1 && styles.sumStrong]}
          >
            {name}
          </UIText>
          <Text
            style={[styles.sumValue, i === rows.length - 1 && styles.sumStrong]}
          >
            {value}
          </Text>
        </Row>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  content: { padding: 14, gap: 14 },
  hero: { borderRadius: 24, padding: 22, overflow: 'hidden' },
  heroRow: { gap: 16 },
  heroLabel: { color: colors.goldLight, fontSize: 14, fontWeight: '700' },
  heroDue: {
    color: colors.white,
    fontSize: 31,
    lineHeight: 42,
    fontWeight: '900',
  },
  heroSub: { color: colors.goldLight, fontSize: 13, lineHeight: 20 },
  notice: { marginHorizontal: 0, marginTop: 0 },
  card: { marginHorizontal: 0, marginTop: 0, padding: 16, gap: 12 },
  title: { color: colors.primary, fontSize: 16.5, fontWeight: '800' },
  hint: { color: colors.muted, fontSize: 12.5, lineHeight: 19 },
  field: { gap: 5 },
  label: { color: colors.text, fontSize: 14.5, fontWeight: '700' },
  input: {
    backgroundColor: colors.cream,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.goldLine,
    paddingHorizontal: 14,
    paddingVertical: 9,
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  wrap: { flexWrap: 'wrap', gap: 8 },
  sum: { borderRadius: 14, backgroundColor: colors.cream, padding: 12, gap: 6 },
  sumRow: { justifyContent: 'space-between', gap: 10 },
  sumLast: {
    borderTopWidth: 1,
    borderTopColor: colors.goldLine,
    paddingTop: 8,
    marginTop: 2,
  },
  sumName: { flex: 1, color: colors.text, fontSize: 14 },
  sumValue: { color: colors.text, fontSize: 15, fontWeight: '700' },
  sumStrong: { color: colors.primary, fontSize: 17, fontWeight: '900' },
  rule: { gap: 2 },
  ruleRow: { gap: 10, alignItems: 'flex-start' },
  star: { marginTop: 6 },
  ruleText: { flex: 1, color: colors.text, fontSize: 14.5, lineHeight: 23 },
  who: {
    backgroundColor: colors.goldSoft,
    borderRadius: 12,
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  whoText: { color: '#6B5414', fontSize: 13.5, fontWeight: '700' },
});
