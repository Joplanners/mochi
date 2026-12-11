import { HolidayDef, SmartStickerDef } from '../types/planner.types';

export const SMART_STICKERS: SmartStickerDef[] = [
  { id: 'stk-fire', category: 'urgent', labelEn: 'Super Urgent!', labelEs: '¡Súper Urgente!', aiWeight: 5 },
  { id: 'stk-star', category: 'appointment', labelEn: 'Appointment', labelEs: 'Solo Cita', aiWeight: 4 },
  { id: 'stk-bell', category: 'reminder', labelEn: 'Reminder', labelEs: 'Recordatorio', aiWeight: 3 },
  { id: 'stk-matcha', category: 'chill', labelEn: 'Chill / Low Prio', labelEs: 'Relax / Sin prisa', aiWeight: 1 },
  { id: 'stk-paw', category: 'celebrate', labelEn: 'Milestone', labelEs: 'Meta Gatuna', aiWeight: 4 },
];

export const HOLIDAYS: HolidayDef[] = [
  {
    monthDay: '01-01',
    nameEn: "New Year's Day",
    nameEs: 'Año Nuevo',
    catSassyReactionEn: "Meow?! Today is New Year's Day and you have tasks to do?! Don't you ever rest, human?! 🐾",
    catSassyReactionEs: '¡¿Miau?! ¡Hoy es Año Nuevo y tienes cosas anotadas por hacer! ¿Acaso no descansas nunca? 🐾',
  },
  {
    monthDay: '12-25',
    nameEn: 'Christmas Day',
    nameEs: 'Navidad',
    catSassyReactionEn: 'Hold my whiskers! Today is Christmas! You actually wrote tasks for today? Do you not rest?! 🎄🙀',
    catSassyReactionEs: '¡Por mis bigotes! ¡Hoy es Navidad! ¿Tienes esto por hacer hoy, no descansas? 🎄🙀',
  },
  {
    monthDay: '10-31',
    nameEn: 'Halloween',
    nameEs: 'Halloween',
    catSassyReactionEn: 'Spooky day! Working instead of eating treats? I sorted your urgent stickers first so you can go party! 🎃',
    catSassyReactionEs: '¡Día misterioso! ¿Trabajando en vez de comer dulces? ¡Prioricé tus stickers urgentes para que descanses! 🎃',
  },
  {
    monthDay: '02-14',
    nameEn: "Valentine's Day",
    nameEs: 'San Valentín',
    catSassyReactionEn: "Happy Valentine's Day! 💖✨ Don't forget to celebrate love, self-care, and cozy moments today! 💕🐱",
    catSassyReactionEs: '¡Feliz Día del Amor! 💖✨ Recuerda darte cariño, celebrar con quienes quieres y disfrutar este día 💕🐱',
  },
];
