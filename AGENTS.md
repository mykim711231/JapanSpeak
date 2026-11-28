# JapanSpeak 작업 규칙

## 시리즈 공통

- 상위 [Speak 시리즈 설계와 구현 방식](../SPEAK_SERIES.md)을 먼저 읽는다.
- 상위 [AGENTS.md](../AGENTS.md)의 GitHub 계정 규칙을 따른다. 이 프로젝트의 GitHub 작업은 **mykim711231** 계정만 사용한다.
- 새 기능·콘텐츠·검증 기준은 이 프로젝트의 [설계서](Doc/_design.md), [편성표](Doc/curriculum.md), [문법 목차](Doc/Grammar/README.md), [과 템플릿](Doc/Markdown/_template.md)을 기준으로 한다.

## 일본어 콘텐츠

- 표준 일본어를 기준으로 하고, 기본 표기는 **가나·한자 + 후리가나**로 한다.
- 기본 말투는 `です・ます`다. 반말·정중어·경어는 관계와 채널을 명시해 구분한다.
- 원고는 `Doc/Markdown/volN/volN_NN_topic.md`에 두고, 과 ID `volN-NN`은 발행 후 바꾸지 않는다.
- 새 과를 쓰기 전에 [과 템플릿](Doc/Markdown/_template.md)의 필수 항목을 확인한다.

## 구현과 검증

- 앱은 React·TypeScript·Vite·Zustand 기반 PWA로 만들고, 배포 경로와 저장 키는 `JapanSpeak` 식별자를 사용한다.
- 일본어 문장은 빌드 시 형태소 분석·후리가나 데이터를 생성하고, 원고와 생성 데이터의 일치를 검사한다.
- 음성·오프라인·진도·복습은 실제 브라우저에서 확인한다.
- 생성물은 원본을 고친 뒤 다시 생성한다. 생성 데이터를 직접 고치지 않는다.
