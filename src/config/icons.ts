import { MaterialCommunityIcons } from '@expo/vector-icons';
import { BabyLog } from '../types';

/**
 * שפת האייקונים של האפליקציה, במקום אחד.
 *
 * הכול מ-MaterialCommunityIcons, שכבר מותקנת ושכבר הייתה בשימוש במסך
 * הבית. היומן וחלון התיעוד השתמשו באימוג'י, ולכן אותו רישום נראה
 * אחרת בשני מסכים. זו הרחבה של שפה קיימת ולא שפה חדשה.
 *
 * במכוון לא Lucide או Phosphor: הן מצוינות כלליות, אבל חסרות את
 * אייקוני הדומיין שהאפליקציה הזו בנויה סביבם — החלפת חיתול והנקה.
 */
export type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

/** סוג הרישום → אייקון. זהה למה שמסך הבית כבר מציג. */
export const LOG_ICON: Record<BabyLog['type'], IconName> = {
  feeding: 'baby-bottle-outline',
  sleep: 'weather-night',
  diaper: 'human-baby-changing-table',
  note: 'note-text-outline',
  medication: 'pill',
  // המבנה הישן, נשאר לתצוגה של רישומים שנכתבו לפני המעבר לרשימת תרופות
  vitamin: 'white-balance-sunny',
  iron: 'water',
};

/** אופן ההאכלה → אייקון */
export const FEEDING_ICON: Record<'bottle' | 'breast' | 'solids', IconName> = {
  bottle: 'baby-bottle-outline',
  breast: 'mother-nurse',
  solids: 'bowl-mix-outline',
};

/** הבחירה בבוחר התרופות, לפי הסדר שבו היא מוצגת */
export const MED_ICONS: IconName[] = [
  'pill',
  'white-balance-sunny',
  'water',
  'baby-bottle-outline',
  'bottle-tonic-outline',
  'leaf',
  'needle',
  'bandage',
];

/**
 * אימוג'י ישן → אייקון.
 *
 * האייקון של תרופה נשמר ב-Firestore בכל רישום שנוצר, ולכן יש שם
 * אימוג'י אצל ארבע משפחות. במקום לשכתב את הנתונים שלהן, מתרגמים
 * בתצוגה — רשומה ישנה נראית חדשה בלי שנגענו בה.
 */
const LEGACY: Record<string, IconName> = {
  '💊': 'pill',
  '☀️': 'white-balance-sunny',
  '💧': 'water',
  '🍼': 'baby-bottle-outline',
  '🧴': 'bottle-tonic-outline',
  '🌿': 'leaf',
  '💉': 'needle',
  '🩹': 'bandage',
  // הופיעו בגרסאות מוקדמות
  '😴': 'weather-night',
  '💩': 'human-baby-changing-table',
  '📝': 'note-text-outline',
};

/**
 * האייקון של תרופה, מכל ערך ששמור בשדה.
 *
 * רישומים חדשים שומרים שם אייקון; ישנים שומרים אימוג'י. שתי הצורות
 * נתמכות, ולכן אין צורך במיגרציה ואין רגע שבו חצי מהרשימה נשברת.
 */
export function medIcon(stored?: string): IconName {
  if (!stored) return 'pill';
  if (stored in MaterialCommunityIcons.glyphMap) return stored as IconName;
  return LEGACY[stored] ?? 'pill';
}
