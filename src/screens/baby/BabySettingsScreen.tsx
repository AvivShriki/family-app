import React, { useState } from 'react';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Image,
  ScrollView,
} from 'react-native';
import { getAgeText, BabyGender, FeedingMethod } from '../../hooks/useBabyProfile';
import { useAuth } from '../../context/AuthContext';
import DatePickerModal from '../../components/DatePickerModal';
import Button from '../../components/Button';
import { pickProfileImage } from '../../utils/imagePicker';
import { colors, spacing, radius, shadow } from '../../config/theme';
import { useOnboarding } from '../../hooks/useOnboarding';
import { useProfile } from '../../context/ProfileContext';
import { FEEDING_ICON, IconName } from '../../config/icons';

export default function BabySettingsScreen({ navigation }: any) {
  const { profile, save, words } = useProfile();
  const { logout } = useAuth();
  const { replay: replayOnboarding } = useOnboarding();
  // עריכות המשתמש חיות בנפרד מהפרופיל; כל עוד לא נערך — מציגים את הערך מהשרת.
  // כך אין צורך לסנכרן state בתוך effect כשהפרופיל נטען.
  const [nameEdit, setNameEdit] = useState<string | null>(null);
  const [birthDateEdit, setBirthDateEdit] = useState<string | null>(null);
  const [familyNameEdit, setFamilyNameEdit] = useState<string | null>(null);
  const [genderEdit, setGenderEdit] = useState<BabyGender | null>(null);
  const [feedingEdit, setFeedingEdit] = useState<FeedingMethod | null>(null);
  // undefined = לא נגעו בתמונה, null = הוסרה, string = תמונה חדשה שנבחרה
  const [photoEdit, setPhotoEdit] = useState<string | null | undefined>(undefined);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [status, setStatus] = useState<'idle' | 'saved' | 'error'>('idle');
  // שגיאת בחירת תמונה מוצגת ליד התמונה עצמה, ולא ליד כפתור השמירה
  const [photoError, setPhotoError] = useState('');

  const name = nameEdit ?? profile.name;
  const birthDate = birthDateEdit ?? profile.birthDate;
  const familyName = familyNameEdit ?? profile.familyName ?? '';
  // חסר = נקבה ובקבוק, כי זה מה שהאפליקציה הציגה לפני שהשדות נולדו
  const gender: BabyGender = genderEdit ?? profile.gender ?? 'girl';
  const feeding: FeedingMethod = feedingEdit ?? profile.feedingDefault ?? 'bottle';
  const photoUrl = photoEdit === undefined ? profile.photoUrl : (photoEdit ?? undefined);

  const dirty =
    name.trim() !== profile.name ||
    birthDate !== profile.birthDate ||
    familyName.trim() !== (profile.familyName ?? '') ||
    gender !== (profile.gender ?? 'girl') ||
    feeding !== (profile.feedingDefault ?? 'bottle') ||
    photoUrl !== profile.photoUrl;
  // תאריך הלידה אינו חובה לשמירה: בלעדיו מוצג "תאריך לידה טרם הוגדר",
  // ואין סיבה שהוא יחסום הגדרה של שם המשפחה או של שם התינוקת.
  const valid = name.trim().length > 0;

  const onPickPhoto = async () => {
    setPhotoError('');
    const result = await pickProfileImage();
    // ביטול הוא לא כישלון ולא אומרים עליו כלום; שגיאה אמיתית כן
    // נאמרת, כי קודם היא פשוט לא עשתה כלום והמסך נראה תקוע.
    if (result.status === 'ok') {
      setPhotoEdit(result.dataUrl);
      setStatus('idle');
    } else if (result.status === 'error') {
      setPhotoError(result.message);
    }
  };

  const onSave = async () => {
    try {
      await save({
        name: name.trim(),
        birthDate,
        photoUrl,
        familyName: familyName.trim(),
        gender,
        feedingDefault: feeding,
      });
      setPhotoEdit(undefined); // מסונכרן מחדש מהפרופיל השמור
      setFamilyNameEdit(null);
      setStatus('saved');
    } catch {
      setStatus('error');
    }
  };

  return (
    // המסך חייב להיגלל: הכרטיס לבדו ממלא מסך טלפון, והשורות שמתחתיו
    // היו נחתכות בלי שום דרך להגיע אליהן
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>פרופיל {words.theBaby}</Text>

        {/* תמונת פרופיל — מוצגת בכל האפליקציה */}
        <View style={styles.photoSection}>
          <TouchableOpacity
            onPress={onPickPhoto}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={photoUrl ? 'החלפת תמונת הפרופיל' : 'הוספת תמונת פרופיל'}
          >
            {photoUrl ? (
              <Image source={{ uri: photoUrl }} style={styles.photo} />
            ) : (
              <View style={[styles.photo, styles.photoPlaceholder]}>
                <MaterialCommunityIcons
                  name="baby-face-outline"
                  size={44}
                  color={colors.pinkAccent}
                />
              </View>
            )}
            <View style={styles.photoBadge}>
              <Ionicons name="camera" size={14} color={colors.white} />
            </View>
          </TouchableOpacity>
          <Text style={styles.photoHint}>
            {photoUrl ? 'לחיצה על התמונה מחליפה אותה' : 'לחיצה מוסיפה תמונת פרופיל 📷'}
          </Text>
          {photoUrl ? (
            <TouchableOpacity
              onPress={() => {
                setPhotoEdit(null);
                setPhotoError('');
                setStatus('idle');
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="הסרת התמונה"
            >
              <Text style={styles.photoRemove}>הסרת התמונה</Text>
            </TouchableOpacity>
          ) : null}
          {photoError ? <Text style={styles.photoError}>{photoError}</Text> : null}
          {/* התמונה רק נבחרה — בלי השורה הזו נדמה שהיא כבר נשמרה */}
          {photoEdit !== undefined && !photoError ? (
            <Text style={styles.photoPending}>{'התמונה תישמר בלחיצה על "שמירה"'}</Text>
          ) : null}
        </View>

        <Text style={styles.label}>שם</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={(t) => {
            setNameEdit(t);
            setStatus('idle');
          }}
          placeholder={`שם ${words.theBaby}`}
          placeholderTextColor={colors.textMuted}
        />

        <Text style={styles.label}>שם המשפחה</Text>
        <TextInput
          style={styles.input}
          value={familyName}
          onChangeText={(t) => {
            setFamilyNameEdit(t);
            setStatus('idle');
          }}
          placeholder="לברכה בדף הבית, למשל: שריקי"
          placeholderTextColor={colors.textMuted}
        />

        <Text style={styles.label}>תאריך לידה</Text>
        <TouchableOpacity style={styles.input} onPress={() => setPickerOpen(true)}>
          {/* משפחה חדשה מגיעה בלי תאריך; בלי הבדיקה הזו מוצג "Invalid Date" */}
          <Text style={[styles.dateText, !birthDate && styles.datePlaceholder]}>
            {birthDate ? new Date(birthDate).toLocaleDateString('he-IL') : 'בחירת תאריך'}
          </Text>
        </TouchableOpacity>
        <Text style={styles.agePreview}>{getAgeText(birthDate)}</Text>

        <Text style={styles.label}>מין</Text>
        <View style={styles.choiceRow}>
          {(
            [
              { key: 'girl', label: 'תינוקת', icon: 'gender-female' as IconName },
              { key: 'boy', label: 'תינוק', icon: 'gender-male' as IconName },
            ] as const
          ).map((o) => (
            <TouchableOpacity
              key={o.key}
              style={[styles.choice, gender === o.key && styles.choiceOn]}
              onPress={() => {
                setGenderEdit(o.key);
                setStatus('idle');
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected: gender === o.key }}
              accessibilityLabel={o.label}
            >
              <MaterialCommunityIcons name={o.icon} size={22} color={colors.text} />
              <Text style={[styles.choiceLabel, gender === o.key && styles.choiceLabelOn]}>
                {o.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.hint}>קובע את לשון הטקסטים ואת גוון האפליקציה</Text>

        <Text style={styles.label}>איך מאכילים בדרך כלל</Text>
        <View style={styles.choiceRow}>
          {(
            [
              { key: 'bottle', label: 'בקבוק', icon: FEEDING_ICON.bottle },
              { key: 'breast', label: 'הנקה', icon: FEEDING_ICON.breast },
            ] as const
          ).map((o) => (
            <TouchableOpacity
              key={o.key}
              style={[styles.choice, feeding === o.key && styles.choiceOn]}
              onPress={() => {
                setFeedingEdit(o.key);
                setStatus('idle');
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected: feeding === o.key }}
              accessibilityLabel={o.label}
            >
              <MaterialCommunityIcons name={o.icon} size={22} color={colors.text} />
              <Text style={[styles.choiceLabel, feeding === o.key && styles.choiceLabelOn]}>
                {o.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.hint}>רק ברירת המחדל — בתיעוד עצמו תמיד אפשר לבחור אחרת</Text>

        <Button label="שמירה" onPress={onSave} disabled={!dirty || !valid} />

        {status === 'saved' && (
          <Text style={styles.saved}>נשמר! הפרופיל של {profile.name} מעודכן</Text>
        )}
        {status === 'error' && (
          <Text style={styles.error}>השמירה לא הצליחה — בדקו את החיבור ונסו שוב</Text>
        )}
      </View>

      <TouchableOpacity
        style={styles.accountRow}
        onPress={() => navigation.navigate('Medications')}
        accessibilityLabel="תרופות ותוספים"
      >
        <Ionicons name="chevron-back" size={18} color={colors.textMuted} />
        <Text style={styles.accountLabel}>תרופות ותוספים</Text>
        <Ionicons name="medkit-outline" size={18} color={colors.textLight} />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.accountRow}
        onPress={replayOnboarding}
        accessibilityLabel="הצגת ההדרכה מחדש"
      >
        <Ionicons name="chevron-back" size={18} color={colors.textMuted} />
        <Text style={styles.accountLabel}>הדרכה: איך מתעדים</Text>
        <Ionicons name="help-circle-outline" size={18} color={colors.textLight} />
      </TouchableOpacity>

      {/* פעולות חשבון — כאן ולא בכותרת דף הבית, ששמורה לניווט */}
      <TouchableOpacity
        style={styles.accountRow}
        onPress={() => navigation.navigate('Invite')}
        accessibilityLabel="הוספת בן משפחה"
      >
        <Ionicons name="chevron-back" size={18} color={colors.textMuted} />
        <Text style={styles.accountLabel}>הוספת בן משפחה</Text>
        <Ionicons name="person-add-outline" size={18} color={colors.textLight} />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.accountRow}
        onPress={() => navigation.navigate('ChangePassword')}
        accessibilityLabel="שינוי סיסמה"
      >
        {/* ב-RTL האייקון המוביל יושב בימין והחץ סוגר בשמאל */}
        <Ionicons name="chevron-back" size={18} color={colors.textMuted} />
        <Text style={styles.accountLabel}>שינוי סיסמה</Text>
        <Ionicons name="key-outline" size={18} color={colors.textLight} />
      </TouchableOpacity>

      <TouchableOpacity style={styles.accountRow} onPress={logout} accessibilityLabel="יציאה">
        <View style={{ width: 18 }} />
        <Text style={[styles.accountLabel, styles.logoutLabel]}>יציאה</Text>
        <Ionicons name="log-out-outline" size={18} color={colors.danger} />
      </TouchableOpacity>

      {/* מחיקה אינה יציאה, ולכן היא לא יושבת לידה: יש ביניהן מרווח
          והסבר, כדי שלא תילחץ בטעות במקום להתנתק */}
      <TouchableOpacity
        style={[styles.accountRow, styles.deleteRow]}
        onPress={() => navigation.navigate('DeleteAccount')}
        accessibilityRole="button"
        accessibilityLabel="מחיקת החשבון"
      >
        <Ionicons name="chevron-back" size={18} color={colors.textMuted} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.accountLabel, styles.logoutLabel]}>מחיקת החשבון</Text>
          <Text style={styles.deleteHint}>החשבון נמחק לצמיתות</Text>
        </View>
        <Ionicons name="trash-outline" size={18} color={colors.danger} />
      </TouchableOpacity>

      <DatePickerModal
        visible={pickerOpen}
        value={birthDate}
        onSelect={(d) => {
          setBirthDateEdit(d);
          setStatus('idle');
        }}
        onClose={() => setPickerOpen(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  choiceRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.xs },
  choice: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  choiceOn: { borderColor: colors.pinkAccent, backgroundColor: colors.pink },
  choiceLabel: { fontSize: 13, color: colors.textMuted },
  choiceLabelOn: { color: colors.text, fontWeight: '700' },
  hint: { fontSize: 12, color: colors.textLight, marginBottom: spacing.md, textAlign: 'right' },
  container: { flex: 1, backgroundColor: colors.cream },
  // הריווח התחתון מפנה מקום לסרגל הטאבים ולכפתור ההוספה שמרחפים מעליו
  content: { padding: spacing.md, paddingBottom: 120 },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.lg,
    ...shadow.soft,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.md,
    textAlign: 'right',
  },
  photoSection: { alignItems: 'center', marginBottom: spacing.lg },
  photo: { width: 92, height: 92, borderRadius: 46, backgroundColor: colors.pink },
  photoPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  photoBadge: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.pinkAccent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.white,
  },
  photoHint: { fontSize: 12, color: colors.textMuted, marginTop: spacing.sm },
  photoRemove: { fontSize: 12, color: colors.danger, fontWeight: '600', marginTop: spacing.xs },
  photoError: {
    fontSize: 12,
    color: colors.danger,
    textAlign: 'center',
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
    lineHeight: 17,
  },
  photoPending: {
    fontSize: 12,
    color: colors.blueAccent,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textLight,
    marginBottom: spacing.xs,
    textAlign: 'right',
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: 15,
    color: colors.text,
    textAlign: 'right',
    backgroundColor: colors.cream,
    marginBottom: spacing.md,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    minHeight: 56,
    marginTop: spacing.md,
    ...shadow.soft,
  },
  accountLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    textAlign: 'right',
  },
  logoutLabel: { color: colors.danger },
  deleteRow: { marginTop: spacing.lg },
  deleteHint: { fontSize: 12, color: colors.textMuted, textAlign: 'right', marginTop: 1 },
  dateText: { fontSize: 15, color: colors.text, textAlign: 'right' },
  datePlaceholder: { color: colors.textMuted },
  agePreview: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'right',
    marginTop: -spacing.sm,
    marginBottom: spacing.md,
  },
  saved: {
    fontSize: 14,
    color: colors.success,
    textAlign: 'center',
    marginTop: spacing.sm,
    fontWeight: '600',
  },
  error: {
    fontSize: 14,
    color: colors.danger,
    textAlign: 'center',
    marginTop: spacing.sm,
    fontWeight: '600',
  },
});
