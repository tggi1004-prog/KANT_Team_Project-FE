# 자취 바구니 — 자취방 꿀템 장바구니 빌더

> 팀 **태근이와 아이들** · KANT AX3기 1차 프로젝트 · 2026-12-17 ~ 12-29
> 서비스(콘텐츠)명은 12/22에 확정해요. 확정되면 이 제목을 바꿔요.

## 🏠 서비스 소개

자취를 시작하는 사람이 **3만 · 5만 · 15만 원 같은 목표 예산** 안에서 다이소·이케아의 수납·주방·조명 꿀템을 담아
자기만의 **자취 패키지**를 만드는 리빙 쇼핑몰이에요.

- **예산 게이지**: 담을 때마다 합계 ÷ 예산 막대가 차고, 넘치면 경고 색으로 바뀌어요
- **치수 필터**: 선반의 가로·깊이·높이를 넣으면 들어가는 꿀템만 보여 줘요
- **브랜드 비교**: 관리자 대시보드에서 다이소·이케아 평균 가격·평점을 비교해요
- **패키지 공유 (도전)**: 완성한 패키지를 공개하고 좋아요를 받아요

---

## 👥 팀원과 담당

| 팀원             | 맡은 기능                                                   | 설계 산출물      |
| ---------------- | ----------------------------------------------------------- | ---------------- |
| 🟨 지태근 (팀장) | 꿀템 목록·검색·메인, 공통 UI, [관리자] 꿀템 관리, 치수 필터 | 기능 명세서      |
| 🟦 이정환        | 꿀템 상세, 회원, 마이페이지, [관리자] 관리자 인증·회원 관리 | IA (정보 구조도) |
| 🟩 김도연        | 장바구니, 주문·결제, [관리자] 주문 관리, 예산 게이지        | 와이어프레임     |
| 🟥 윤수영        | [관리자] 대시보드·시각화, 브랜드 비교, 패키지 공유          | ERD / DB 설계    |

## 🛠 기술 스택

| 분류       | 사용                                                         |
| ---------- | ------------------------------------------------------------ |
| 프레임워크 | Next.js 16 (App Router) · React 19 · TypeScript              |
| 스타일     | Tailwind CSS 4                                               |
| DB         | PostgreSQL (Supabase) · postgres.js (ORM 없이 SQL 직접 작성) |
| 서버 로직  | 서버 컴포넌트 + 서버 액션 (별도 백엔드 API 없음)             |
| 배포       | Vercel (GitHub `main`에 push하면 자동 배포)                  |
| 협업       | GitHub (Issue · PR · Projects) · Slack · Notion · Figma      |

## ▶️ 실행 방법

```bash
npm install
npm run dev
```

http://localhost:3000 을 열어요. DB를 쓰려면 프로젝트 루트에 `.env.local`을 만들고 Supabase 접속 문자열을 넣어요.

```
DATABASE_URL=postgres://...   # 값은 팀 Notion/Slack에서 받기. GitHub에는 절대 올리지 않아요
```

---

## 📁 폴더 트리

**지금 저장소**

```
.
├─ app/
│  ├─ layout.tsx
│  ├─ page.tsx
│  ├─ globals.css
│  └─ favicon.ico
├─ public/
├─ .github/                  이슈·PR 템플릿
├─ next.config.ts · tsconfig.json · eslint.config.mjs · package.json
└─ README.md
```

**목표 구조** (🟨 지태근 · 🟦 이정환 · 🟩 김도연 · 🟥 윤수영 · ⬜ 공통 / 🔒 로그인 필요 · 🛡 관리자 전용)

```
.
├─ app/                                  ← 화면(URL)만. 폴더 이름 = 주소
│  ├─ layout.tsx · page.tsx        🟨  전체 틀, 홈 /
│  ├─ loading.tsx · error.tsx · not-found.tsx   🟨  공통 로딩·에러·404
│  ├─ products/
│  │  ├─ page.tsx + _components/   🟨  /products  목록·필터·정렬·치수 필터
│  │  └─ [id]/page.tsx             🟦  /products/[id]  꿀템 상세
│  ├─ search/page.tsx              🟨  /search?q=
│  ├─ signup/ · login/             🟦  회원가입 · 로그인
│  ├─ mypage/                      🟦  🔒 회원정보 · orders/ 주문 내역
│  ├─ cart/                        🟩  🔒 장바구니 + 예산 게이지
│  ├─ checkout/                    🟩  🔒 주문서 · 모의 결제
│  ├─ orders/[id]/complete/        🟩  🔒 주문 완료
│  ├─ packages/                    🟥  [도전] 공유 갤러리 · [id] 공유 패키지
│  └─ admin/                            🛡 관리자
│     ├─ layout.tsx · login/       🟦  관리자 확인 · 관리자 로그인
│     ├─ page.tsx + _components/   🟥  대시보드 홈 · 차트 · 브랜드 비교
│     ├─ products/                 🟨  꿀템 관리 (등록 new/ · 수정 [id]/edit/)
│     ├─ orders/                   🟩  주문 관리
│     └─ members/                  🟦  회원 관리
├─ components/                           ← 여러 화면이 같이 쓰는 부품
│  ├─ layout/Header.tsx            🟨  헤더 틀
│  ├─ auth/UserMenu.tsx            🟦  로그인 ↔ 내 정보·로그아웃
│  ├─ cart/AddToCartButton.tsx · CartBadge.tsx   🟩
│  ├─ product/ProductCard.tsx      🟨  꿀템 카드 (홈·목록·검색·패키지 재사용)
│  └─ ui/common/Bhbadge.tsx · BhButton.tsx  🟨  토스트·버튼 등
├─ lib/                                  ← SQL과 계산은 여기에만
│  ├─ db.ts                        🟨  postgres.js 연결
│  ├─ auth.ts · members.ts         🟦  로그인 회원 확인 · 회원 SQL
│  ├─ products.ts                  🟨  꿀템 SQL
│  ├─ cart.ts · orders.ts · budget.ts   🟩  장바구니 · 주문 SQL · 예산 계산
│  ├─ dashboard.ts · packages.ts   🟥  집계 SQL · 공유 SQL
│  └─ format.ts                    ⬜  원 단위·날짜 표시
├─ types/                          각자   product · member · order · dashboard
├─ db/schema.sql · seed.sql        🟥  테이블 생성 · 꿀템 데이터
├─ proxy.ts                        🟦  🔒 비로그인 차단 (Next.js 16에서 middleware → proxy로 이름 변경)
└─ .env.local                      ⬜  DATABASE_URL (커밋 금지)
```

### 헷갈릴 때 파일 자리 찾기

```
주소가 있는 화면              → app/<주소>/page.tsx
그 화면에서만 쓰는 부품        → app/<주소>/_components/
두 화면 이상에서 쓰는 부품     → components/<주제>/
버튼으로 DB에 쓰기(서버 액션)  → app/<주소>/actions.ts  (안에서 lib/ 함수를 부름)
SQL · 계산                    → lib/<주제>.ts
데이터 모양(타입)             → types/<주제>.ts
```

`page.tsx` 안에 SQL을 직접 쓰지 않아요. 테이블이 바뀌어도 `lib/`만 고치면 되게 하려는 약속이에요.

---

## 🤝 협업 규칙

- `main`에 직접 push 금지 → 기능별 브랜치 + PR
- 브랜치 이름: `feature/<이슈번호>-<기능>` (예: `feature/2-product`), 설정·문서는 `chore/...`, 버그는 `fix/...`
- PR 리뷰는 **최소 1명** 승인 후 merge. 충돌은 관련 팀원이 함께 해결
- 여러 명이 같이 고치는 파일(`Header.tsx`, `app/products/[id]/page.tsx`, `db/schema.sql`)은 Slack에 순서를 알리고 작업
- DB 컬럼 변경은 Slack 공지 → 윤수영 님 PR로만
- **코드 작성에 AI 사용 금지** (산출물 문서 초안에는 사용 가능, 팀 검토 후 제출)
- 회의 공지는 Slack, 회의록·조사 자료는 Notion

## 📅 일정

기획·설계는 12/18(금)까지 끝내고, **모든 제작은 12/21(월)부터 시작해요.**

| 단계     | 날짜      | 할 일                                                                                             |
| -------- | --------- | ------------------------------------------------------------------------------------------------- |
| 기획     | 12/17(목) | 도메인 선택 · 역할 분담 · 기능 명세                                                               |
| 설계     | 12/18(금) | 기능 명세서 · IA · ERD · 와이어프레임 확정 (제작 없음)                                            |
| 제작 1일 | 12/21(월) | **오전** 프로젝트 세팅 · Supabase 연결 · 테이블 생성 · Vercel 첫 배포 → **오후** 회원 · 꿀템 조회 |
| 제작 2일 | 12/22(화) | 꿀템 상세 · 장바구니 · 주문 → 가입 → 담기 → 주문 흐름 연결                                        |
| 제작 3일 | 12/23(수) | **오전** 시연 리허설 · 버그 수정 → **오후** 중간 발표 (시연: 가입 → 담기 → 주문)                  |
| 제작 4일 | 12/24(목) | 마이페이지 · 관리자 · 차별화 기능 (예산 게이지 · 치수 필터 · 브랜드 비교)                         |
| -        | 12/25(금) | 휴일                                                                                              |
| 제작 5일 | 12/28(월) | 시각화 · 통합 QA · 발표 준비                                                                      |
| 발표     | 12/29(화) | 최종 발표                                                                                         |
