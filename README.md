# 우리 아기 기록 (MomLog)

엄마와 아빠가 같은 기록을 보며, 수유·소변·대변·수면·체온·메모·체중을 남기는 웹사이트입니다.

화면은 Vue로 만들고, 기록은 Supabase에 저장합니다. GitHub에는 코드만 두고, 두 사람의 휴대폰이 같은 Supabase 프로젝트를 봅니다.

```text
Vue 화면
  ↓  @supabase/supabase-js
Supabase Postgres + Storage
```

기록 날짜는 대한민국 시간(Asia/Seoul) 기준입니다. 로그인 화면은 없고, 사이트 주소를 아는 사람은 기록을 볼 수 있습니다.

## 설치

Node.js 20 이상이 필요합니다.

```bash
npm run install:all
```

## Supabase 연결

대시보드의 초록색 **Connect**는 누르지 않아도 됩니다. 그 버튼은 Supabase가 깃허브 저장소의 SQL을 감시하게 만드는 기능입니다. 이 웹사이트는 코드만 깃허브에 두고, 기록은 Supabase 주소와 anon 키로 연결합니다.

1. Supabase SQL Editor에서 `supabase/schema.sql` 전체를 실행합니다.
2. Project Settings → API Keys에서 `anon` `public` 키를 복사합니다. `service_role` 키는 넣지 않습니다.
3. 프로젝트 루트 `.env`의 `VITE_SUPABASE_ANON_KEY`에 그 키를 붙여 넣습니다. 프로젝트 주소는 이미 들어가 있습니다.
4. 개발 서버를 다시 실행합니다.

```bash
npm run dev
```

화면은 http://localhost:5173 입니다. 키가 없으면 홈 대신 설정 안내가 표시됩니다.

깃허브에 코드를 올려도 `.env`는 올라가지 않습니다. GitHub Pages로 사이트를 열 때는 저장소 Settings → Secrets에 같은 `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`를 넣고, 빌드할 때 그 값을 넣어야 휴대폰에서도 같은 Supabase를 봅니다.

## 화면

하단 메뉴는 홈, 기록하기, 달력, 통계입니다.

- 홈: 오늘 수유량, 배변, 수면, 최근 체중, 빠른 기록, 최근 기록
- 기록하기: 수유, 소변, 대변, 수면, 체온, 메모. 메모에서 목욕·투약·예방접종·병원·건강을 남깁니다.
- 달력: 기록이 있는 날만 색 점이 표시됩니다.
- 통계: 최근 7일, 30일, 3개월 또는 직접 고른 기간. 기록이 없는 날은 0으로 채우지 않습니다.
- 성장: 홈의 체중 카드에서 열리며, 체중을 추가합니다.
- 설정: 아기 이름, 출생일, 출생 시간, 출생 체중, 프로필 사진

수면은 시작과 종료를 따로 남깁니다. 진행 중인 수면이 있으면 새로 시작하지 못합니다. 자정을 넘긴 수면은 잠든 날짜에 두고, 각 날짜 통계에는 그 날에 겹친 시간만 더합니다. 모유는 수유 시간으로만 기록하고 섭취량을 추정하지 않습니다.

한쪽이 기록을 저장하면 Supabase Realtime으로 다른 쪽 열린 화면도 다시 불러옵니다. 앱을 다시 열 때도 최신 기록을 가져옵니다.

## 배포

```bash
npm run build
```

`frontend/dist`를 정적 호스팅에 올리면 됩니다. 호스팅 쪽에 같은 `VITE_` 환경변수를 빌드 시점에 넣어야 합니다. 기록은 그 호스팅 서버 디스크가 아니라 Supabase에 남습니다.
