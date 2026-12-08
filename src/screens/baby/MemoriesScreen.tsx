import React, { useEffect, useMemo, useState } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
  useWindowDimensions,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBabyLogs } from '../../context/BabyLogsContext';
import { useHousehold } from '../../context/HouseholdContext';
import { useProfile } from '../../context/ProfileContext';
import { loadPhoto } from '../../services/logPhotos';
import { LOG_ICON, FEEDING_ICON, medIcon, IconName } from '../../config/icons';
import { BabyLog } from '../../types';
import { colors, spacing, radius, font } from '../../config/theme';

const LOG_LABEL: Record<string, string> = {
  feeding: 'ארוחה',
  sleep: 'שינה',
  diaper: 'חיתול',
  note: 'הערה',
  medication: 'תרופה',
  vitamin: 'ויטמין D',
  iron: 'ברזל',
};

const LOG_BG: Record<string, string> = {
  feeding: '#FADADD',
  sleep: '#BDE0FE',
  diaper: '#FFF3CD',
  note: '#E8F5E9',
  medication: '#FFF8DC',
  vitamin: '#FFF8DC',
  iron: '#FFE4E1',
};

function logIcon(log: BabyLog): IconName {
  if (log.type === 'feeding') {
    if (log.feedingMethod === 'breast') return FEEDING_ICON.breast;
    if (log.feedingMethod === 'solids') return FEEDING_ICON.solids;
    return FEEDING_ICON.bottle;
  }
  return LOG_ICON[log.type] ?? LOG_ICON.note;
}

function logLabel(log: BabyLog): string {
  if (log.type === 'feeding') {
    if (log.feedingMethod === 'breast') return 'הנקה';
    if (log.feedingMethod === 'solids') return 'מוצקים';
  }
  return LOG_LABEL[log.type] ?? 'הערה';
}

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString('he-IL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });
}

function dateKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

/** טייל בגלריה — טוען את התמונה מ-Firestore בנפרד */
function MemoryTile({
  log,
  householdId,
  tileSize,
  onPress,
}: {
  log: BabyLog;
  householdId: string;
  tileSize: number;
  onPress: () => void;
}) {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!log.id) return;
    let alive = true;
    loadPhoto(householdId, log.id)
      .then((url) => {
        if (alive) {
          setPhotoUrl(url);
          setLoaded(true);
        }
      })
      .catch(() => alive && setLoaded(true));
    return () => {
      alive = false;
    };
  }, [log.id, householdId]);

  const icon = logIcon(log);
  const bg = LOG_BG[log.type] ?? '#F5F5F5';

  return (
    <TouchableOpacity
      style={[styles.tile, { width: tileSize, height: tileSize }]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      {photoUrl ? (
        <Image source={{ uri: photoUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : (
        <View style={[styles.tilePlaceholder, { backgroundColor: bg }]}>
          {!loaded ? (
            <ActivityIndicator size="small" color={colors.textMuted} />
          ) : (
            <MaterialCommunityIcons name={icon} size={28} color={colors.textLight} />
          )}
        </View>
      )}
      <View style={styles.tileOverlay}>
        <Text style={styles.tileTime}>{formatTime(log.timestamp)}</Text>
      </View>
    </TouchableOpacity>
  );
}

/** מסך מלא לתמונה בודדת עם פרטי הרישום */
function FullscreenPhoto({
  log,
  householdId,
  onClose,
}: {
  log: BabyLog;
  householdId: string;
  onClose: () => void;
}) {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!log.id) return;
    loadPhoto(householdId, log.id).then(setPhotoUrl).catch(() => {});
  }, [log.id, householdId]);

  const icon = logIcon(log);
  const label = logLabel(log);
  const bg = LOG_BG[log.type] ?? '#F5F5F5';

  return (
    <Modal visible animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={[styles.fullscreen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
          <MaterialCommunityIcons name="close" size={24} color={colors.white} />
        </TouchableOpacity>

        <View style={styles.fullPhotoWrap}>
          {photoUrl ? (
            <Image source={{ uri: photoUrl }} style={styles.fullPhoto} resizeMode="contain" />
          ) : (
            <View style={[styles.fullPhotoWrap, { backgroundColor: bg }]}>
              <ActivityIndicator size="large" color={colors.textMuted} />
            </View>
          )}
        </View>

        <View style={styles.fullCaption}>
          <View style={[styles.captionIcon, { backgroundColor: bg }]}>
            <MaterialCommunityIcons name={icon} size={20} color={colors.text} />
          </View>
          <View style={styles.captionTexts}>
            <Text style={styles.captionLabel}>{label}</Text>
            <Text style={styles.captionDate}>{formatDate(log.timestamp)}</Text>
            <Text style={styles.captionTime}>{formatTime(log.timestamp)}</Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export default function MemoriesScreen() {
  const { items: babyLogs, ensureLoadedSince } = useBabyLogs();
  const { householdId } = useHousehold();
  const { profile } = useProfile();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState<BabyLog | null>(null);

  // טוען את כל הרישומים מתאריך הלידה
  useEffect(() => {
    if (profile.birthDate) {
      ensureLoadedSince(new Date(profile.birthDate).getTime());
    }
  }, [profile.birthDate]);

  const memories = useMemo(
    () => [...babyLogs].filter((l) => l.hasPhoto).sort((a, b) => b.timestamp - a.timestamp),
    [babyLogs],
  );

  // קיבוץ לפי תאריך
  const grouped = useMemo(() => {
    const map = new Map<string, BabyLog[]>();
    for (const log of memories) {
      const key = dateKey(log.timestamp);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(log);
    }
    return Array.from(map.entries()).map(([, logs]) => ({ date: logs[0].timestamp, logs }));
  }, [memories]);

  const GAP = 2;
  const COLS = 3;
  const tileSize = Math.floor((width - GAP * (COLS - 1)) / COLS);

  if (memories.length === 0) {
    return (
      <View style={[styles.empty, { paddingTop: insets.top + 20 }]}>
        <MaterialCommunityIcons name="image-multiple-outline" size={56} color={colors.textMuted} />
        <Text style={styles.emptyTitle}>אין עדיין זיכרונות</Text>
        <Text style={styles.emptyBody}>כשתוסיפו תמונה לרישום — היא תופיע כאן</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Text style={styles.headerTitle}>זיכרונות</Text>
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}>
        {grouped.map((group) => (
          <View key={group.date}>
            <Text style={styles.dateHeader}>{formatDate(group.date)}</Text>
            <View style={styles.grid}>
              {group.logs.map((log) => (
                <MemoryTile
                  key={log.id}
                  log={log}
                  householdId={householdId ?? ''}
                  tileSize={tileSize}
                  onPress={() => setSelected(log)}
                />
              ))}
            </View>
          </View>
        ))}
      </ScrollView>

      {selected && householdId ? (
        <FullscreenPhoto
          log={selected}
          householdId={householdId}
          onClose={() => setSelected(null)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  headerTitle: {
    fontSize: font.titleLg,
    fontWeight: font.weight.heavy,
    color: colors.text,
    textAlign: 'right',
  },
  dateHeader: {
    fontSize: font.small,
    fontWeight: font.weight.semibold,
    color: colors.textLight,
    textAlign: 'right',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 2,
  },
  tile: {
    overflow: 'hidden',
    backgroundColor: colors.border,
  },
  tilePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.3)',
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  tileTime: {
    fontSize: 9,
    color: colors.white,
    fontWeight: font.weight.semibold,
  },
  fullscreen: {
    flex: 1,
    backgroundColor: '#000',
  },
  closeBtn: {
    position: 'absolute',
    top: 0,
    right: spacing.md,
    zIndex: 10,
    padding: spacing.sm,
  },
  fullPhotoWrap: {
    flex: 1,
  },
  fullPhoto: {
    flex: 1,
  },
  fullCaption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: '#111',
  },
  captionIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  captionTexts: { flex: 1 },
  captionLabel: {
    fontSize: font.body,
    fontWeight: font.weight.semibold,
    color: colors.white,
    textAlign: 'right',
  },
  captionDate: { fontSize: font.small, color: '#ccc', textAlign: 'right' },
  captionTime: { fontSize: font.small, color: '#aaa', textAlign: 'right' },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.xl,
    backgroundColor: colors.cream,
  },
  emptyTitle: {
    fontSize: font.title,
    fontWeight: font.weight.bold,
    color: colors.text,
    textAlign: 'center',
  },
  emptyBody: {
    fontSize: font.body,
    color: colors.textLight,
    textAlign: 'center',
    lineHeight: 22,
  },
});
