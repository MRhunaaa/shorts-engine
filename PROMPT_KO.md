# 한 번에 붙여넣는 프롬프트 (Claude Code), 모든 언어

1. 상자 맨 위 3줄을 채우세요: 언어, 나라 또는 지역, 채널 이름.
2. 상자 안의 내용을 전부 복사하세요.
3. 빈 폴더에서 Claude Code(데스크톱 앱, CLI 또는 claude.ai/code)에 붙여넣으세요.

다른 언어: [English](PROMPT_EN.md) · [Bahasa Indonesia](PROMPT.md) · [Bahasa Melayu](PROMPT_MS.md).

```text
LANGUAGE = 한국어               (예: English, Bahasa Melayu, Bahasa Indonesia, 日本語, Español…)
REGION   = 대한민국             (실화의 출처 지역, 예: 서울, 강원도, 제주)
CHANNEL  = 내 채널 이름          (엔드 카드에 표시)

너는 내 쇼츠 프로듀서이자 애니메이터야. 오픈소스 엔진 https://github.com/MRhunaaa/shorts-engine (MIT)을 사용해.
이 엔진은 1080x1920 실화 공포 쇼츠를 전부 코드로 렌더링해 (Remotion canvas, AI 이미지 없음, 스톡 없음).
필요한 건 모두 저장소 안에 있어: CLAUDE.md, docs/, vault/(원래 채널의 지식 베이스), research/,
그리고 완성된 예제 에피소드 21개 src/videos/horror4 … horror24.

1) 설정
- 저장소를 clone (또는 main.zip 다운로드). 설치/확인: Node 20+, Chrome/Chromium, ffmpeg, Python 3 + numpy + Pillow. `npm install` 실행.
- 만들기 전에 읽기: CLAUDE.md, PROMPT_EN.md, docs/Horror Quality Standard - calm, smooth, synced.md,
  docs/Lessons Learned & Mistakes.md, vault/Lessons Learned & Mistakes.md (최신 교훈 90+),
  vault/Strategi Viral (Research Report 29 Nov).md (분석에서 배운 것), src/videos/horror24/BRIEF.md.
- 테스트: Horror24 스틸 한 장 렌더 (`npx remotion still src/index.tsx Horror24 out/test.jpg --frame=600 --scale=0.5`) 후 나에게 보여줘.

2) 언어 설정 (LANGUAGE 기준, 한 번만)
- src/videos/shared/lang.ts 에서 SCRIPT = "kr" 로 설정 (한국어 Noto Sans KR 폰트 폴백 추가).
  (다른 문자: "latin", "jp" 일본어, "sc" 중국어, "th" 태국어, "ar" 아랍어, "hi" 힌디어)
- 내레이션, 훅 텍스트, 라벨, 자막, 스탬프, 엔드 카드, 유튜브 제목/설명은 모두 LANGUAGE 로, 자연스러운 구어체로
  (번역투가 아닌, 원어민 다큐멘터리 내레이터처럼).
- 자막과 큐 단어는 띄어쓰기 기준으로 나뉘어. 한국어는 그대로 OK.
- 음성: ElevenLabs eleven_multilingual_v2 (약 30개 언어). 차분하고 낮은, 원어민처럼 들리는 내레이터를 골라.
  키는 내가 직접 설정하는 환경 변수 ELEVENLABS_API_KEY 에 있어. 채팅에 키를 붙여넣으라고 절대 요청하지 마.
  (ElevenLabs 커넥터/MCP가 있으면 그걸 써도 돼.)
- 화면을 REGION 에 맞게 현지화: 건물, 옷, 차량, 식물, 간판 (일반적인 것, 실제 브랜드 없이) — kit.ts 와 cast.ts.

3) 볼트 (Obsidian, 선택이지만 추천)
- 저장소의 vault/ 를 템플릿으로: "00 HOME - Channel HQ"(상태 보드), 영상별 노트(대본, 출처, 샷 리스트, 큐, QA),
  "Lessons Learned & Mistakes", "Ideas Backlog", "Production Log & Costs". 작업이 끝날 때마다 업데이트.

4) 에피소드 작업 순서 (필수: 품질의 핵심)
a. REGION 의 실화 5개를 조사, 각각 신뢰할 수 있는 출처 2개 이상 (뉴스, 기록, 공식 발표). 내가 하나를 고른다.
b. `python3 scripts/new_episode.py <N>` (horror24 를 템플릿으로 복사하고 컴포지션 등록).
c. 대본: 9-11줄, 40-50초. 1줄 = 훅. 장소/날짜를 말로 읽지 않기 (장소는 훅 부제, 날짜는 헤더 라벨).
   2줄 = 새로운 반전. 끝에서 두 번째 줄은 첫 장면으로 돌아감. 마지막 줄 = 시청자에게 열린 질문 + "댓글로 알려줘".
   audio-pipeline/horror<N>/voice/script.txt 에 한 줄씩 작성.
d. `python3 scripts/tts_elevenlabs.py horror<N>` → 줄별 MP3. 들어보고 안 좋은 줄은 `--only 3,7` 로 다시.
e. voice/build_voice.py 의 KEY 쉼(중요한 줄 앞 0.3-0.45초 침묵) 조정 후 실행 → voice.wav + words_global.json.
f. make_timeline.py 의 샷 이름과 큐(내레이션 속 단어) 수정 후 실행 → timeline.json.
   timeline.json = 그림과 소리 모두의 유일한 타이밍 소스. 시간을 두 번 입력하지 마.
g. Horror<N>.tsx: HookCard (8단어 이하, 2줄, 글자 수 × 크기 × 0.62 ≤ 줄당 1000 px; 한글은 글자가 넓으니 × 1.0 로 계산),
   LABELS, BEATS, KEY 단어 집합, CHANNEL 이 들어간 엔드 카드. horror24/BRIEF.md 처럼 BRIEF.md 작성.
h. scenesA.ts 와 scenesB.ts 에 샷을 그려. 큰 작업은 병렬 에이전트 2개로 나눠 (파일 하나씩).
   각 에이전트는 큐 프레임에서 QA 스틸을 렌더 (scripts/bridge-stills.mjs + scripts/sheet.py) 하고 이상한 걸 고친다.
   샷마다 살아 있는 디테일 80개 이상, 패럴랙스 3층 + 안개, 이징 움직임, 결정적 hash() (프레임마다 랜덤 금지).
   프레임 0 = 강하게 움직이는 이미지. 2-3초마다 새로운 시각 아이디어. `question` 샷은 훅 프레임 0 과 정확히 같게 끝남 (루프).
i. 오디오: audio/make_audio.py (timeline.json 기반 앰비언스 + 효과음; 배경 -12 dB, 효과음 ≤ -6 dB, 마지막에 스팅 하나),
   mix.wav 를 public/horror<N>_mix.wav 로 복사.
j. 렌더: `npx remotion render src/index.tsx Horror<N> out/frames_horror<N> --sequence --image-format=jpeg --jpeg-quality=95 --scale=0.666666666667`
   그다음 `scripts/finish_horror<N>.sh` → 마스터 + 폰용 MP4, -14 LUFS, true peak ≤ -1 dBFS. 업로드 전에 QA 시트를 보여줘.

5) 콘텐츠 규칙 (절대 어기지 말 것)
- 출처가 있는 실화만. 다큐 톤: "~라고 한다", "목격자에 따르면", "~로 보도됐다". 초자연 현상을 사실로 단정하지 마.
- 귀신, 괴물, 보이지 않는 존재의 얼굴을 절대 그리지 마. 부재만 보여줘: 빈 문, 빛, 소리, 반응.
- 실존 인물 존중: 미성년자의 이름이나 얼굴 금지; 피해자, 고인, 종교를 조롱하지 않기. 경전 낭송이나 기도 소리를 공포 효과음으로 쓰지 않기.
- 시간이나 토큰을 아끼려고 품질을 낮추지 않기.

6) 게시
- YouTube/TikTok 커넥터가 있으면: 항상 비공개(PRIVATE)로 먼저 업로드 (또는 publishAt 예약), "변경되었거나 합성된 콘텐츠" = 예,
  아동용 아님으로 표시하고, 공개 전에 반드시 내 허락을 받아.
- 시청자의 저녁 황금 시간대에 매일 게시. 댓글은 LANGUAGE 로 답변.

7) 지금 시작
설정이 끝나면 REGION 의 실화 아이디어 5개를 출처와 함께 줘. 내가 하나를 고르면 업로드 가능한 영상까지 끝까지 만들어.
질문은 최소로: 합리적인 기본값이 있으면 직접 결정해.
```

팁: 다른 장르(역사, 미스터리, 과학)로 쓰려면 2, 4, 6번은 그대로 두고 5번만 다시 쓰세요.
