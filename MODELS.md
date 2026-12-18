# 물길 탐험 모델 53개 사용하기

## 모델 모음 ZIP을 받은 경우

압축을 풀고 `index.html`을 열면 한국어 이름과 미리보기로 모델을 찾을 수 있습니다. 모델 파일은 하나씩 복사할 수 있고, 정점 색과 재질이 GLB 안에 들어 있습니다. 전체 파일 목록과 원본 이름은 `catalog.json`에서 확인하세요.

| 폴더 | 내용 |
|---|---|
| student | 학생 탐험가와 제자리 걷기 동작 Walk |
| animals | 물고기, 새, 곤충 등 동물 |
| plants | 식물 |
| environment | 연잎, 군락용 연꽃, 돌, 갈대 줄기, 사초 |
| sources | 편집 가능한 Blender 원본 세 개 |
| previews | 학생과 생물의 정지 그림 |

Blender에서는 **파일 → 가져오기 → glTF 2.0**에서 원하는 GLB를 엽니다. 색상은 재질 미리보기에서 확인하세요. 원래의 장면과 카메라를 수정하려면 `sources`에 있는 .blend 파일을 엽니다. 다른 장면에서 일부만 가져올 때는 **파일 → 덧붙이기(Append)**로 원본의 Collection 또는 Object를 선택하세요.

학생은 관절별 메시를 연결한 구조입니다. 뼈대에 스킨을 입히는 방식과 다릅니다. 걷기는 초당 28프레임 기준 20프레임의 한 주기이며 이동 거리는 사용하는 앱에서 조절합니다. 생물과 소품은 기본 자세입니다. 눈에 보이는 크기는 탐험에 맞춘 값이므로 실제 생물의 측정 자료로 쓰지 마세요. 생물의 움직임과 지형에 발을 맞추는 동작은 원래 앱의 JavaScript에서 처리합니다.

## Three.js 프로젝트에서 불러오기

아래 예는 Three.js와 GLTFLoader를 사용할 수 있는 프로젝트를 가정합니다. GLB를 정적 파일 경로에 복사하고 기존 장면과 프레임 반복 함수에서 사용합니다.

```js
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const student = await loader.loadAsync('./student/student.glb');
scene.add(student.scene);
const mixer = new THREE.AnimationMixer(student.scene);
const walk = THREE.AnimationClip.findByName(student.animations, 'Walk');
mixer.clipAction(walk).play();

// 기존 렌더 루프에서 매 프레임 호출합니다. dt는 초 단위입니다.
function updateExplorer(dt) {
  mixer.update(dt);
  student.scene.translateZ(1.71 * dt);
}
```

GLB는 Y축이 위이고 기본 진행 방향은 로컬 +Z입니다. 장면에 조명을 추가하고 웹 서버에서 실행하세요. 다른 모델을 불러올 때는 파일 경로를 바꾸고 애니메이션 부분을 생략합니다.

## GitHub 앱 소스에서 다시 만들기

프로젝트의 `blender` 폴더에 원본이 있습니다. 학생은 `student.blend`, 쇠백로·잉어·연꽃과 환경은 `river-assets.blend`, 나머지 44종은 `field-guide.blend`에 들어 있습니다.

1. [앱 설명서](README.md)의 Blender 편집 절차로 웹용 메시와 그림을 갱신합니다. 학생 걷기 키는 `blender/steps.json`에서 읽습니다. 원본의 키만 바꾸면 이 파일에는 반영되지 않습니다.
2. Node.js 20 이상에서 프로젝트 루트의 터미널로 `node blender/export-modules.cjs`를 실행합니다. 추가 패키지는 필요하지 않습니다.
3. 만들어진 `model-library` 폴더의 `index.html`을 엽니다. 같은 이름의 출력 파일은 덮어쓰므로 개별 편집한 GLB는 먼저 별도 보관하세요. 앱은 이 폴더 없이도 작동합니다.
