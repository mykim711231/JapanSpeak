import { useEffect, useRef, useState } from 'react';
import { speakAsync, stopSpeak } from '../lib/tts';
import Icon from './Icon';

export default function AudioButton({ text, kind = 'word', className = '' }: {
  text: string;
  kind?: 'word' | 'example';
  className?: string;
}) {
  const [playing, setPlaying] = useState(false);
  const request = useRef(0);

  useEffect(() => () => { request.current += 1; }, []);

  const toggle = () => {
    if (playing) {
      request.current += 1;
      setPlaying(false);
      stopSpeak();
      return;
    }
    const current = ++request.current;
    setPlaying(true);
    void speakAsync(text).catch(() => {}).finally(() => {
      if (request.current === current) setPlaying(false);
    });
  };

  const label = kind === 'word' ? '단어 발음' : '예문';
  const action = playing ? '멈추기' : '듣기';
  const baseClass = 'flex-none rounded-full bg-brand text-white transition hover:bg-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
  const shapeClass = kind === 'word'
    ? 'grid h-10 w-10 place-items-center'
    : 'inline-flex h-9 items-center gap-1.5 px-3 text-sm font-semibold';

  return (
    <button
      type="button"
      aria-label={`${label} ${action}`}
      title={`${label} ${action}`}
      aria-pressed={playing}
      onClick={toggle}
      className={`${baseClass} ${shapeClass} ${className}`}
    >
      <Icon name={playing ? 'stop' : 'speaker'} size={kind === 'word' ? 20 : 16} />
      {kind === 'example' && <span>{`예문 ${action}`}</span>}
    </button>
  );
}
