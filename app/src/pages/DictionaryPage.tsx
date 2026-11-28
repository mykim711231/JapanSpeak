import WordbookView from '../components/WordbookView';

export default function DictionaryPage() {
  return (
    <main className="space-y-4 p-4 pb-28">
      <div>
        <h1 className="text-xl font-bold">단어장</h1>
        <p className="mt-1 text-sm text-slate-600">과별 주제에 맞는 확장 단어를 의미 묶음으로 확인하고 암기하세요.</p>
      </div>
      <WordbookView />
    </main>
  );
}
