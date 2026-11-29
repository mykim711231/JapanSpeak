// @ts-nocheck
// Builds Doc/Dictionary/approved-examples.json from the wordbook review worklist.
// Only tasks with status=approved, field=example and approvalType=product_owner are used.
// Candidate text, Korean, reading and source are cross-checked; nothing is generated.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = fileURLToPath(new URL('..', import.meta.url));
const repo = join(app, '..');
const reports = join(repo, '..', 'reports', 'wordbook');
const outFile = join(repo, 'Doc', 'Dictionary', 'approved-examples.json');

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const worklistPath = join(reports, 'worklist', 'by-app', 'JapanSpeak.json');
const reviewPath = join(reports, 'review', 'JapanSpeak.json');
const candidatesPath = join(reports, 'candidates', 'JapanSpeak.json');

const worklist = readJson(worklistPath);
const review = readJson(reviewPath);
const candidates = readJson(candidatesPath);

const reviewByKey = new Map();
for (const entry of review.entries ?? []) {
  if (entry.id) reviewByKey.set(entry.id, entry);
  if (entry.term) reviewByKey.set(entry.term, entry);
}
const candidatesByKey = new Map();
for (const entry of candidates.entries ?? []) {
  if (entry.id) candidatesByKey.set(entry.id, entry);
  if (entry.term) candidatesByKey.set(entry.term, entry);
}

const lessons = new Map();
for (let vol = 1; vol <= 8; vol += 1) {
  const file = join(app, 'public', 'data', `lessons-vol${vol}.json`);
  if (!existsSync(file)) continue;
  for (const lesson of readJson(file)) lessons.set(lesson.id, lesson);
}

const fieldText = (candidate) => {
  const lesson = lessons.get(candidate.source?.lessonId);
  if (!lesson) return null;
  const index = Number(candidate.source.index);
  if (!Number.isInteger(index)) return null;
  if (candidate.source.field === 'basic' || candidate.source.field === 'applied') {
    const dialog = (lesson.dialogs ?? []).find((item) =>
      item.title?.includes(candidate.source.field === 'basic' ? '기본' : '응용'));
    const turn = dialog?.turns?.[index];
    return turn ? { text: turn.verse?.zh, ko: turn.verse?.ko } : null;
  }
  if (candidate.source.field === 'phrases') {
    const examples = (lesson.patterns ?? []).flatMap((group) => group.examples ?? []);
    const example = examples[index];
    return example ? { text: example.zh, ko: example.ko } : null;
  }
  if (candidate.source.field === 'vocab.example') {
    const word = (lesson.vocab ?? [])[index];
    return word ? { text: word.exZh, ko: word.exKo } : null;
  }
  return null;
};

const sameSource = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const tasks = (worklist.tasks ?? []).filter((task) =>
  task.field === 'example' && task.status === 'approved' && task.approvalType === 'product_owner');

const entries = [];
const skipped = [];
const counts = {
  approvedTasks: tasks.length,
  candidateRefsResolved: 0,
  candidateFileMatches: 0,
  textSourceMatches: 0,
  koSourceMatches: 0,
  readingPresent: 0,
};

for (const task of tasks) {
  const ref = String(task.candidateRef ?? '');
  const parsed = /^reports\/wordbook\/review\/JapanSpeak\.json#(.+)#(\d+)$/.exec(ref);
  const entryKey = parsed?.[1] ?? task.entryId;
  const index = parsed ? Number(parsed[2]) : -1;
  const reviewEntry = reviewByKey.get(entryKey) ?? reviewByKey.get(task.entryId);
  const candidate = reviewEntry?.accepted?.[index];
  if (!candidate) {
    skipped.push({ entryId: task.entryId, reason: 'candidate-ref-unresolved', candidateRef: ref });
    continue;
  }
  counts.candidateRefsResolved += 1;
  if (!candidate.text || !candidate.ko || !candidate.reading || !candidate.source) {
    skipped.push({ entryId: task.entryId, reason: 'candidate-field-missing', candidateRef: ref });
    continue;
  }
  counts.readingPresent += Number(Boolean(candidate.reading));

  const candidateEntry = candidatesByKey.get(entryKey) ?? candidatesByKey.get(task.entryId);
  const candidateMatch = (candidateEntry?.candidates ?? []).find((item) =>
    item.text === candidate.text && sameSource(item.source, candidate.source));
  if (!candidateMatch
    || candidateMatch.ko !== candidate.ko
    || candidateMatch.reading !== candidate.reading
    || candidateMatch.text !== candidate.text) {
    skipped.push({ entryId: task.entryId, reason: 'candidate-file-mismatch', candidateRef: ref });
    continue;
  }
  counts.candidateFileMatches += 1;

  const source = fieldText(candidate);
  if (!source) {
    skipped.push({ entryId: task.entryId, reason: 'source-unresolved', candidateRef: ref });
    continue;
  }
  if (source.text !== candidate.text) {
    skipped.push({ entryId: task.entryId, reason: 'text-source-mismatch', candidateRef: ref });
    continue;
  }
  counts.textSourceMatches += 1;
  if (source.ko && source.ko !== candidate.ko) {
    skipped.push({ entryId: task.entryId, reason: 'ko-source-mismatch', candidateRef: ref });
    continue;
  }
  if (source.ko) counts.koSourceMatches += 1;

  entries.push({
    entryId: task.entryId,
    term: task.headword ?? task.entryId,
    field: 'example',
    text: candidate.text,
    reading: candidate.reading,
    ko: candidate.ko,
    source: candidate.source,
    match: candidate.match ?? '',
    warnings: candidate.warnings ?? [],
    taskId: task.taskId,
    sourceRef: task.sourceRef,
    candidateRef: task.candidateRef,
    approvalType: task.approvalType,
    reviewer: task.reviewer ?? '',
    approvedAt: task.updatedAt ?? '',
    note: task.note ?? '',
  });
}

const output = {
  app: 'JapanSpeak',
  generatedAt: new Date().toISOString(),
  field: 'example',
  approvalType: 'product_owner',
  provenance: {
    worklist: { path: 'reports/wordbook/worklist/by-app/JapanSpeak.json', generatedAt: worklist.generatedAt ?? '' },
    review: { path: 'reports/wordbook/review/JapanSpeak.json', generatedAt: review.generatedAt ?? '' },
    candidates: { path: 'reports/wordbook/candidates/JapanSpeak.json', generatedAt: candidates.generatedAt ?? '' },
  },
  verification: { ...counts, appliedEntries: entries.length, skipped: skipped.length },
  skipped,
  entries,
};
writeFileSync(outFile, `${JSON.stringify(output, null, 2)}\n`);
console.log(`approved examples: ${entries.length} written, ${skipped.length} skipped -> ${outFile}`);
if (skipped.length) console.log(JSON.stringify(skipped.slice(0, 10), null, 2));
