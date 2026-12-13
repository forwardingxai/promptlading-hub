# 09_hub-site · promptlading.com 허브 사이트

작성일: 2026-12-13 · 본부 관리 (이 폴더는 본부 채팅만 수정)

## 역할
- promptlading.com 첫 화면 = 오픈 예고 페이지(index.html)
- 하위 서비스는 각자 Vercel 프로젝트로 배포하고, 허브가 주소만 연결
  - /briefing/* → fw-ai-briefing 프로젝트 (vercel.json의 rewrites)
  - 마이포워더 도구 → 다음 단계에서 tools.promptlading.com으로 연결 예정

## 파일
| 파일 | 내용 |
|---|---|
| index.html | 오픈 예고 페이지 (라이트 기본, 다크 전환, 슬로건 타이핑) |
| vercel.json | /briefing 경로를 브리핑 프로젝트로 연결 |
| favicon*, og-1200x630.png | 공용 아이콘·링크 미리보기 이미지 (브리핑 페이지도 이 파일을 씀) |

## 정류장 상태 바꾸는 법
index.html 아래쪽 `STATIONS` 목록에서 `url`을 넣으면 '열림' 버튼이 생기고, 비우면 `status` 문구가 보입니다.

## 주의
- vercel.json의 `fw-ai-briefing.vercel.app`은 브리핑 Vercel 프로젝트 이름과 같아야 합니다. 이름이 다르면 이 주소를 고칩니다.
