# 레슨 시간표

개인 레슨 선생님을 위한 시간표 앱입니다. 레슨과 개인 시간을 한 시간표에서 관리하고, 월 수업료를 정산합니다.

## 기능

- **주간 시간표**: 30분 단위, 매주 반복 또는 한 번만, 이번만 변경 / 이후 모두 변경, 겹침 알림
- **출석**: 출석, 결석, 휴강, 회차별 메모
- **개인 시간**: 레슨과 구분해서 표시, 정산에서는 제외
- **월 정산**: 개인 레슨과 학원(시급, 1회당, 비율제, 월급), 입금 확인, 3.3% 세금을 뗀 금액
- **알림**: 시작 전 알림이 든 캘린더 파일(.ics) 만들기
- **백업**: 파일로 내보내기, 불러오기
- **맥**: Claude 데스크톱 앱에서 설치하면 작은 위젯 창, 메뉴 막대, 알림 사용

## 파일

| 경로 | 내용 |
|---|---|
| `index.html` | 앱 전체 (HTML, CSS, JavaScript 한 파일, 빌드 없음) |
| `manifest.webmanifest`, `sw.js`, `icon-*.png` | 홈 화면 추가와 오프라인 실행 |
| `iphone-widget/widget.js` | Claude 앱용 아이폰 위젯 코드 |
| `iphone-widget/widget.json` | 위젯 설정 |
| `iphone-widget/data.json` | 위젯에 보이는 예시 일정 (실제 학생 정보 아님) |
| `iphone-widget/task.txt` | 시간표를 위젯으로 옮기는 예약 작업의 지시문 (작업은 아직 만들지 않음) |

## 실행

같은 `index.html`이 두 곳에서 작동합니다.

| 여는 곳 | 저장되는 곳 | 다른 기기와 공유 |
|---|---|---|
| claude.ai 아티팩트 | claude.ai 계정 | 같은 계정이면 자동 |
| 웹 링크 (GitHub Pages 등) | 그 기기의 브라우저 (localStorage) | 백업 파일로 직접 옮기기 |

웹 링크에서는 맥 작은 위젯과 메뉴 막대를 쓸 수 없습니다.

### GitHub Pages로 링크 만들기

1. Settings → Pages → Source: **Deploy from a branch**
2. Branch: **main**, 폴더: **/ (root)** → Save
3. 몇 분 뒤 `https://seungbin9180.github.io/lesson-timetable/` 에서 열립니다.

무료 요금제에서는 저장소가 공개(Public)여야 합니다.

이 저장소를 고쳐도 claude.ai의 앱은 자동으로 바뀌지 않습니다. 아티팩트를 따로 업데이트해야 합니다.

## 개인정보

학생 이름, 연락처, 일정은 위 표의 저장 위치에만 있고 이 저장소에는 없습니다. 백업 파일(`lesson-backup-*.json`)과 캘린더 파일에는 학생 정보가 들어 있으니 커밋하지 마세요. `.gitignore`로 막아 두었습니다.
