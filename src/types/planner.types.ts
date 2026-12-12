export type Language = 'en' | 'es';

export type SyncMode = 'local' | 'cloud';

export type AppView = 'planner' | 'pomodoro' | 'calculators' | 'vibe';

export type CatMood = 'idle' | 'happy' | 'talking' | 'shocked' | 'celebrating' | 'thinking';

export type StickerCategory =
  | 'urgent'
  | 'appointment'
  | 'reminder'
  | 'chill'
  | 'celebrate';

export interface SmartStickerDef {
  id: string;
  category: StickerCategory;
  labelEn: string;
  labelEs: string;
  aiWeight: number;
}

export interface PlacedSticker {
  instanceId: string;
  stickerId: string;
  category: StickerCategory;
  x: number;
  y: number;
  rotation: number;
}

export interface PlannerTask {
  id: string;
  text: string;
  dueDate?: string;
  dueTime?: string;
  completed: boolean;
  stickerId?: string;
  stickerCategory?: StickerCategory;
  aiPriorityNote?: string;
}

export interface DayData {
  dateKey: string;
  diaryText: string;
  waterGlasses: number;
  mealsLogged: string[];
  tasks: PlannerTask[];
  floatingStickers: PlacedSticker[];
}

export interface DaySummary {
  dateKey: string;
  taskCount: number;
  urgentCount: number;
  stickerCount: number;
  waterGlasses: number;
}

export interface MochiAlert {
  id: string;
  kind: 'water' | 'schedule' | 'urgent' | 'holiday' | 'deliverable';
  title: string;
  message: string;
  relatedTaskText?: string;
}

export interface DeliverableHelpResult {
  steps: string[];
  sources: { title: string; summary: string; url?: string }[];
  outline: string;
  catNote: string;
}

export interface HolidayDef {
  monthDay: string;
  nameEn: string;
  nameEs: string;
  catSassyReactionEn: string;
  catSassyReactionEs: string;
}

export type GuideStep =
  | 'WELCOME'
  | 'PICK_DAY'
  | 'ADD_ENTRY'
  | 'ASK_FINISHED'
  | 'DONE_DAY'
  | 'FREE_MODE';
