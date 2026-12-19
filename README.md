# project 1 — iPad Study Studio

GoodNotes 스타일의 벡터 기반 아이패드 공부 노트 앱입니다.
**GitHub Pages 오프라인 PWA**와 **맥(Mac) Xcode 네이티브 iPadOS 앱(Capacitor)** 두 가지 방식을 모두 지원합니다.

---

## 1. GitHub Pages 오프라인 PWA 배포 (7일 만료 없음 · 무료)
1. 이 폴더를 GitHub 리포지토리(`main` 브랜치)에 푸시합니다.
2. GitHub 리포지토리 **Settings → Pages → Source**를 **GitHub Actions**로 선택합니다.
3. 푸시 후 1분 내에 `https://<내-GitHub-ID>.github.io/<리포지토리명>/` 주소로 자동 배포됩니다.
4. 아이패드 Safari에서 위 주소로 접속 → **공유 버튼 → 홈 화면에 추가**를 누르면 PC가 꺼져 있어도 오프라인(IndexedDB + Service Worker)으로 필기·저장이 작동합니다.

---

## 2. 맥(Mac) Xcode로 아이패드 네이티브 앱 설치 (Capacitor)
맥 터미널에서 아래 3줄만 실행하면 Xcode 프로젝트가 자동으로 열립니다:

```bash
git clone <이-리포지토리-URL>
cd project-1
npm install && npm run ios:init
```

1. Xcode가 열리면 좌측 **App** → **Signing & Capabilities**에서 본인 Apple ID(Personal Team) 선택
2. 아이패드를 USB 케이블로 연결 후 상단 실행 버튼(`▶`) 클릭 → 아이패드에 네이티브 앱으로 설치 완료!
3. 이후 코드가 업데이트되면 `git pull && npm run ios:sync` 실행 후 `▶` 버튼만 누르면 됩니다.

---

## 3. Windows PC 로컬 서버 (로컬 Qwen AI + 옵시디언 + 구글 드라이브 연동)
```powershell
npm install
npm run build
npm start
```
- PC 접속: `http://localhost:3001`
