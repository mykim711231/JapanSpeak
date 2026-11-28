import WordbookView from '../components/WordbookView';

export default function DictionaryPage() {
  return (
    <main className="space-y-4 p-4 pb-28">
      <div>
        <h1 className="text-xl font-bold">단어장</h1>
        <p className="mt-1 text-sm text-slate-600">기본 단어를 확인하고, 과별 주제 단어를 묶음으로 암기하세요.</p>
      </div>
      <WordbookView />
    </main>
  );
}
