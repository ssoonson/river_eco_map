# 우리 동네 물길 탐험을 GitHub에 올리기

현재 프로젝트는 [ssoonson/river_eco_map](https://github.com/ssoonson/river_eco_map)에 있습니다. 기존 저장소를 수정할 때는 GitHub Desktop에서 이 저장소를 복제하고 아래 ‘다음 수정과 문제 해결’을 참고하세요. 처음 별도 저장소를 만들 때만 다음 등록 절차가 필요합니다.

## 준비

`river-eco-map-github.zip`을 풀고 `index.html`, `js`, `css`, `images`가 함께 있는 폴더를 엽니다. Windows에서 확장자가 숨겨져 있으면 index가 브라우저 아이콘으로 보입니다. 압축한 채로 업로드하면 앱이 열리지 않습니다.

웹 앱에는 따로 설치하거나 빌드하는 단계가 없습니다. Blender 원본과 제작 코드도 포함되어 있습니다. 별도로 받은 `river-model-library.zip`은 다른 프로젝트에서 모델을 쓸 때만 필요합니다.

## 방법 1 · GitHub Desktop으로 한꺼번에 올리기

1. [새 저장소 만들기](https://github.com/new)에서 이름을 `river_eco_map`으로 입력합니다. GitHub Free에서 Pages로 공개할 때는 **Public**을 고릅니다. **Add README**를 켜고 **Create repository**를 누릅니다. 공개 저장소는 모델 원본과 코드도 누구나 볼 수 있습니다.
2. [GitHub Desktop](https://desktop.github.com/)을 설치하고 같은 계정으로 로그인합니다. **File → Clone repository**에서 방금 만든 저장소를 고릅니다. 기존 작업 폴더와 다른 위치를 지정해 **Clone**을 누릅니다.
3. **Repository → Show in Explorer**로 새 저장소 폴더를 엽니다. 압축을 푼 폴더 **안의 파일과 하위 폴더 전체**를 여기로 복사합니다. 처음 만든 빈 안내문 `README.md`만 교체합니다. 기존 프로젝트를 업데이트한다면 덮어쓰기 전에 기존 변경 사항을 따로 보관하세요.
4. GitHub Desktop의 **Changes**에서 목록을 확인합니다. 맨 위에 `index.html`이 있어야 합니다. 사진 후보, 학생 자료, 이전 ZIP과 개인 설정 파일은 올리지 않습니다.
5. **Summary**에 ‘물길 탐험 첫 공개’를 입력하고 **Commit to main → Push origin**을 누릅니다. 저장소 웹 화면에서 파일을 확인합니다.

[복제 안내](https://docs.github.com/en/desktop/adding-and-cloning-repositories/cloning-and-forking-repositories-from-github-desktop) · [커밋과 전송 안내](https://docs.github.com/en/desktop/making-changes-in-a-branch/committing-and-reviewing-changes-to-your-project-in-github-desktop)

## 방법 2 · 프로그램 설치 없이 웹에서 올리기

위 1단계로 저장소를 만든 다음 **Add file → Upload files**를 사용합니다. [브라우저는 한 번에 100개까지 업로드할 수 있습니다](https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository). 다음 순서로 세 번 나누고 매번 **Commit changes**를 누르세요.

1. 저장소 첫 화면에 `images` 폴더를 제외한 파일과 폴더를 끌어 놓습니다. 점으로 시작하는 숨김 파일은 이 방법에서 생략해도 됩니다.
2. 컴퓨터의 빈 임시 폴더에 `images`를 새로 만듭니다. 원본 `images` 바로 아래의 파일과 `field` 폴더를 복사한 다음 임시 `images` 폴더를 저장소 첫 화면에 끌어 놓습니다.
3. GitHub에서 `images` 폴더를 열고 원본의 `photos` 폴더를 끌어 놓습니다. 마지막으로 `images/photos/huinbyam.jpg`와 `images/field/huinbyam.webp`가 있는지 확인합니다.

## GitHub Pages로 학생에게 공유하기

1. 저장소의 **Settings → Pages**를 엽니다. **Build and deployment**에서 **Source → Deploy from a branch**를 선택합니다.
2. **Branch**에서 `main`과 `/ (root)`를 고르고 **Save**를 누릅니다. 기본 브랜치의 이름이 다르면 실제 파일이 올라간 브랜치를 고릅니다.
3. **Actions**에서 Pages 배포가 성공하면 **Settings → Pages → Visit site**로 엽니다. 기본 설정으로 배포할 때 이 프로젝트의 예상 주소는 `https://ssoonson.github.io/river_eco_map/`입니다. 별도 계정에서는 아이디와 저장소 이름을 바꾸세요. 이 주소를 학급 게시판에 올리거나 QR 코드로 만드세요.
4. 학생 기기에서 도감 사진 한 장과 물길 전체 탐험을 시험합니다. 처음 열 때 네트워크 상태에 따라 3D 자료가 늦게 나타날 수 있습니다.

[GitHub Pages 배포 설정 공식 안내](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 수업에서 활용하기

- **탐험**에서 그림 산책이나 장소별 3D 산책길을 고릅니다. **물길 전체 탐험**에서 목적지를 선택하면 학생이 바로 걸어가고 해당 산책길이 열립니다. 멈추기, 방향키, 조이스틱으로 자동 이동을 중단할 수 있습니다.
- **살펴보기**에서 그림과 실제 사진을 번갈아 확대합니다. 흰뺨검둥오리의 부리 끝 색처럼 두 자료에서 공통으로 보이는 특징을 한 가지 찾게 해 보세요. 좁은 화면에서는 위아래로 보입니다.
- **퀴즈 → 실제 사진 퀴즈**로 10문제를 풉니다. **관찰일기**에는 밖에서 직접 본 생물만 기록하도록 안내합니다. 도감 사진은 해당 장소에서 직접 촬영했다는 뜻이 아닙니다.
- 실제 지도와 두 애벌레 사진은 인터넷이 필요합니다. 기본 일기와 도감 기록은 브라우저에 남습니다. 다운로드한 파일에서 Pages로 옮기거나 기기·브라우저가 바뀌면 기존 기록은 자동으로 넘어가지 않습니다.
- 공개 수업에는 기본 설정인 기기 저장을 권장합니다. 공용 기기에서 실명, 얼굴 사진, 위치를 식별할 수 있는 기록을 입력하지 않도록 안내하세요. 반 공유를 연결하면 주소가 노출되고 승인한 게시물을 외부인도 볼 수 있습니다. 학교의 공개 범위와 동의를 확인하기 전에는 공유 설정을 비워 두세요.

## 다음 수정과 문제 해결

- Desktop에서 **Fetch origin** 후 변경 사항이 있으면 **Pull origin**을 누릅니다. 그 폴더의 파일을 수정하고 **Commit → Push origin**을 누르면 같은 주소가 갱신됩니다.
- 화면이 404라면 배포 완료 여부와 루트의 `index.html`을 확인하세요. 폴더가 한 겹 더 들어가면 경로가 맞지 않습니다. 사진만 빠진다면 파일명 대소문자와 하위 폴더를 확인하세요. 예전 화면이 나오면 Ctrl+F5를 누르세요.
- 학생에게 앱 주소만 공유해도 공개 저장소의 파일은 누구나 열람할 수 있습니다. 편집 원본 공개를 원하지 않을 때는 `blender` 폴더를 빼도 앱은 실행됩니다. 실제 사진을 재배포할 때는 [출처 목록](CREDITS.md)을 유지하세요.
- 모델을 나누어 쓰려면 [모델 사용 안내](MODELS.md)를 참고하세요. 기존 파일에 없는 라이선스를 임의로 추가하지 않았습니다.
