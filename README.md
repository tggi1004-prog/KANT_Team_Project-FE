<div align="center">

<img src="public/images/logo/logo.png" alt="방한칸 로고" width="220" />

# 방한칸

**방 한 칸, 예산 안에 꽉 차게.**

내 방 치수에 맞는 가구와 생활용품을 놓아보고, 한 상자로 담는 자취 살림 쇼핑몰

[**🏠 방한칸 둘러보기**](https://kant-team-project-fe.vercel.app)

팀 **태근이와 아이들** · KANT AX3기 1차 프로젝트 · 2026.12.17 ~ 12.29

</div>

![방한칸 홈 화면](docs/images/home.webp)

## 왜 만들었나요

> 방은 한 칸이어도, 행복은 꼭 맞게 채운다.

첫 자취를 앞두면 비슷한 고민을 해요.

| 이런 고민 | 방한칸에서는 |
| --- | --- |
| "뭐부터 사야 할지 모르겠어요" | 함께 쓰기 좋은 것끼리 담은 **꿀템 패키지**를 한 번에 담아요 |
| "샀는데 크기가 안 맞아서 놓을 데가 없어요" | 사기 전에 **내 공간에 먼저 놓아봐요** |
| "하나씩 담다 보면 돈이 훌쩍 넘어요" | 담은 금액과 받을 할인을 **혜택 줄자**로 바로 확인해요 |
| "다이소, 이케아, 쿠팡을 따로 보느라 힘들어요" | 여러 판매처의 꿀템을 **한곳에서** 비교해요 |

**이런 분을 떠올리며 만들었어요**

- 첫 자취를 시작하는 대학생·사회 초년생
- 좁은 방을 정리하고 싶은 자취 2~3년 차
- 자녀의 첫 자취방 살림을 챙기는 부모님

**우리가 지키는 것**

- **놓아보고 산다**: 크기 때문에 실패하지 않게
- **한 상자로 시작한다**: 빈방 앞에서 막막하지 않게
- **예산을 지킨다**: 더 파는 것보다 고객의 예산이 먼저
- **있는 그대로 말한다**: 모르는 치수는 모른다고, 품절은 품절이라고

## 주요 기능

### 📦 수납 공간 채우기

남는 공간의 크기를 넣으면 수납함이 몇 개 들어가는지 3D로 보여 줘요. 자동으로 채우거나 직접 옮길 수 있고, 채운 만큼 바로 장바구니에 담아요.

![수납 공간에 수납함 6개를 채운 화면](docs/images/storage-planner.webp)

### 🛋 방 꾸미기

방 크기에 맞춰 가구를 평면도와 3D로 배치해요. 문·창문·통로 자리도 표시할 수 있어요.

![평면도와 3D로 가구를 배치한 화면](docs/images/room-planner.webp)

### 🎁 꿀템 패키지

추천 상자를 열어 필요 없는 건 빼고 한 번에 담아요. 내 꿀템 조합을 패키지로 만들어 링크로 공유하고 찜도 받아요.

![패키지 상세 화면](docs/images/package.webp)

### 📏 혜택 줄자와 장바구니

담은 금액만큼 줄자가 차오르고, 다음 할인까지 얼마 남았는지 알려 줘요. 달성한 혜택 중 가장 큰 하나를 받아요.

| 담은 금액 | 3만 원 이상 | 5만 원 이상 | 15만 원 이상 |
| --- | --- | --- | --- |
| 할인 | 1,000원 | 3,000원 | 20,000원 |

![장바구니와 혜택 줄자](docs/images/cart.webp)

### 🔎 꿀템 찾기

카테고리·치수·브랜드·가격으로 좁혀 보고, 상세 화면에서 크기와 재고를 확인해요.

| 꿀템 목록 | 꿀템 상세 |
| --- | --- |
| ![꿀템 목록 화면](docs/images/products.webp) | ![꿀템 상세 화면](docs/images/product-detail.webp) |

### 📱 모바일

| 홈 | 꿀템 목록 | 장바구니 |
| --- | --- | --- |
| <img src="docs/images/mobile-home.webp" alt="모바일 홈" width="240" /> | <img src="docs/images/mobile-products.webp" alt="모바일 꿀템 목록" width="240" /> | <img src="docs/images/mobile-cart.webp" alt="모바일 장바구니" width="240" /> |

### 그 밖의 기능

- **회원**: 회원가입, 로그인, 주문 내역과 취소, 찜 목록, 정보 수정, 탈퇴
- **주문**: 배송 정보 입력, 모의 결제(실제로 돈이 나가지 않아요)
- **관리자**: 매출 대시보드, 브랜드 비교, 상품 등록·수정·파일 업로드, 주문·회원 관리

> 상품 데이터에는 시연용 값이 섞여 있어요. 재고와 일부 치수·평점·리뷰 수는 실제 판매 정보와 달라요.

## 기술 스택

| 분류 | 사용 |
| --- | --- |
| 프레임워크 | Next.js 16 (App Router) · React 19 · TypeScript |
| 스타일 | Tailwind CSS 4 · shadcn/ui |
| 3D · 차트 | Three.js · Recharts |
| DB | PostgreSQL (Supabase) · `pg` (ORM 없이 SQL 직접 작성) |
| 로그인 | Supabase Auth |
| 서버 로직 | 서버 컴포넌트 + 서버 액션 |
| 배포 | Vercel (`main`에 합치면 자동 배포) |
| 협업 | GitHub · Slack · Notion · Figma |

## 실행 방법

**1. 설치**

```bash
npm install
```

**2. 환경 변수**: 프로젝트 루트에 `.env.local`을 만들어요. 값은 팀 Notion/Slack에서 받고, GitHub에는 올리지 않아요.

```
DATABASE_URL=                 # Supabase 접속 주소
DATABASE_SSL_CERT_PATH=./certs/supabase-ca.crt
SUPABASE_URL=                 # 로그인용
SUPABASE_PUBLISHABLE_KEY=     # 로그인용
```

**3. 실행**: http://localhost:3000 을 열어요.

```bash
npm run dev
```

DB를 처음 만든다면 [`db/README.md`](db/README.md)를 먼저 읽어 주세요.

**PR 올리기 전 확인**

```bash
npm run lint
npm run build
node --test tests/*.test.mjs
```

## 폴더 트리

🔒 로그인 필요 · 🛡 관리자 전용

```
.
├─ app/                          화면. 폴더 이름이 주소가 돼요
│  ├─ (users)/                   고객 화면 (괄호 폴더는 주소에 안 나와요)
│  │  ├─ page.tsx                /  홈
│  │  ├─ products/               /products  목록·필터·수납 공간 채우기
│  │  │  ├─ [id]/                /products/[id]  꿀템 상세
│  │  │  └─ storage-options/     수납 도구에 보낼 상품 데이터
│  │  ├─ room/                   /room  방 꾸미기
│  │  ├─ packages/               /packages  패키지 목록
│  │  │  ├─ _box/                패키지 화면 부품
│  │  │  ├─ new/                 패키지 만들기
│  │  │  └─ [id]/                패키지 상세 · edit/ 수정
│  │  ├─ cart/                   /cart  장바구니
│  │  ├─ checkout/               /checkout  주문서·모의 결제 🔒
│  │  ├─ orders/[id]/complete/   주문 완료 🔒
│  │  ├─ mypage/                 /mypage 🔒  orders/ · likes/ · profile/ · withdraw/
│  │  ├─ login/ · signup/        로그인 · 회원가입
│  │  └─ search/                 /search  (준비 중. 검색 결과는 /products에서 보여 줘요)
│  ├─ admin/                     /admin 🛡  대시보드
│  │  ├─ products/               상품 관리  new/ · [id]/edit/ · import/ · compare/
│  │  ├─ orders/                 주문 관리
│  │  └─ members/                회원 관리
│  ├─ api/db-check/              DB 연결 확인
│  ├─ layout.tsx · globals.css   전체 틀 · 색과 글꼴
│  └─ loading.tsx · error.tsx · not-found.tsx
├─ components/                   여러 화면이 같이 쓰는 부품
│  ├─ layout/                    헤더 · 배너 · 검색창
│  ├─ product/                   꿀템 카드 · 3D 보기
│  ├─ cart/                      장바구니 상태 · 담기 버튼
│  ├─ benefit/                   혜택 줄자
│  ├─ auth/                      로그인 메뉴 · 관리자 링크
│  ├─ admin/                     대시보드 카드 · 차트
│  └─ ui/                        shadcn/ui 부품 · common/ 방한칸 버튼·배지
├─ lib/                          SQL과 계산
│  ├─ db.ts · supabase.ts        DB 연결 · 로그인 연결
│  ├─ auth.ts · members.ts       로그인 회원 확인 · 회원 SQL
│  ├─ products.ts · orders.ts · package-queries.ts   꿀템 · 주문 · 패키지 SQL
│  ├─ benefit.ts                 혜택 할인 계산
│  ├─ packing.ts · storage-layout.ts · room.ts       수납 · 방 배치 계산
│  └─ admin/                     관리자용 SQL과 계산
├─ types/                        데이터 모양(타입)
├─ hooks/                        공통 훅
├─ db/                           schema.sql 테이블 · seed.sql 기본 데이터 · demo/ 시연 데이터
├─ tests/                        계산 로직 테스트
├─ public/                       images/ 이미지 · templates/ 상품 업로드 양식
├─ docs/images/                  README 화면 캡처
├─ fonts/ · certs/               글꼴 · DB 인증서
├─ .github/                      이슈·PR 템플릿
└─ proxy.ts                      로그인·관리자 접근 확인
```

**파일을 어디에 둘지 헷갈릴 때**

| 만들 것 | 위치 |
| --- | --- |
| 주소가 있는 화면 | `app/(users)/<주소>/page.tsx` |
| 그 화면에서만 쓰는 부품 | `app/(users)/<주소>/_components/` |
| 두 화면 이상에서 쓰는 부품 | `components/<주제>/` |
| 버튼으로 DB에 쓰기(서버 액션) | 그 화면 폴더의 `actions.ts` |
| SQL · 계산 | `lib/<주제>.ts` |
| 데이터 모양(타입) | `types/<주제>.ts` |

`page.tsx` 안에 SQL을 직접 쓰지 않아요. 테이블이 바뀌어도 `lib/`만 고치면 되게 하려는 약속이에요.

## 팀원과 담당

| 팀원 | 맡은 기능 | 설계 산출물 |
| --- | --- | --- |
| 🟨 지태근 (팀장) | 꿀템 목록·검색·메인, 공통 UI, 치수 필터, [관리자] 꿀템 관리 | 기능 명세서 |
| 🟦 이정환 | 꿀템 상세, 회원, 마이페이지, [관리자] 관리자 인증·회원 관리 | IA (정보 구조도) |
| 🟩 김도연 | 장바구니, 주문·결제, [관리자] 주문 관리 | 와이어프레임 |
| 🟥 윤수영 | 패키지 공유, [관리자] 대시보드·시각화, 브랜드 비교 | ERD / DB 설계 |

## 협업 규칙

- `main`에 직접 push하지 않고, 기능별 브랜치에서 PR을 올려요
- 브랜치 이름: `feature/<이슈번호>-<기능>`, 설정·문서는 `chore/...`, 버그는 `fix/...`
- PR은 **최소 1명** 승인 후 merge하고, 충돌은 관련 팀원이 함께 해결해요
- 여러 명이 고치는 파일(`Header.tsx`, `products/[id]/page.tsx`, `db/schema.sql`)은 Slack에 순서를 알리고 작업해요
- DB 컬럼 변경은 Slack에 공지한 뒤 윤수영 님 PR로만 해요
- **코드 작성에 AI 사용 금지** (산출물 문서 초안에는 사용 가능, 팀 검토 후 제출)
- 회의 공지는 Slack, 회의록·조사 자료는 Notion에 남겨요

## 다음 계획

- 예산을 직접 정하고, 넘으면 알려 주는 **예산 게이지**
- 첫 자취 준비생에게 써 보게 하고 의견 듣기
- 이사와 계절에 맞는 새 패키지
