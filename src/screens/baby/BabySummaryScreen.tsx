import React, { useMemo } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LOG_ICON, medIcon, IconName } from '../../config/icons';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useBabyLogs } from '../../context/BabyLogsContext';
import { useMedications } from '../../context/MedicationsContext';
import { colors, spacing, radius, shadow } from '../../config/theme';
import { useBabyDate } from './BabyDateContext';
import { fmtDuration, isSameDay } from '../../utils/dates';

export default function BabySummaryScreen() {
  const { items: allLogs } = useBabyLogs();
  const { activeToday } = useMedications();
  // התאריך משותף עם היומן — "סיכום" נפתח על היום שצפינו בו, לא על היום הנוכחי
  const { date: selectedDate, setDate: setSelectedDate } = useBabyDate();

  const logs = useMemo(
    () => allLogs.filter((l) => isSameDay(l.timestamp, selectedDate)),
    [allLogs, selectedDate],
  );

  const isToday = isSameDay(selectedDate.getTime(), new Date());
  const goDay = (delta: number) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + delta);
    setSelectedDate(d);
  };

  // Compute stats
  const feedings = logs.filter((l) => l.type === 'feeding');
  const totalMl = feedings.reduce((s, l) => s + (l.amountMl ?? 0), 0);

  const sleeps = logs.filter((l) => l.type === 'sleep' && l.endTimestamp);
  const totalSleepMs = sleeps.reduce((s, l) => s + ((l.endTimestamp ?? 0) - l.timestamp), 0);

  const diapers = logs.filter((l) => l.type === 'diaper');
  // משימות היום לפי התרופות שהמשפחה הגדירה, ולא לפי רשימה קבועה
  const missions = activeToday.map((m) => ({
    id: m.id,
    icon: medIcon(m.emoji),
    label: m.name,
    done: logs.some((l) => l.type === 'medication' && l.medicationId === m.id),
  }));

  const stats: { icon: IconName; value: string; label: string; color: string }[] = [
    { icon: LOG_ICON.feeding, value: String(feedings.length), label: 'ארוחות', color: colors.pink },
    { icon: 'water', value: `${totalMl}`, label: 'מיליליטר סה"כ', color: colors.blue },
    { icon: LOG_ICON.sleep, value: fmtDuration(totalSleepMs), label: 'שינה', color: '#BDE0FE' },
    { icon: 'power-sleep', value: String(sleeps.length), label: 'תנומות', color: '#D4C5F9' },
    { icon: LOG_ICON.diaper, value: String(diapers.length), label: 'חיתולים', color: '#FFF3CD' },
  ];

  return (
    <View style={styles.container}>
      {/* Date nav */}
      <View style={styles.dateBar}>
        {/* קדימה (מחר) — חסום כשמגיעים להיום */}
        <TouchableOpacity style={styles.arrowBtn} onPress={() => goDay(1)} disabled={isToday}>
          <Text style={[styles.arrow, isToday && styles.arrowDisabled]}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.dateText}>
          {selectedDate.toLocaleDateString('he-IL', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
        </Text>
        {/* אחורה (אתמול) — תמיד פתוח */}
        <TouchableOpacity style={styles.arrowBtn} onPress={() => goDay(-1)}>
          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Stats grid */}
        <View style={styles.statsGrid}>
          {stats.map((s) => (
            <View key={s.label} style={[styles.statCard, { backgroundColor: s.color }]}>
              <MaterialCommunityIcons name={s.icon} size={22} color={colors.text} />
              <Text style={styles.statValue}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Missions */}
        {missions.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>משימות יומיות</Text>
            <View style={styles.missionsRow}>
              {missions.map((m) => (
                <MissionTile key={m.id} done={m.done} icon={m.icon} label={m.label} />
              ))}
            </View>
          </View>
        ) : null}

        {/* Sleep breakdown */}
        {sleeps.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>תנומות</Text>
            {sleeps.map((s) => {
              const dur = fmtDuration((s.endTimestamp ?? s.timestamp) - s.timestamp);
              const start = new Date(s.timestamp).toLocaleTimeString('he-IL', {
                hour: '2-digit',
                minute: '2-digit',
              });
              const end = new Date(s.endTimestamp!).toLocaleTimeString('he-IL', {
                hour: '2-digit',
                minute: '2-digit',
              });
              return (
                <View key={s.id} style={styles.sleepRow}>
                  <MaterialCommunityIcons name={LOG_ICON.sleep} size={18} color={colors.text} />
                  <Text style={styles.sleepText}>
                    {start} – {end}
                  </Text>
                  <Text style={styles.sleepDur}>{dur}</Text>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function MissionTile({ done, icon, label }: { done: boolean; icon: IconName; label: string }) {
  return (
    <View style={[styles.missionTile, done && styles.missionDone]}>
      <MaterialCommunityIcons name={icon} size={20} color={colors.text} />
      <Text style={[styles.missionLabel, done && styles.missionLabelDone]}>{label}</Text>
      <Text style={styles.missionStatus}>{done ? 'בוצע' : 'טרם בוצע'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  dateBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  arrowBtn: { padding: spacing.sm },
  arrow: { fontSize: 28, color: colors.pinkAccent, fontWeight: '300' },
  arrowDisabled: { color: colors.border },
  dateText: { fontSize: 16, fontWeight: '700', color: colors.text },
  scroll: { padding: spacing.md, paddingBottom: 40 },

  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg },
  statCard: {
    width: '31%',
    borderRadius: radius.lg,
    padding: spacing.md,
    alignItems: 'center',
    ...shadow.soft,
  },
  statValue: { fontSize: 20, fontWeight: '800', color: colors.text },
  statLabel: { fontSize: 11, color: colors.textLight, marginTop: 2 },

  section: { marginBottom: spacing.lg },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.sm,
    textAlign: 'right',
  },
  missionsRow: { flexDirection: 'row', gap: spacing.sm },
  missionTile: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  missionDone: { backgroundColor: colors.successSoft, borderColor: colors.success },
  missionEmoji: { fontSize: 28, marginBottom: 4 },
  missionLabel: { fontSize: 14, fontWeight: '600', color: colors.text },
  missionLabelDone: { color: '#2E7D32' },
  missionStatus: { fontSize: 11, color: colors.textMuted, marginTop: 4 },

  sleepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadow.soft,
  },
  sleepText: { flex: 1, fontSize: 14, color: colors.text },
  sleepDur: { fontSize: 13, fontWeight: '600', color: colors.blueAccent },
});
