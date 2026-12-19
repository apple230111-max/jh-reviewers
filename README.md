# 제이에이치 리뷰어스 (앱)

블로그·인스타그램 체험단과 블로그 기자단을 모집하는 모바일 앱입니다.
안드로이드(구글 플레이)와 아이폰(앱스토어)에 같은 코드로 출시합니다.

- 앱: Expo (React Native), 화면은 `src/app/`
- 서버: Supabase (회원, 공고, 신청, 찜, 공지, 입점 문의, 사진)
- 로그인: 카카오(Supabase 기본 지원), 네이버(`supabase/functions/naver-auth`), 애플(아이폰)

## 화면

| 탭 | 내용 |
|---|---|
| 홈 | 검색, 방문형·배송형·기자단, 지역·채널·정렬, 13개 분야, 마감 임박, 배너 |
| 찜 | 하트로 모은 공고 |
| 내 활동 | 리뷰어 등급, 신청·선정·리뷰 대기 요약, 리뷰 주소 등록, 내 정보, 로그아웃, 회원 탈퇴 |
| 더보기 | 공지사항, 자주 묻는 질문, 리뷰 가이드, 등급 안내, 광고주 입점 문의, 약관, 개인정보처리방침 |
| 관리자 | (관리자만) 공고 올리기(사진 포함), 신청자 선정, 공지·배너, 입점 문의 확인 |

## 처음 설정 순서

1. ~~Supabase 프로젝트 만들기~~ 완료: `jh-reviewers` (서울, ref `xbzrpbocodfqnxoliozb`), `supabase/schema.sql` 적용됨
2. ~~앱 설정값~~ Supabase URL·anon 키는 `eas.json` 의 `build.base.env` 에 들어 있음 (공개용 키). 네이버 Client ID 는 받으면 같은 곳에 입력. 로컬 개발은 `.env.example` 을 `.env` 로 복사
3. **카카오**: developers.kakao.com 에서 앱 등록 → 카카오 로그인 켜기 → Redirect URI 에
   `https://<프로젝트>.supabase.co/auth/v1/callback` 등록 → REST API 키와 Client Secret 을
   Supabase > Authentication > Providers > Kakao 에 입력.
   Supabase > Authentication > URL Configuration > Redirect URLs 에 `jhreviewers://auth` 추가
4. **네이버**: developers.naver.com 에서 애플리케이션 등록(네이버 로그인) →
   Callback URL 에 `https://<프로젝트>.supabase.co/functions/v1/naver-auth/callback` →
   Supabase Edge Function Secrets 에 `NAVER_CLIENT_ID`, `NAVER_CLIENT_SECRET` 입력 →
   `supabase functions deploy naver-auth --no-verify-jwt`
5. **애플**: Apple Developer 에서 App ID `kr.co.jhgroup.reviewers` 에 Sign in with Apple 켜기 →
   Supabase > Providers > Apple 에 Client ID 로 `kr.co.jhgroup.reviewers` 입력
6. **관리자 지정**: 앱에 한 번 로그인한 뒤 `schema.sql` 맨 아래 안내대로 본인 계정을 관리자로 지정
7. **회사 정보 채우기**: `src/lib/legal.ts` 의 "(입력 필요)" 항목

## 실행과 빌드

```bash
npm install
npx expo start              # 개발용 실행 (휴대폰의 Expo Go 또는 개발 빌드)
npx tsc --noEmit            # 타입 검사
npx eas-cli build -p android --profile preview      # 시험용 APK
npx eas-cli build -p all --profile production       # 스토어 제출용
npx eas-cli submit -p android / -p ios              # 스토어 제출
```

빌드는 Expo 클라우드에서 하므로 맥 컴퓨터가 없어도 아이폰용 파일을 만들 수 있습니다.

## 스토어 심사 체크리스트

- [ ] 개인정보처리방침을 인터넷 주소로도 공개 (스토어 등록 시 URL 필요)
- [ ] 앱 안에서 회원 탈퇴 가능 (내 활동 탭 맨 아래) — 애플 5.1.1(v)
- [ ] 아이폰에 애플 로그인 제공 — 애플 4.8
- [ ] 로그인하지 않아도 공고를 둘러볼 수 있음 — 애플 5.1.1
- [ ] 심사용 테스트 계정 정보 제출
- [ ] 스크린샷(6.9인치 아이폰, 안드로이드 휴대폰), 앱 설명, 카테고리(라이프스타일)
