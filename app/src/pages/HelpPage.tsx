import { type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import { speak } from '../lib/tts';
import { isIOS } from '../lib/inapp';

const L = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link to={to} className="text-brand font-semibold underline">{children}</Link>
);
const Tip = ({ children }: { children: ReactNode }) => (
  <p className="text-xs text-slate-500 mt-2 inline-flex gap-1.5 items-start"><Icon name="bulb" size={14} className="shrink-0 mt-0.5" /><span>{children}</span></p>
);
const Box = ({ children }: { children: ReactNode }) => (
  <div className="rounded-xl border border-brand-200 bg-brand-50 p-3 text-slate-800">{children}</div>
);

/** 평면 아코디언 항목 */
function Item({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="group rounded-2xl border border-slate-200 bg-white overflow-hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 font-semibold hover:bg-brand-50/50">
        <span className="flex-1 text-sm">{title}</span>
        <Icon name="chevronRight" size={16} className="flex-none text-slate-400 transition-transform group-open:rotate-90" />
      </summary>
      <div className="border-t border-slate-200 p-4 text-sm space-y-3">{children}</div>
    </details>
  );
}

function AudioTest() {
  return (
    <button type="button" onClick={() => void speak('こんにちは。日本語の音声を確認しましょう。')}
      className="inline-flex items-center gap-1.5 rounded-full bg-brand text-white text-sm font-semibold px-4 py-2">
      <Icon name="speaker" size={16} /> 테스트 재생
    </button>
  );
}

export default function HelpPage() {
  return (
    <main className="p-4 pb-28 space-y-6">
      <header>
        <h1 className="text-xl font-bold inline-flex items-center gap-2"><Icon name="help" size={22} /> 도움말</h1>
        <p className="text-sm text-slate-500 mt-1">앱 버전 v{__APP_VERSION__} · 처음 사용하시거나 막힐 때 여기를 보세요.</p>
      </header>

      {/* ── 하고 싶은 일 ── */}
      <section className="space-y-2">
        <h2 className="px-1 text-sm font-bold text-slate-500">하고 싶은 일</h2>

        <Item title="이 앱으로 어떻게 학습하나요?">
          <Box>
            <p><b>현재 파일럿 버전</b>입니다. vol1 1과만 수록되어 있으며, 나머지 권은 순차적으로 추가합니다.</p>
          </Box>
          <p>JapanSpeak는 <b>상황과 대화로 익히는 회화 앱</b>입니다. 관계에 맞는 실제 대화를 듣고, 단어를 익힌 뒤 대사를 따라 말해 보세요.</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li><b>대화</b> — 친구·직장·서비스 상황별 현대 회화를 듣고 따라 말합니다.</li>
            <li><b>주요 단어 · 묶음 단어</b> — 과의 어휘를 확인하고 주제별로 함께 익혀요.</li>
            <li><L to="/study">학습 메뉴</L>에서 10분 데일리·심화 학습·편하게 듣기로 이어서 연습할 수 있어요.</li>
          </ul>
          <Tip>듣기 → 가리고 따라 말하기 → 확인 순서로 반복하면 효과가 큽니다. 처음엔 요미가나와 한글을 켜고, 익숙해지면 끄세요.</Tip>
        </Item>

        <Item title="일본어·요미가나·한글 표시 조절하기">
          <ol className="list-decimal pl-5 space-y-1.5">
            <li>과 화면 위쪽의 <b>일본어 · 요미가나 · 한글</b> 칩을 누르면 바로 켜고 꺼집니다. 요미가나는 글자 위에 한 글자씩 표시돼요.</li>
            <li>일본어 글자를 <b>탭</b>하면 단어의 뜻·예문을 단어장 시트로 볼 수 있어요.</li>
            <li><b>설정 → 한글 음성</b>을 켜면 10분 데일리·편하게 듣기에서 일본어 다음에 한글 번역을 읽어 줘요.</li>
            <li>기본값은 <L to="/settings">설정 → 글자 표시</L>에서도 바꿀 수 있어요.</li>
            <li><b>글자 크기</b>는 보통 / 크게 / 아주 크게 3단계, <b>청색광 차단</b>은 4단계입니다.</li>
          </ol>
          <Tip>일본어만 보고 외우려면 요미가나·한글을 끄고, 듣기만 연습하려면 셋 다 끄고 소리에 집중해 보세요.</Tip>
        </Item>

        <Item title="형광펜(이해도 표시) 사용법">
          <p>문장 카드의 듣기 버튼 아래 동그라미를 누를 때마다 색이 바뀝니다.</p>
          <ul className="space-y-1.5">
            <li className="flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-full bg-green-600" /> <b>초록</b> — 바로 이해됨</li>
            <li className="flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-full bg-yellow-500" /> <b>노랑</b> — 헷갈림</li>
            <li className="flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-full bg-red-600" /> <b>빨강</b> — 완전 생소 (북마크)</li>
            <li className="flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-full border-2 border-slate-300" /> <b>없음</b> — 표시 안 함</li>
          </ul>
          <Tip>표시는 이 기기에만 저장됩니다. 기기를 바꿀 땐 <L to="/settings">설정 → 기록 백업</L>을 사용하세요.</Tip>
        </Item>

        <Item title="앱으로 설치하기">
          <ul className="space-y-2">
            <li>첫 접속 때 <b>전권 교재·단어장·음원 목록</b>을 자동 저장해요. <b>녹음 음성</b>을 선택하고 자동 저장을 켰을 때만 녹음 음원을 자동으로 이어서 저장해요.</li>
            <li><b>Android (Chrome)</b> — 메뉴(⋮) → <b>홈 화면에 추가</b> 또는 <b>앱 설치</b></li>
            <li><b>iPhone / iPad (Safari)</b> — 공유(↑) → <b>홈 화면에 추가</b></li>
            <li><b>PC (Chrome·Edge)</b> — 주소창 오른쪽의 <b>설치(⊕)</b> 아이콘</li>
            <li className="text-xs text-slate-500">카카오톡 등 인앱 브라우저에서는 설치가 안 됩니다. 주소를 복사해 Chrome/Safari에서 여세요.</li>
          </ul>
        </Item>

        <Item title="기록 백업과 복원">
          <p>진도·형광펜·설정은 서버가 아니라 <b>이 기기 안에만</b> 저장됩니다. 브라우저 데이터를 지우거나 앱을 삭제하면 사라져요.</p>
          <ol className="list-decimal pl-5 space-y-1.5">
            <li><L to="/settings">설정 → 기록 백업</L> → <b>백업 파일 저장</b></li>
            <li>새 기기·재설치 후 <b>백업에서 복원</b>으로 파일을 선택</li>
          </ol>
        </Item>

        <Item title="업데이트 / 삭제">
          <ul className="list-disc pl-5 space-y-1.5">
            <li><b>업데이트</b> — 앱이 새 버전을 자동으로 받아 다음 실행에 적용해요. 바로 적용하려면 <b>설정 → 정보 → 업데이트 확인</b>을 누르세요. 학습 진도·설정·저장한 음원은 유지돼요.</li>
            <li><b>음원만 정리</b> — 설정 → 초기화 → <b>다운로드한 음원 비우기</b></li>
            <li><b>완전 삭제</b> — 홈 화면 아이콘을 길게 눌러 삭제. 진도까지 지우려면 설정의 <b>전체 초기화</b>를 먼저 하세요.</li>
          </ul>
        </Item>
      </section>

      {/* ── 막힌 일 ── */}
      <section className="space-y-2">
        <h2 className="px-1 text-sm font-bold text-slate-500">막힌 일</h2>

        <Item title="음성이 안 들려요">
          <Box>
            <p>기본값은 <b>기기 음성</b>입니다. <L to="/settings">설정 → 소리 → 재생 방식</L>에서 <b>녹음 음성</b>으로 바꾸면 미리 합성된 mp3를 재생합니다.</p>
          </Box>
          <p className="text-xs text-slate-500"><b>기기 음성</b>은 일본어 음성이 2개 이상일 때 <b>화자 분리</b>와 <b>단일 음성</b> 중에 고를 수 있어요. <b>녹음 음성</b>은 항상 A·B 화자를 서로 다른 음원으로 재생해요.</p>
          <AudioTest />
          <p className="font-bold pt-1">확인 순서</p>
          <ol className="list-decimal pl-5 space-y-1.5">
            <li>기기 볼륨과 <b>무음(진동) 모드</b>를 확인하세요. {isIOS() && '아이폰은 무음 스위치가 켜져 있으면 소리가 나지 않을 수 있어요.'}</li>
            <li>카카오톡·네이버 등 <b>앱 안에서 연 화면</b>이면 음성이 제한됩니다. Chrome/Safari에서 열어 주세요.</li>
            <li><b>기기 음성</b>은 스마트폰에 일본어 음성팩을 설치해야 오프라인에서 들을 수 있어요. {isIOS() && '아이폰은 웹에 언어당 음성 1개만 노출되어 더 자연스러운 발음은 녹음 음성을 사용하세요.'}</li>
            <li><b>녹음 음성</b>은 설정의 <b>인터넷 없이 듣기</b>에서 저장 완료 여부를 확인하세요.</li>
          </ol>
          <p>너무 빠르게 들리면 <L to="/settings">설정 → 소리</L>에서 <b>속도</b>를 0.80× 정도로 낮춰 보세요.</p>
        </Item>

        <Item title="설치한 앱이 바로 닫혀요 (구형 Android)">
          <Box>
            <p><b>Android 8·9는 Chrome 138이 마지막 지원 버전</b>이에요. Chrome 139부터는 Android 10 이상이 필요해요.</p>
            <a href="https://groups.google.com/a/chromium.org/g/chromium-dev/c/vEZz0721rUY" target="_blank" rel="noopener noreferrer" className="inline-block text-brand font-semibold underline mt-2">Chrome 팀의 지원 종료 안내</a>
          </Box>
          <p><b>전체 기능은 지원 중인 Android와 최신 Chrome에서 이용해 주세요.</b> Android 9 이하 또는 Chrome 138 이하에서는 기본 학습 모드로 자동 실행해요.</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li><b>사용 가능</b> — 대화·단어, 요미가나, 문장별·전체 듣기, 편하게 듣기, 진도 저장·백업.</li>
            <li><b>제한</b> — 10분 데일리, 심화 학습, 마이크 녹음, 잠금화면 재생 조작.</li>
          </ul>
          <p><b>Chrome 바로가기를 사용해 보세요:</b></p>
          <ol className="list-decimal pl-5 space-y-2">
            <li><a href={`${import.meta.env.BASE_URL}browser.html#/`} className="text-brand font-semibold underline">브라우저 호환 모드 열기</a>를 누르세요. 설정 → 화면에서도 열 수 있어요.</li>
            <li>Chrome의 <b>⋮ → 홈 화면에 추가 → 바로가기 만들기</b>를 선택하세요.</li>
            <li>새로 만든 <b>JapanSpeak · 브라우저</b> 바로가기로 여세요. 같은 Chrome의 학습 기록을 사용해요.</li>
          </ol>
          <Tip>바로가기를 만들기 위해 기존 앱을 삭제하거나 Chrome 데이터를 지울 필요는 없어요. 바로가기 실행도 안 되면 Chrome에서 직접 열어 사용하세요.</Tip>
        </Item>

        <Item title="내 진도가 사라졌어요">
          <p>브라우저 데이터가 지워졌거나 다른 브라우저/기기에서 열었을 수 있어요. 진도는 기기마다 따로 저장됩니다. 미리 백업해 두었다면 <L to="/settings">설정 → 기록 백업</L>에서 복원하세요.</p>
        </Item>

        <Item title="음성이 사람 목소리가 아니에요">
          <p>기기 음성은 스마트폰의 음성 합성을 사용합니다. 녹음 음성은 Microsoft Edge Neural 음성으로 만들었습니다. <L to="/settings">설정 → 소리</L>에서 재생 방식과 일본어 기기 음성을 선택할 수 있어요.</p>
        </Item>

        <Item title="내용이 틀린 것 같아요">
          <p>학습 콘텐츠는 학습용으로 제공됩니다. 오류를 발견하면 <L to="/settings/about">앱 정보</L> 화면의 연락처로 알려 주세요.</p>
        </Item>

        <Item title="자주 묻는 질문">
          <dl className="space-y-3">
            <div>
              <dt className="font-semibold">무료인가요?</dt>
              <dd className="text-slate-600 mt-0.5">네, 학습용 무료 앱입니다. 광고도 회원가입도 없어요.</dd>
            </div>
            <div>
              <dt className="font-semibold">인터넷 없이도 되나요?</dt>
              <dd className="text-slate-600 mt-0.5">전권 교재·단어장 자동 저장이 완료되면 사용할 수 있어요. 기기 음성은 일본어 오프라인 음성팩이 필요하고, 녹음 음성은 미리 저장이 끝난 파일을 재생합니다.</dd>
            </div>
            <div>
              <dt className="font-semibold">레벨은 어떻게 나뉘나요?</dt>
              <dd className="text-slate-600 mt-0.5">8권 160과를 목표로 하며, 현재는 파일럿으로 vol1 1과가 수록되어 있습니다. 정식 오픈 시 2권씩 묶어 4개 레벨로 나눌 예정입니다.</dd>
            </div>
          </dl>
        </Item>
      </section>
    </main>
  );
}
