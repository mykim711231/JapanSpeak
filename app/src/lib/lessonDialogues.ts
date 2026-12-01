import type { DialogSection, Lesson, Verse } from '../types/lesson';

type Placement = { tab: 'basic' | 'applied'; key: string };
type Extra = { verse: Verse; key: string };

const sentence = (text: string) => text.normalize('NFKC').replace(/[\p{P}\p{Z}\s]/gu, '');

export function lessonDialogues(lesson: Lesson) {
  let basic: DialogSection[];
  let applied: DialogSection[];
  if (lesson.dialogs.some((dialog) => dialog.group)) {
    basic = lesson.dialogs.filter((dialog) => dialog.group === 'basic');
    applied = lesson.dialogs.filter((dialog) => dialog.group === 'applied');
  } else {
    const primary = lesson.dialogs.find((dialog) => dialog.title.includes('기본 대화')) ?? lesson.dialogs[0];
    basic = primary ? [primary] : [];
    applied = lesson.dialogs.filter((dialog) => dialog !== primary && dialog.title.includes('응용 대화'));
  }
  const dialogueLines = [
    ...basic.flatMap((dialog) => dialog.turns).map(({ verse }, index) => ({ verse, tab: 'basic' as const, key: `basic-${index}` })),
    ...applied.flatMap((dialog) => dialog.turns).map(({ verse }, index) => ({ verse, tab: 'applied' as const, key: `applied-${index}` })),
  ].map((line) => ({ ...line, text: sentence(line.verse.zh) }));
  const extra: Extra[] = [];
  const placements = new Map<string, Placement>();
  const added = new Map<string, Placement>();
  const indices = { required: 0, expanded: 0 };
  for (const group of lesson.patterns) {
    const kind = group.title.includes('필수') ? 'required' : 'expanded';
    for (const verse of group.examples) {
      const key = `${kind}-${indices[kind]++}`;
      const text = sentence(verse.zh);
      if (!text) continue;
      const dialogue = dialogueLines.find((line) => line.text.includes(text));
      const earlier = dialogue ?? added.get(text);
      if (earlier) {
        placements.set(key, earlier);
      } else {
        const location = { tab: 'basic' as const, key };
        extra.push({ verse, key });
        placements.set(key, location);
        added.set(text, location);
      }
    }
  }
  return { basic, applied, extra, placements };
}
