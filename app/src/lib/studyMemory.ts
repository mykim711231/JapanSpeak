import { loadWordbook, type WordbookTopic } from './wordbook';
import { vocabularyVerse } from './studyContent';

export const topicGroups = (topic: WordbookTopic) =>
  topic.groups?.length ? topic.groups : [{ title: '함께 외울 확장 단어', words: topic.words }];

export async function loadStudyMemory(id: string) {
  const topic = await loadWordbook().then((book) => book.topics.find((item) => item.id === id)).catch(() => undefined);
  return topic ? topicGroups(topic).flatMap((group) =>
    group.words.map((word) => vocabularyVerse({ zh: word.term, pinyin: word.reading, ko: word.ko }))) : [];
}
