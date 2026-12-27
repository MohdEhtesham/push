import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { ReadControls, voiceError } from '../components/ReadAloud';
import { PlayIcon, ShareIcon, StopIcon } from '../components/Icons';
import { Button, Card, Chip, Row, UIText } from '../components/ui';
import { digits } from '../i18n';
import { useKeepAwake } from '../keepAwake';
import { recitation, usePreviewing } from '../recitation';
import { hasOtherScript, speechLines } from '../speech';
import { colors } from '../theme';
import {
  BUILT_IN_VOICES,
  errorCode,
  useReading,
  useVoiceModel,
  voice,
  VOICE_DEFAULT,
  VOICE_MAX_SECONDS,
} from '../voice';

const OF = 'studio';
const MAX_TEXT = 5000;
/** Something to read while recording: about 15 seconds of everyday Hindi. */
const TO_READ =
  'आज सुबह मौसम बहुत सुहावना था। मैं घर से निकला तो रास्ते में बच्चे खेल रहे थे। मैंने उनसे सलाम किया, और फिर आराम से बाज़ार की तरफ़ चल पड़ा। वहाँ से मैंने ताज़े फल और कुछ किताबें ख़रीदीं।';

/**
 * The voice studio: a Hindi AI voice that runs on the phone (voice.ts). Here its model is
 * downloaded, the user adds their own voice (recorded, or from a file), and any Hindi text is read
 * out in the chosen voice and kept as an audio file. The stories' "Read out" uses the same voice.
 */
export default function VoiceScreen() {
  const { t, lang } = useApp();
  const insets = useSafeAreaInsets();
  const model = useVoiceModel();
  const [error, setError] = useState<string | null>(null);
  useKeepAwake(model.downloading);
  useEffect(() => {
    voice.check().catch(() => {});
    return () => {
      voice.stop();
      recitation.stopPreview();
    };
  }, []);

  const mb = (n: number) => digits(Math.round(n / 1e6), lang);
  const total = mb(model.total);
  const download = () => {
    setError(null);
    voice.download().catch(e => setError(errorCode(e)));
  };
  const remove = () =>
    Alert.alert(t('voiceDelete', { mb: total }), undefined, [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('voiceDelete', { mb: total }),
        style: 'destructive',
        onPress: () => voice.deleteModel().catch(() => {}),
      },
    ]);

  return (
    <ScrollView
      style={styles.root}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + 24 },
      ]}
    >
      <Card style={styles.card}>
        <UIText style={styles.body}>{t('voiceIntro')}</UIText>
        <UIText style={styles.note}>{t('voiceNotQuran')}</UIText>
        {model.ready === false ? (
          <>
            <UIText style={styles.body}>
              {model.downloading
                ? t('voiceDownloading', { got: mb(model.got), mb: total })
                : t('voiceNeed', { mb: total })}
            </UIText>
            {model.downloading ? (
              <View style={styles.track}>
                <View
                  style={[
                    styles.fill,
                    {
                      width: `${Math.min(
                        100,
                        (100 * model.got) / model.total,
                      )}%`,
                    },
                  ]}
                />
              </View>
            ) : null}
            <Button
              variant={model.downloading ? 'outline' : 'primary'}
              label={t(model.downloading ? 'cancel' : 'voiceDownload')}
              onPress={model.downloading ? voice.cancelDownload : download}
            />
          </>
        ) : null}
        {error ? (
          <UIText style={styles.error}>{t(voiceError(error))}</UIText>
        ) : null}
      </Card>

      {model.ready ? (
        <>
          <Speak />
          <Voices />
          <AddVoice />
          <Button
            variant="outline"
            label={t('voiceDelete', { mb: total })}
            onPress={remove}
          />
        </>
      ) : null}
    </ScrollView>
  );
}

/** Any text, read out in the chosen voice, and kept. */
function Speak() {
  const { t, lang } = useApp();
  const r = useReading();
  const [text, setText] = useState('');
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const lines = useMemo(() => speechLines(text.split('\n')), [text]);
  const busy = r.of === OF && r.state !== 'idle';
  useKeepAwake(busy);
  const save = async (share: boolean) => {
    setError(null);
    setSaving(true);
    try {
      let uri = saved;
      if (!uri) {
        const stamp = new Date().toISOString().slice(0, 19).replace(/\D/g, '');
        uri = await voice.save(r.finished, r.total, `awaaz-${stamp}`);
        setSaved(uri);
      }
      if (share) voice.share(uri);
    } catch (e) {
      setError(errorCode(e));
    } finally {
      setSaving(false);
    }
  };
  const problem = error ?? (r.error || null);
  return (
    <Card style={styles.card}>
      <UIText style={styles.title}>{t('voiceText')}</UIText>
      <TextInput
        value={text}
        onChangeText={setText}
        editable={!busy}
        multiline
        maxLength={MAX_TEXT}
        placeholder={t('voiceTextHint')}
        placeholderTextColor={colors.muted}
        style={[styles.input, styles.area]}
      />
      {hasOtherScript(text) ? (
        <UIText style={styles.note}>{t('voiceOnlyHindi')}</UIText>
      ) : null}
      <Row style={styles.row}>
        <ReadControls
          of={OF}
          lines={lines}
          onStart={() => {
            setSaved(null);
            setError(null);
          }}
        />
      </Row>
      {busy ? (
        <UIText style={styles.note}>
          {t('voiceMade', {
            n: digits(r.made, lang),
            total: digits(r.total, lang),
          })}
        </UIText>
      ) : null}
      {r.of === OF && r.finished ? (
        <Row style={styles.row}>
          <Button
            variant="outline"
            label={t('voiceSave')}
            disabled={saving || saved !== null}
            onPress={() => save(false)}
            style={styles.flex}
          />
          <Button
            variant="outline"
            label={t('voiceShare')}
            icon={<ShareIcon size={18} color={colors.primary} />}
            disabled={saving}
            onPress={() => save(true)}
          />
        </Row>
      ) : null}
      {saved ? <UIText style={styles.note}>{t('voiceSaved')}</UIText> : null}
      {problem ? (
        <UIText style={styles.error}>{t(voiceError(problem))}</UIText>
      ) : null}
    </Card>
  );
}

/** The app's voices and the user's own, one of them chosen (for a video too). */
export function Voices() {
  const { t, lang, settings, update } = useApp();
  const previewing = usePreviewing();
  const own = settings.voices.find(v => v.id === settings.voice);
  const label = (id: string) =>
    t(id.startsWith('female') ? 'voiceFemale' : 'voiceMale', {
      n: digits(id.slice(-1), lang),
    });
  const pick = (id: string) => {
    recitation.stopPreview();
    voice.stop();
    update({ voice: id });
  };
  const remove = () => {
    if (!own) return;
    Alert.alert(t('voiceRemove'), own.name, [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('voiceRemove'),
        style: 'destructive',
        onPress: () => {
          pick(VOICE_DEFAULT);
          update({ voices: settings.voices.filter(v => v.id !== own.id) });
          voice.deleteVoice(own.id).catch(() => {});
        },
      },
    ]);
  };
  return (
    <Card style={styles.card}>
      <UIText style={styles.title}>{t('voiceWhich')}</UIText>
      <Row style={styles.chips}>
        {settings.voices.map(v => (
          <Chip
            key={v.id}
            label={v.name}
            active={settings.voice === v.id}
            onPress={() => pick(v.id)}
          />
        ))}
        {BUILT_IN_VOICES.map(id => (
          <Chip
            key={id}
            label={label(id)}
            active={settings.voice === id}
            onPress={() => pick(id)}
          />
        ))}
      </Row>
      <Button
        variant="outline"
        label={t(previewing ? 'stop' : 'voiceSample')}
        icon={
          previewing ? (
            <StopIcon size={18} color={colors.primary} />
          ) : (
            <PlayIcon size={18} color={colors.primary} />
          )
        }
        onPress={() =>
          previewing
            ? recitation.stopPreview()
            : voice.listen(settings.voice).catch(() => {})
        }
      />
      {own ? (
        <Pressable onPress={remove} hitSlop={8}>
          <UIText style={styles.remove}>{t('voiceRemove')}</UIText>
        </Pressable>
      ) : null}
    </Card>
  );
}

/** A new voice from the user's own speech, or a file of it, with its owner's leave. */
function AddVoice() {
  const { t, lang, settings, update } = useApp();
  const [name, setName] = useState('');
  const [consent, setConsent] = useState(false);
  const [since, setSince] = useState(0);
  const [secs, setSecs] = useState(0);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState<{ bad: boolean; text: string } | null>(
    null,
  );
  const recording = since > 0;

  const keep = async (make: (id: string) => Promise<unknown>) => {
    setWorking(true);
    setMessage(null);
    const id = `own${Date.now()}`;
    try {
      await make(id);
      const n = settings.voices.length + 1;
      update({
        voices: [
          { id, name: name.trim() || `${t('voiceWhich')} ${digits(n, lang)}` },
          ...settings.voices,
        ],
        voice: id,
      });
      setName('');
      setConsent(false);
      setMessage({ bad: false, text: t('voiceAdded') });
    } catch (e) {
      setMessage({ bad: true, text: t(voiceError(errorCode(e))) });
    } finally {
      setWorking(false);
    }
  };
  const finish = () => {
    setSince(0);
    keep(voice.keepRecording);
  };
  const latest = useRef(finish);
  latest.current = finish;
  useEffect(() => {
    if (!since) return;
    const id = setInterval(() => {
      const s = Math.floor((Date.now() - since) / 1000);
      setSecs(s);
      if (s >= VOICE_MAX_SECONDS) latest.current();
    }, 250);
    return () => clearInterval(id);
  }, [since]);
  useEffect(() => () => voice.cancelRecording(), []);

  const record = async () => {
    setMessage(null);
    try {
      if (!(await voice.record())) {
        setMessage({ bad: true, text: t('voiceErrMic') });
        return;
      }
      setSecs(0);
      setSince(Date.now());
    } catch (e) {
      setMessage({ bad: true, text: t(voiceError(errorCode(e))) });
    }
  };
  const fromFile = async () => {
    const f = await recitation.pickAudio().catch(() => null);
    if (f) await keep(id => voice.importFile(f.uri, id));
  };

  return (
    <Card style={styles.card}>
      <UIText style={styles.title}>{t('voiceOwn')}</UIText>
      <UIText style={styles.body}>{t('voiceOwnHow')}</UIText>
      <Text style={styles.sample}>{TO_READ}</Text>
      <TextInput
        value={name}
        onChangeText={setName}
        maxLength={24}
        placeholder={t('voiceName')}
        placeholderTextColor={colors.muted}
        style={styles.input}
      />
      <Row style={styles.row}>
        <Switch
          value={consent}
          onValueChange={setConsent}
          disabled={recording}
          trackColor={{ true: colors.primary2, false: colors.border }}
          thumbColor={colors.white}
        />
        <UIText style={[styles.body, styles.flex]}>{t('voiceConsent')}</UIText>
      </Row>
      {recording ? (
        <Button
          label={t('voiceRecordStop', { s: digits(secs, lang) })}
          icon={<StopIcon size={18} color={colors.white} />}
          onPress={finish}
        />
      ) : (
        <Row style={styles.row}>
          <Button
            label={t('voiceRecord')}
            disabled={!consent || working}
            onPress={record}
            style={styles.flex}
          />
          <Button
            variant="outline"
            label={t('voiceFile')}
            disabled={!consent || working}
            onPress={fromFile}
            style={styles.flex}
          />
        </Row>
      )}
      {message ? (
        <UIText style={message.bad ? styles.error : styles.good}>
          {message.text}
        </UIText>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 14 },
  card: { gap: 10 },
  flex: { flex: 1 },
  row: { gap: 10 },
  chips: { flexWrap: 'wrap', gap: 8 },
  title: { color: colors.primary, fontSize: 16, fontWeight: '800' },
  body: { color: colors.text, fontSize: 14.5, lineHeight: 22 },
  note: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  error: { color: colors.danger, fontSize: 13.5, lineHeight: 20 },
  good: { color: colors.primary, fontSize: 13.5, fontWeight: '700' },
  remove: { color: colors.danger, fontSize: 13.5, fontWeight: '700' },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  fill: { height: 8, backgroundColor: colors.primary },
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
  sample: {
    color: colors.primary,
    backgroundColor: colors.cream,
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    lineHeight: 27,
    writingDirection: 'ltr',
  },
});
