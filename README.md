# 🌊 우리 동네 물길 탐험 — 낙동강·대천천 생태 지도

명진초등학교 1~4학년 친구들이 학교 주변 **낙동강**과 **대천천**의 생물을 지도 위에서 찾아보고 알아보는 웹 앱입니다.

**[GitHub 업로드와 수업 활용 안내](GITHUB.md) · [모델 53개 활용 안내](MODELS.md) · [사진과 자료 출처](CREDITS.md)**

압축을 풀고 `index.html`을 엽니다. 서버 설치 없이 도감과 탐험을 사용할 수 있습니다. 실제 지도, 웹 글꼴과 두 애벌레 사진은 인터넷을 사용합니다.

| 메뉴 | 하는 일 |
|---|---|
| 🗺️ 지도 | 실제 지도(OpenStreetMap)에서 7개 장소에서 찾아볼 생물과 학교가 현장 확인한 관찰 기록을 봅니다. |
| 🎒 탐험 | 캐릭터와 7곳의 물가 산책길을 걸으며 생물을 찾습니다. 길을 톡 누르거나 방향키로 걷고, ‘흔적까지 걷기’로 자동 이동할 수도 있습니다. 발견 뒤에는 ‘다음 장소로 걷기’로 이어집니다. ‘장소별 3D 산책길’과 ‘물길 전체 탐험’은 그림 탐험에서 선택한 장소에서 시작합니다. 3D 산책길은 화명교 → 대천천 산책길 → 금정산 계곡 → 두 물길 합류점 → 갈대숲 → 연못과 습지 → 낙동강 강가 → 화명교 순서로 이어집니다. 그림 탐험과 3D 모두 길 끝을 넘으면 이웃 장소로 이동하고 반대쪽으로 돌아갈 수 있습니다. 3D에서는 표지판을 눌러 이웃 장소까지 걷거나 ‘탐험 장소’에서 바로 이동할 수 있습니다. 두 3D 모드에서 장소별로 같은 생물 47종을 만납니다. 산책길에서는 ‘관찰 생물’에서 이름을 고르거나 생물과 고리를 눌러 관찰 지점까지 걸어갑니다. 가까이에서 ‘살펴보기’를 누르면 생물이 확대되고 도감에 담깁니다. 금정산 계곡에서는 버들치와 꼬리치레도롱뇽을 찾아보세요. ‘물길 전체 탐험’에서는 현재 산책길에 해당하는 곳에서 출발해 일곱 장소를 한 지도 위에서 걸어봅니다. 목적지 이름을 고르거나 작은 지도의 초록색 입구를 누르면 흙길을 따라갑니다. 흔적이나 생물을 누르면 가까이 걸어가서 움직이는 생물을 확대해 보여 줍니다. 표지판에 도착하면 목적지를 확인하고 ‘이동하기’로 해당 3D 산책길에 들어가거나 ‘계속 탐험하기’로 전체 지도에 머물 수 있습니다. |
| 📖 도감 | 앱에서 만난 생물과 실제 관찰을 따로 표시합니다. 47종의 3D 그림과 실제 사진을 나란히 보고 각각 확대합니다. 세갈래하루살이와 검은머리물날도래 애벌레 사진은 원출처에서 불러옵니다. 이름 검색, 장소·무리·특징(보호종/외래종 등) 필터가 있습니다. |
| ❓ 퀴즈 | 지금 살펴본 생물로 그림 3문제를 풀거나 실제 사진 10문제, 전체 생물 또는 내 도감 퀴즈에 도전합니다. |
| 📝 관찰일기 | 1~2학년은 그림 선택이나 짧은 글로, 3~4학년은 문장으로 기록합니다. 사진·작성자 정보는 선택 사항입니다. |

이전 버전에서 모은 카드는 계속 열 수 있습니다. 발견 경로를 알 수 없는 카드는 ‘이전 도감 기록’으로 표시합니다. 기본 일기는 기기에 저장되고, 반 공유는 아래 설정을 이용합니다.

### 학생 탐험가와 걷기 동작

`blender/student.blend`를 열고 스페이스바를 누르면 한 걸음씩 양발을 옮기는 20프레임 동작이 반복됩니다. `blender/student-walk.gif`에서 앞뒤 모습을 함께 볼 수 있습니다. 몸통과 각 관절은 부모와 자식으로 연결된 메시입니다. 그림 탐험에는 같은 자세를 촬영한 그림 20장을 사용합니다.

3D에서는 `js/student.js`가 실제 이동 거리, 진행 방향과 양발 아래의 높이를 읽어 자세를 계산합니다. 양발의 위치를 기준으로 골반 높이와 무릎 각도를 맞추고, 발뒤꿈치와 앞꿈치가 차례로 닿게 합니다. 일반 걷기와 뒷걸음질은 속도가 다릅니다. 물길 전체 탐험에서 안내를 따라갈 때는 가볍게 뛰도록 설정했습니다.

학생 모델을 수정할 때는 물체의 이름, 원점, 부모 관계, `bind` 속성과 정점 색상 `Pigment`를 유지하고 편집 모드에서 모양을 바꾸세요. 아래 명령은 프로젝트 폴더에서 실행합니다. 앱을 열 때는 Blender나 Node.js가 필요하지 않습니다.

```sh
blender -b blender/student.blend --python-exit-code 1 --python blender/student_export.py
node blender/steps.js
blender -b blender/student.blend --python-exit-code 1 --python blender/animate.py
```

첫 명령은 현재 모델로 `js/student-mesh.js`를 만듭니다. 둘째 명령은 앱의 걸음과 쌍안경 자세를 기록합니다. 마지막 명령은 Blender 원본의 기존 동작을 이 기록으로 교체하고 그림 탐험용 `images/student-walk.webp`와 `images/student-look.webp`를 만듭니다. Blender에서 직접 편집한 애니메이션은 따로 보관하세요. `blender/student.py`는 최초 모델을 다시 만드는 파일로, 실행하면 원본을 덮어씁니다.

### Blender 모델과 관찰 그림 편집

압축을 모두 풀고 `index.html`을 열면 탐험할 수 있습니다. 앱 실행에는 Blender가 필요하지 않습니다.

#### 생물 44종

추가한 44종은 `blender/field-guide.blend`에 있습니다. `blender/field-catalog.png`에서 기존 3종을 포함한 47종을 한눈에 볼 수 있습니다. 이 그림은 종별로 확대 비율이 다릅니다.

1. Blender의 아웃라이너에서 한글 이름으로 모음을 검색하세요. 원하는 물체를 고르고 숫자패드 마침표를 누르면 해당 물체가 화면에 크게 보입니다.
2. 몸통은 `body`, 움직이는 부위는 `head`, `tail`, `clawL`, `clawR`, `wingL`, `wingR` 등으로 분리했습니다. 피벗과 모음의 사용자 속성, 정점 색상 `Pigment`를 보존하세요. 좌표는 각 물체의 원점에서 축별로 ±2 이내에 두고 물체 하나당 정점 65,535개 이하로 유지합니다.
3. 원본을 저장한 뒤 아래 명령을 프로젝트 폴더에서 실행하면 `js/field-meshes.js`와 `images/field` 아래 44종의 투명 배경 그림을 갱신합니다. 개별 생물 그림은 내보내기 중 카메라가 종별 방향과 크기를 자동으로 맞춰 촬영합니다.

```sh
blender -b blender/field-guide.blend --python-exit-code 1 --python blender/field_export.py
```

명령 끝에 ` -- sudal gaje`를 더하면 전체 모델을 내보내고 수달과 가재의 그림만 다시 만듭니다. ` -- models-only`를 붙이면 그림은 유지합니다. 각 종의 식별자는 모음 이름 앞부분과 `js/data.js`에서 확인할 수 있습니다. 게임에서의 움직임과 크기는 `js/world-wildlife.js`와 `js/bridge-models.js`에서 조절합니다.

`blender/field.py`는 이 44종의 최초 장면을 생성합니다. 직접 편집한 원본에 덮어쓰지 않도록 새로 만들 때만 실행하세요. 두 제작 스크립트 모두 같은 폴더의 `geometry.py`를 사용합니다.

#### 쇠백로, 잉어, 연꽃과 물가 환경

1. Blender 4.5에서 `blender/river-assets.blend`를 엽니다. 카메라 보기에서 쇠백로가 보입니다. 다른 장면은 `lotus-view`, `carp-view` 카메라를 선택하고 숫자패드 Ctrl+0으로 전환합니다. 렌더링 결과는 F12로 확인합니다.
2. `River • game meshes` 모음에서 원하는 물체를 골라 편집 모드로 수정합니다. 물체 이름과 원점, 정점 색상 속성 `Pigment`는 유지합니다. 게임에서 위치와 크기를 따로 정하므로 오브젝트 이동과 크기 변경은 촬영 장면에만 적용됩니다.
3. 쇠백로는 `egret`과 `egretNeck`, 잉어는 `carp`와 `carpTail`로 나눠 움직입니다. `lotus`는 관찰용 꽃이며, 숨겨진 `lotusBed`는 여러 송이를 배치할 때 쓰는 가벼운 모델입니다. `lotusLeaf`, `sedge`, `reed`, `stone`은 두 탐험 모드가 함께 씁니다.
4. 원본을 저장하고 프로젝트 폴더에서 아래 명령으로 모델과 세 장의 도감 그림을 다시 내보냅니다. Blender가 명령으로 실행되지 않으면 설치한 Blender 실행 파일의 전체 경로를 사용합니다.

```sh
blender -b blender/river-assets.blend --python-exit-code 1 --python blender/export.py
```

모델만 바꿀 때는 명령 맨 끝에 ` -- models-only`를 붙입니다. 생성된 `js/blender-assets.js`와 `images/*-view.webp`를 앱에서 사용합니다. 도감 그림은 실제 현장 사진과 구분되는 3D 삽화입니다.

`blender/build.py`는 최초 장면을 다시 만드는 파일입니다. 실행하면 편집한 원본도 덮어쓰므로 직접 수정한 파일은 따로 보관하세요.

도감 수집 기록과 퀴즈 최고 점수는 **각 기기의 브라우저**에 저장됩니다.

---

## 1. GitHub Pages로 사이트 열기

[GitHub에 올리기와 수업 활용 방법](GITHUB.md)을 따라 저장소의 맨 위에 파일을 올리고 Pages에서 배포합니다. 기본 설정에서 관찰 일기는 브라우저에만 저장됩니다.

---

## 2. 관찰 일기 공유 설정 (구글 시트) — 선택

**공개 수업에서는 공유 설정을 비워 두세요.** 아래 선택 기능은 누구나 요청할 수 있는 웹 앱을 만듭니다. 승인된 게시물과 사진 링크가 외부에 공개될 수 있습니다. 접근 범위와 학교의 학생 정보 처리 절차를 확인한 경우에만 사용하세요.

설정하지 않으면 관찰 일기는 **그 기기에만** 저장됩니다. 반 전체가 함께 보려면 아래를 한 번만 해 주세요.

1. 구글 드라이브에서 **새 구글 시트**를 만듭니다. (예: `물길탐험 관찰일기`)
2. 시트 메뉴 **확장 프로그램 → Apps Script** 를 엽니다.
3. 원래 있던 코드를 지우고 [`apps-script/Code.gs`](apps-script/Code.gs) 내용을 통째로 붙여 넣고 저장합니다.
4. 오른쪽 위 **배포 → 새 배포** → 톱니바퀴에서 **웹 앱** 선택
   - 다음 사용자 인증 정보로 실행: **나**
   - 액세스 권한이 있는 사용자: **모든 사용자**
5. **배포** → 권한 허용(구글 계정 선택 → 고급 → 이동) → 나오는 **웹 앱 URL**(`https://script.google.com/macros/s/.../exec`)을 복사합니다.
6. 이 저장소의 [`js/config.js`](js/config.js) 를 열어 `APPS_SCRIPT_URL: ""` 따옴표 안에 붙여 넣고 저장(Commit)합니다.

### 선생님 확인(승인) 기능
- 기본값은 **선생님이 확인한 글만 게시판에 보이도록** 되어 있습니다.
- 학생 글이 올라오면 시트 `관찰일기` 탭의 **승인** 칸을 ✔ 체크하세요. 체크한 글만 게시판에 나옵니다.
- 바로바로 보이게 하려면 `Code.gs` 맨 위 `REQUIRE_APPROVAL = true` 를 `false` 로 바꾸고 **배포 → 배포 관리 → 수정 → 새 버전**으로 다시 배포하세요.

### 학교에서 확인한 관찰 기록
- 현장에서 관찰한 생물·날짜·장소를 선생님이 확인한 뒤 시트에서 **승인**과 **현장 확인**을 모두 체크하세요. 그러면 해당 장소의 지도에 이름·날짜와 선택한 사진이 나타납니다. 게시판에서 보여 주는 최근 기록을 사용합니다.
- 기존 배포는 수정한 Code.gs로 새 버전을 배포하세요. 이전 행은 새로 생긴 ‘현장 확인’ 열에 체크박스를 추가해 체크하거나 TRUE를 입력할 수 있습니다.
- 학생이 혼자 저장한 일기는 ‘직접 봤어요’에 반영됩니다. 학교 확인 기록은 교사의 현장 확인을 거칩니다. 장소 그림은 학습용 상상화입니다.

### 개인정보
- 공유 모드에서 입력한 작성자 정보는 교사 시트에 저장됩니다. 이 기기에도 다음 입력을 위한 작성자 정보가 남습니다. 웹 게시판에는 `4학년 2반 김○○` 처럼 성만 보입니다.
- 사진은 선생님 구글 드라이브의 `물길탐험_관찰사진` 폴더에 저장되고, 링크가 있는 사람은 볼 수 있게 공개됩니다. 얼굴이 나온 사진은 올리지 않도록 지도해 주세요.

---

## 3. 내용 고치기

모든 생물·장소 정보는 [`js/data.js`](js/data.js) 한 파일에 있습니다. GitHub 웹에서 연필(✏️) 버튼으로 바로 고칠 수 있어요.

- **생물 추가**: `SPECIES` 목록에 기존 항목 하나를 복사해 붙이고 `id`(영문, 겹치지 않게), 이름, 설명을 바꿉니다.
- **그림과 사진 바꾸기** · `artwork`에 지정한 그림과 `js/photos.js`의 같은 생물 ID에 등록한 사진이 나란히 표시됩니다. 쇠백로, 잉어, 연꽃은 비교 화면에서 별도 배경 그림 `images/*-view.webp`를 사용합니다. 사진을 바꾸면 저자, 이용 조건, 원본 링크, 비교 질문과 CREDITS.md도 갱신하세요.
- **장소 위치**: `ZONES` 의 `lat`, `lng` 가 실제 지도 위치입니다. (구글 지도에서 장소를 우클릭하면 좌표가 나옵니다.)
- **학년·반 목록**: [`js/config.js`](js/config.js) 의 `GRADES`, `CLASSES`.

> ⚠️ 생물 목록과 설명은 Claude가 만든 **초안**입니다. 낙동강·대천천 일대에 흔히 알려진 생물을 골랐지만, 실제로 학교 주변에서 관찰되는지는 수업 전에 꼭 확인해 주세요. (참고: 부산시 생물측정망 2024년 자료에서 대천천 화명교 지점은 수생태계 건강성 ‘매우 좋음’, 세갈래하루살이·검은머리물날도래가 대표 종으로 나옵니다.)

---

## 파일 구성

```
index.html          화면 틀
css/style.css       기본 화면 디자인
css/field.css       그림 탐험과 관찰 노트 디자인
js/config.js        설정 (Apps Script 주소, 학년·반)
js/data.js          장소·생물 데이터  ← 주로 고치는 곳
js/photos.js        도감 사진, 비교 질문, 저자와 출처
js/common.js        공통 기능 (탭, 도감 저장, 생물 카드)
js/map.js           실제 지도
js/trail.js         장소별 그림 탐험과 관찰 단서
js/bridge3d.js      일곱 산책길의 3D 이동·카메라·관찰
js/bridge-land.js   일곱 산책길의 지형과 식생
js/bridge-models.js 탐험가와 쇠백로의 입체 모델·동작
js/bridge-art.js    로컬 파일 실행용 WebP 질감
js/vendor/          three.js r160 및 MIT 라이선스
js/world-wildlife.js  물길 생물 40종의 형상·채색·동작
js/explore3d.js     물길 전체 3D 탐험
js/art.js           생물 일러스트 (SVG로 그림)
js/dex.js           도감
js/quiz.js          퀴즈
js/board.js         관찰 일기
apps-script/Code.gs 구글 시트 저장용 스크립트
```

지도 자료 © OpenStreetMap 기여자

## 탐험 그림

화명교 산책길은 images/trail-bridge.webp, 걷기와 관찰 동작은 images/student-walk.webp와 images/student-look.webp, 화명교 장소 카드는 images/hwamyeong.webp, 쇠백로 도감과 발가락 확대 그림은 images/egret.webp와 images/egret-feet.webp에 있습니다. 장소 배경은 ImageGen 그림을 사용합니다. 학생과 생물의 최신 도감 그림은 Blender에서 만든 모델을 렌더링했습니다.

<details><summary>그림 제작에 사용한 프롬프트</summary>

**화명교 강변**

Wide landscape illustration, 16:9 composition, for the interactive opening of a Korean children's river exploration game. A single beautifully painted cinematic animation background with realistic proportions, immersive as a high budget hand-painted 2D animated film still, intricate layered natural foliage, brushwork and luminous sky, clear cyan shallow water, early summer greens and warm rim light. At left third a small Korean schoolchild wearing a tan brimmed cap and navy backpack crouches safely on a dry bank watching, back in three-quarter view. At RIGHT around 76 percent horizontal and 62 percent vertical, one identifiable little egret standing on a partly exposed rock at the stream edge, slim white bird, slender BLACK dagger bill, black legs and distinctly YELLOW toes visible. In the distance a modest low concrete urban foot/road bridge across Daecheoncheon in Busan, wooded Korean ridges and subtle apartments. Flowers and rushes at the lower corners. Spacious open water between child and bird, believable atmospheric perspective. Full bleed illustration, no text, letters, logos, frames, diagrams or interface. Reference mood: sunlit painted Korean eco-adventure poster with cool blue water, warm child and lush riverside, not a photograph.

**쇠백로**

Create a square naturalist portrait illustration for a children's field guide. A single anatomically believable LITTLE EGRET Egretta garzetta standing upright on a river rock in side profile facing left, entire body fits including the feet. Prominent black pointed bill, white plumage, long BLACK legs, clearly visible bright YELLOW TOES spread on the rock on both feet above water. Calm mottled light teal water washes and soft reeds in a very softly painted, simple background, beautiful warm and cool natural light, luminous handpainted realistic 2D animated feature film style, appealing fine feather brush strokes. Enough margin around head and toes for use in a learning card. No text, no labels, no collage, no numbers, no border.

**탐험 장소 여섯 곳**

A landscape atlas of exactly SIX separate cinematic painted environmental backgrounds arranged as an exact seamless 3-column by 2-row grid of equal rectangular panels, no gutters or text. Overall aspect 3:2, each panel square. For a Korean elementary naturalist game, finely painted realistic animation background art, luminous cel-animation watercolor, fine summer leaves, rich light, clear colors, soft atmospheric depth. Each panel has its own independent horizon and complete image. TOP LEFT: Korean mountain gorge with cold stream cascading around large gray boulders beneath green maples. TOP MIDDLE: shallow pebbly Daecheoncheon stream and a tranquil shaded riverside footpath. TOP RIGHT: a small creek widening into the vast Nakdong River floodplain with a natural fork between channels, distant Korean hills, open sky. BOTTOM LEFT: intimate dense golden-green reed beds with feathered plumes swaying, framed by poplars. BOTTOM MIDDLE: quiet lush lotus wetland, pink blossoms, wet leaves, lily pads and reflections seen close. BOTTOM RIGHT: wide blue Nakdong River with a shore observation deck, distant hazy Busan apartments and mountain ridge. All daytime, no writing, text, logos, UI, map symbols, people or framing. Each image should be compelling as its own environmental thumbnail by simply cropping on exact thirds and halves.

**장소별 대표 생물 여섯 종**

A naturalist illustration sheet for a Korean children's ecology field guide. EXACT 3 columns by 2 rows with six equal square panels, each panel one different subject against its own softly painted habitat. No gutters, text, numbers, frame or typography. Painterly realistic 2D feature animation illustration, fine anatomy and details, believable natural lighting, close naturalist angle and subject centered in each square, all body parts inside margins. Top left: single Korean freshwater crayfish Cambaroides similis, olive-brown, two obvious large claw arms, among mountain creek stones. Top middle: a single Korean pale chub Zacco platypus non-breeding coloration, streamlined SILVER small fish, translucent fins and light bluish vertical bars on its sides swimming horizontally underwater above pebbles, not a trout. Top right: one Eurasian otter, rounded small ears, whiskers, dark brown wet fur, low head at creek surface, face and body in profile. Bottom left: a small plain warm-brown Oriental reed warbler perched sideways on a slender upright reed stem, pale undersides, slim insectivore bill. Bottom middle: one pink Asian lotus blossom Nelumbo nucifera rising above water, central yellow seedpod with broad round leaves in a Korean pond. Bottom right: single common carp Cyprinus carpio, gold-bronze scales, barbels by the mouth, long dorsal fin, full body sideways in a wide calm river. Each square should be individually croppable, a coherent luminous fine hand-painted field-guide image. Every subject should be LARGE in its own panel. Landscape format 3:2.

</details>

<details><summary>물길 산책 캐릭터와 파노라마 제작 프롬프트</summary>

**걷기 여섯 동작**

Create a 3-column by 2-row animation sprite sheet on a genuinely transparent background. Exactly SIX full-body drawings, evenly spaced one per equal SQUARE cell, overall 3:2 landscape. Same elementary-age Korean child in tan baseball cap, dark hair, cream short-sleeve T-shirt, teal shorts, tan sneakers, navy blue backpack with a small orange zipper. Charming finely inked and colored hand-painted realistic animation film character with natural proportions and warm morning light; reads at small size. All six face RIGHT, true side profile from the same camera at same scale. A deliberate SIX-FRAME LOOP WALK CYCLE, read left to right then second row: 1 near leg forward extended and opposite arm forward, 2 weight lowering with forward bent knee, 3 rear foot swinging past planted leg, 4 other leg forward in long stride and arms reversed, 5 weight lowering on opposite leg, 6 passing on opposite foot. Meaningful arm and leg changes in every cell. Feet at same baseline in each cell. Hat and shoes fully visible with at least 12 percent clear space, no shadows on floor, no floor, no background shapes, no labels or extras. Isolated on alpha.

**화명교 산책길**

Production panoramic side-scrolling game art for Korean schoolkids, gorgeous luminous hand-painted realistic 2D animation feature-film background, detailed Korean plants and water with sun-lit highlights and distant blue-green hills, summery blue sky and soft brushwork. CRITICAL terrain layout: a continuous WALKABLE DRY SANDY FOOTPATH runs straight left-to-right across the ENTIRE foreground along the BOTTOM QUARTER of the picture, the player's feet will be at 86 percent height. Side-on camera, no perspective trail going away from viewer. No people, no characters, no HUD, no text, no lettering, no borders. Single WIDE 3:1 panorama of Daecheoncheon at Hwamyeong Bridge in Busan. On left a large leafy oak overhanging the path, a shallow rippling stream beyond the dry sandy trail, low concrete bridge in the middle distance and Korean apartments behind it. At exactly 78 percent from the left, about 55 percent down from top, a single small beautiful white little egret, thin pointed black bill and black legs with yellow toes, stands on a shoreline boulder behind the path, clearly visible. Evening-green cool blue water. NO humans and no objects on foreground path.

**계곡·산책길·합류점**

Production panoramic side-scrolling game art for Korean schoolkids, gorgeous luminous hand-painted realistic 2D animation feature-film background, detailed Korean plants and water with sun-lit highlights and distant blue-green hills, summery blue sky and soft brushwork. CRITICAL terrain layout: a continuous WALKABLE DRY SANDY FOOTPATH runs straight left-to-right across the ENTIRE foreground along the BOTTOM QUARTER of the picture, the player's feet will be at 86 percent height. Side-on camera, no perspective trail going away from viewer. No people, no characters, no HUD, no text, no lettering, no borders. A game background sheet of THREE INDEPENDENT PANORAMIC STRIPS stacked VERTICALLY. Perfectly square entire sheet. Three rows EXACTLY one third the height, each a 3:1 ultra-wide painting. No dividers. Every strip has its OWN sandy walking trail in the bottom quarter and sky at the top. ROW ONE: Korean shaded mountain gorge with boulders and a cold stream; a little dark olive freshwater crayfish on a stream-edge stone at 77 percent from left. ROW TWO: sloping trees above peaceful shallow urban stream, a little silver fish in the water near its bank at 77 percent from left. ROW THREE: confluence of a creek and a broad blue river, distant hills, a little brown otter perched at water edge at 77 percent from left. Trail never cuts across water; dry near bank in each horizontal strip. No people.

**갈대숲·습지·강가**

Production panoramic side-scrolling game art for Korean schoolkids, gorgeous luminous hand-painted realistic 2D animation feature-film background, detailed Korean plants and water with sun-lit highlights and distant blue-green hills, summery blue sky and soft brushwork. CRITICAL terrain layout: a continuous WALKABLE DRY SANDY FOOTPATH runs straight left-to-right across the ENTIRE foreground along the BOTTOM QUARTER of the picture, the player's feet will be at 86 percent height. Side-on camera, no perspective trail going away from viewer. No people, no characters, no HUD, no text, no lettering, no borders. A game background sheet of THREE INDEPENDENT PANORAMIC STRIPS stacked VERTICALLY. Perfectly square entire sheet. Three rows EXACTLY one third the height, each a 3:1 ultra-wide painting. No dividers. Every strip has its OWN walking trail in the bottom quarter and sky at the top. ROW ONE: sunny Korean wetland with tall golden green reeds, a small brown reed warbler perches at about 77 percent from left. ROW TWO: quiet lotus pond and big lily pads, a distinct pink lotus flower about 77 percent from left. ROW THREE: very wide calm Nakdong River, distant hazy Busan apartments and mountains; a continuous wooden boardwalk without a front railing runs HORIZONTALLY across the foreground across full width at ground level, a golden carp just below the surface near shore at about 77 percent from left. No humans.

**쌍안경 관찰 동작**

An isolated full-body hand-painted 2D animation character sprite, transparent background. Single Korean elementary schoolchild, side profile facing RIGHT. Tan baseball cap over straight dark short hair, ivory short-sleeve T-shirt, teal knee-length shorts, tan lace-up trainers, navy backpack with a tiny orange zipper tab. Finely inked and softly painted with warm daylight, natural proportions and anatomy, sweet animated film realism. He has STOPPED walking with both feet comfortably planted flat, knees straight but relaxed. He is looking toward a bird at the river, holding a small pair of dark green binoculars up to his eyes in both hands. Head and shoes fully in frame, centered standing figure, narrow portrait framing with a bit of clear margin. No backdrop, text, floor, panels or ground shadow. Maintain a believable eight-year-old child's proportions.

</details>

<details><summary>화명교 3D 환경의 ImageGen 질감 제작 프롬프트</summary>

**먼 산과 하늘**

A seamless cylindrical 360-degree panorama environment artwork, ultra wide landscape 3:1 aspect. A distant summer skyline of Busan near Daecheoncheon. Rolling layered blue-green forested mountains, a few distant modest Korean apartment buildings, a dark green narrow band of distant broadleaf forest at base. Lower 40 percent of frame is flat continuous dense forest canopy. Horizon of valley at 55 percent from top, peaks at 40 percent, upper 40 percent rich gentle summer blue sky and luminous soft white cumulus. Painterly-naturalistic animated feature background with refined real textures, afternoon sun from upper left. Continuous panorama across width, no hero objects, no close foreground plants, no people, bridge, roads, water or railing, no text. For a real-time three.js game distant environment only.

**버드나무와 갈대**

Genuine transparent background game foliage atlas, landscape canvas TWO equal square cells side by side with abundant transparent margin. Left cell contains exactly ONE lush splaying leafy bough of a weeping willow: fine sinuous brown twigs with thin hanging sprays of lance-shaped slender foliage, loose outer silhouette, open gaps between strands, rich sunlit yellow-green leaf tips and forest green shaded interior. Bough starts at top center and cascades DOWNWARD. Right cell contains exactly ONE dense upright spray of riverside grasses and reeds with a few ochre plumes, tapered long blades growing UPWARD from one single tuft at bottom center. Same realistic painterly 3D adventure game style as a sunlit cinematic Korean nature scene, intricate individual leaves, neutral lighting. Both whole isolated objects must fit entirely in separate equal square cells, unobstructed, no frames, no shadow, no ground or sky, no backgrounds, no letters.

**흙길·풀밭·강바닥·바위**

Square seamless tileable ground material diffuse/albedo texture atlas for a realistic painterly Korean stream game. Exactly two by two equal SQUARE quadrants, seamless within each quadrant with no border, overhead flat scan, no perspective, no shadows or sun pattern. TOP LEFT warm sandy beige fine dirt path with scattered tiny ocher pebbles, realistic grain. TOP RIGHT green mossy grassy soil mixed with minute dry plant litter, irregular dense olive green. BOTTOM LEFT freshwater streambed tightly packed tiny rounded river pebbles in warm grays, tans and olive colors, no water on top. BOTTOM RIGHT rough weathered medium gray granitic rock with mottled mineral grains and a little moss lichen, no large cracks. Natural hand-crafted material detail, muted physically believable colors, dense even-scale microdetail. Entire atlas no text or marks.

**강변 관목과 들꽃**

A transparent game vegetation texture atlas, exactly two separately centered isolated plants in two equal square cells, arranged side by side across a 2:1 image. LEFT: a lush full irregular broadleaf riverbank bush, densely overlapping groups of small fresh oval green leaves on branching twigs, wider than tall with rounded layered masses, sunlit golden chartreuse tips and different deep olive shaded leaves at the bottom, lifelike hand-painted animated-film colors and realistic detail. RIGHT: a clump of slender lush Korean summer meadow grass blades behind a few delicate small WHITE daisies with golden centers and scattered small yellow flowers; fan shaped and airy around edges. Both plants rooted at bottom, nothing else, no ground or shadow, no backdrop, alpha around all contours and between branches, game-ready foliage cutouts. No text or labels. Plants separated by a clear margin exactly at center.

**이전 버전의 중·원경 수목 이미지 제작 기록**

Photorealistic-natural. Botanical asset atlas, two complete mature Korean riverside trees in two equal square cells side by side on genuine transparent background. Left a broad slightly asymmetric summer zelkova with layered spreading green canopy and branched grey trunk. Right a mature weeping willow with a gracefully rounded crown made of fine cascading olive and silvery green sprays with many little openings between them, a naturally leaning textured trunk. Camera at child eye level, straight side elevation, soft afternoon daylight from upper left, photorealistic foliage, full detailed crowns and trunks, well-separated cells with generous transparent margins on all sides and between trees, consistent scale. No ground, sky, ground shadow, letters, frames or other objects.

</details>
