import React, { useEffect, useMemo, useState } from 'react';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useBabyLogs } from '../../context/BabyLogsContext';
import { useMedications } from '../../context/MedicationsContext';
import { getAgeText } from '../../hooks/useBabyProfile';
import { BabyLog } from '../../types';
import { colors, spacing, radius, shadow } from '../../config/theme';
import AddLogModal from './AddLogModal';
import ConfirmModal from '../../components/ConfirmModal';
import EmptyState from '../../components/EmptyState';
import { useBabyDate } from './BabyDateContext';
import { fmtTime, fmtDuration, isSameDay } from '../../utils/dates';
import { useProfile } from '../../context/ProfileContext';
import { breastSummary } from '../home/activity';
import LogPhoto from './LogPhoto';
import { LOG_ICON, FEEDING_ICON, medIcon, IconName } from '../../config/icons';

const LOG_META: Record<string, { icon: IconName; label: string; bg: string }> = {
  feeding: { icon: LOG_ICON.feeding, label: 'ארוחה', bg: '#FADADD' },
  sleep: { icon: LOG_ICON.sleep, label: 'שינה', bg: '#BDE0FE' },
  diaper: { icon: LOG_ICON.diaper, label: 'חיתול', bg: '#FFF3CD' },
  note: { icon: LOG_ICON.note, label: 'הערה', bg: '#E8F5E9' },
  medication: { icon: LOG_ICON.medication, label: 'תרופה', bg: '#FFF8DC' },
  // המבנה הישן, לרישומים שנכתבו לפני המעבר לרשימה
  vitamin: { icon: LOG_ICON.vitamin, label: 'ויטמין D', bg: '#FFF8DC' },
  iron: { icon: LOG_ICON.iron, label: 'ברזל', bg: '#FFE4E1' },
};

const DIAPER_LABEL: Record<string, string> = {
  wet: 'פיפי',
  dirty: 'קקי',
  both: 'פיפי + קקי',
};

export default function BabyDayScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { items: allLogs, remove } = useBabyLogs();
  const { profile } = useProfile();
  const { medications, activeToday } = useMedications();
  // התאריך משותף לכל מדור התינוקת (יומן + סיכום) דרך context —
  // כך מעבר לטאב "סיכום" נשאר על היום שצפינו בו
  const { date: selectedDate, setDate: setSelectedDate } = useBabyDate();
  // ניווט מהלוח מגיע עם dateStr — מסנכרנים אותו לתאריך המשותף
  const paramDateStr: string | undefined = route.params?.dateStr;
  useEffect(() => {
    if (paramDateStr) setSelectedDate(new Date(paramDateStr));
  }, [paramDateStr]);

  // הוספה נפתחת רק דרך כפתור ה"+" בטאב-בר (מקור אחד לפעולה, לפי סקירת הצוות) —
  // הנראוּת נגזרת ישירות מפרמטר הניווט
  const addModalVisible = !!route.params?.openAdd;
  const [editTarget, setEditTarget] = useState<BabyLog | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const closeAddModal = () => {
    setEditTarget(null);
    if (route.params?.openAdd) navigation.setParams({ openAdd: false });
  };

  const todayLogs = useMemo(
    () => allLogs.filter((l) => isSameDay(l.timestamp, selectedDate)),
    [allLogs, selectedDate],
  );

  // משימות היום נגזרות מהתרופות הפעילות, לא מרשימה קבועה
  const missions = activeToday.map((m) => ({
    id: m.id,
    icon: medIcon(m.emoji),
    label: m.name,
    done: todayLogs.some((l) => l.type === 'medication' && l.medicationId === m.id),
  }));

  const goDay = (delta: number) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + delta);
    setSelectedDate(d);
  };

  const isToday = isSameDay(selectedDate.getTime(), new Date());

  const confirmDeleteLog = () => {
    if (deleteTargetId) remove(deleteTargetId);
    setDeleteTargetId(null);
  };

  return (
    <View style={styles.container}>
      {/* Date header */}
      <View style={styles.dateBar}>
        {/* קדימה (מחר) — חסום כשמגיעים להיום; אין תיעוד לעתיד */}
        <TouchableOpacity style={styles.arrowBtn} onPress={() => goDay(1)} disabled={isToday}>
          <Text style={[styles.arrow, isToday && styles.arrowDisabled]}>‹</Text>
        </TouchableOpacity>
        <View style={styles.dateLabelWrap}>
          <Text style={styles.dateText}>
            {selectedDate.toLocaleDateString('he-IL', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
            })}
          </Text>
          <Text style={styles.weekdayText}>
            {selectedDate.toLocaleDateString('he-IL', { weekday: 'long' })}
          </Text>
        </View>
        {/* אחורה (אתמול) — תמיד פתוח, לצפייה בימים שכבר תועדו */}
        <TouchableOpacity style={styles.arrowBtn} onPress={() => goDay(-1)}>
          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Baby card */}
        {/* השם כבר מופיע בכותרת המסך למעלה — כאן נשאר רק הגיל, כדי שלא
            ייקרא פעמיים ברצף */}
        <View style={styles.babyCard}>
          <Text style={styles.babyAge}>{getAgeText(profile.birthDate, selectedDate)}</Text>
        </View>

        {/* Missions */}
        {missions.length > 0 ? (
          <View style={styles.missionsRow}>
            {missions.map((m) => (
              <MissionChip key={m.id} done={m.done} icon={m.icon} label={m.label} />
            ))}
          </View>
        ) : null}

        {/* Timeline */}
        {todayLogs.length === 0 ? (
          <EmptyState
            icon="journal-outline"
            title="עוד לא תיעדתם כלום ביום הזה"
            hint="כפתור ה־+ למטה מוסיף ארוחה, שינה או חיתול"
          />
        ) : (
          todayLogs.map((log, i) => (
            <TimelineItem
              key={log.id}
              log={log}
              isLast={i === todayLogs.length - 1}
              onEdit={() => setEditTarget(log)}
              onLongPress={() => setDeleteTargetId(log.id)}
              medName={medications.find((m) => m.id === log.medicationId)?.name}
              medEmoji={medications.find((m) => m.id === log.medicationId)?.emoji}
            />
          ))
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      <AddLogModal
        key={editTarget?.id ?? 'new'}
        visible={addModalVisible || !!editTarget}
        onClose={closeAddModal}
        selectedDate={selectedDate}
        editLog={editTarget}
      />
      <ConfirmModal
        visible={!!deleteTargetId}
        title="מחיקת רשומה"
        message="למחוק רשומה זו?"
        onConfirm={confirmDeleteLog}
        onCancel={() => setDeleteTargetId(null)}
      />
    </View>
  );
}

function MissionChip({ done, icon, label }: { done: boolean; icon: IconName; label: string }) {
  return (
    <View style={[styles.mission, done && styles.missionDone]}>
      <MaterialCommunityIcons name={icon} size={16} color={colors.text} />
      <Text style={[styles.missionLabel, done && styles.missionLabelDone]}>{label}</Text>
      {done && <Ionicons name="checkmark" size={15} color={colors.success} />}
    </View>
  );
}

function TimelineItem({
  log,
  isLast,
  onEdit,
  onLongPress,
  medName,
  medEmoji,
}: {
  log: BabyLog;
  isLast: boolean;
  onEdit: () => void;
  onLongPress: () => void;
  medName?: string;
  medEmoji?: string;
}) {
  const base = LOG_META[log.type] ?? LOG_META.note;
  // רישום תרופה מציג את שם התרופה עצמה, לא את המילה "תרופה"
  const meta = medName ? { ...base, label: medName, icon: medIcon(medEmoji) } : base;
  // רישום הנקה נקרא "הנקה" ולא "ארוחה", עם אותו אייקון כמו בבחירה
  const shown =
    log.type === 'feeding' && log.feedingMethod === 'breast'
      ? { ...meta, label: 'הנקה', icon: FEEDING_ICON.breast }
      : log.type === 'feeding' && log.feedingMethod === 'solids'
        ? { ...meta, label: 'מוצקים', icon: FEEDING_ICON.solids }
        : meta;

  let detail = '';
  if (log.type === 'feeding') {
    if (log.feedingMethod === 'breast') {
      // כל צד בנפרד — זה מה שאמא צריכה לדעת לקראת ההנקה הבאה
      detail = breastSummary(log.breastRightMs, log.breastLeftMs);
    } else if (log.feedingMethod === 'solids') {
      detail = log.solids?.length ? log.solids.join(', ') : 'בלי פירוט';
    } else if (log.amountMl) {
      detail = `${log.amountMl} מיליליטר`;
    }
  }
  if (log.type === 'sleep' && log.endTimestamp) {
    detail = `נרדמה ${fmtTime(log.timestamp)} · התעוררה ${fmtTime(log.endTimestamp)} · משך ${fmtDuration(log.endTimestamp - log.timestamp)}`;
  }
  if (log.type === 'diaper' && log.diaperType) detail = DIAPER_LABEL[log.diaperType] ?? '';
  if (log.details) detail += (detail ? ' · ' : '') + log.details;

  return (
    <TouchableOpacity style={styles.timelineRow} onLongPress={onLongPress} activeOpacity={0.75}>
      {/* Time + line */}
      <View style={styles.timeCol}>
        <Text style={styles.timeText}>{fmtTime(log.timestamp)}</Text>
        {!isLast && <View style={styles.line} />}
      </View>

      {/* Card */}
      <View style={[styles.logCard, { borderLeftColor: meta.bg }]}>
        <View style={[styles.logIcon, { backgroundColor: meta.bg }]}>
          <MaterialCommunityIcons name={shown.icon} size={21} color={colors.text} />
        </View>
        <View style={styles.logBody}>
          <Text style={styles.logTitle}>{shown.label}</Text>
          {detail ? <Text style={styles.logDetail}>{detail}</Text> : null}
        </View>
        {/* נטענת רק לשורות שבאמת יש בהן תמונה */}
        {log.hasPhoto ? <LogPhoto logId={log.id} /> : null}
        <TouchableOpacity
          style={styles.editBtn}
          onPress={onEdit}
          accessibilityLabel={`עריכת ${shown.label}`}
        >
          <Ionicons name="create-outline" size={20} color={colors.textLight} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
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
  dateLabelWrap: { alignItems: 'center' },
  dateText: { fontSize: 16, fontWeight: '700', color: colors.text },
  weekdayText: { fontSize: 12, color: colors.textLight, marginTop: 1 },

  scroll: { padding: spacing.md },

  babyCard: {
    backgroundColor: colors.pink,
    borderRadius: radius.lg,
    padding: spacing.md,
    alignItems: 'center',
    marginBottom: spacing.md,
    ...shadow.soft,
  },
  babyAge: { fontSize: 13, color: colors.text, marginTop: 2 },

  missionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  mission: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  missionDone: { backgroundColor: colors.successSoft, borderColor: colors.success },
  missionLabel: { flex: 1, fontSize: 13, color: colors.textLight },
  missionLabelDone: { color: '#2E7D32', fontWeight: '600' },
  missionCheck: { fontSize: 14, color: '#2E7D32', fontWeight: '700' },

  timelineRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.xs },
  timeCol: { alignItems: 'center', width: 48 },
  timeText: { fontSize: 12, fontWeight: '600', color: colors.textLight, marginTop: 12 },
  line: { flex: 1, width: 2, backgroundColor: colors.border, marginTop: 4 },

  logCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderLeftWidth: 4,
    ...shadow.soft,
  },
  logIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logBody: { flex: 1 },
  logTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  logDetail: { fontSize: 12, color: colors.textLight, marginTop: 2 },
  editBtn: {
    padding: spacing.xs,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
