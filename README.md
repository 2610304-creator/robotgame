# 폐허 도시 파이트

플레이하는 파일은 `ruin-city.html` 하나예요. 이 파일은 `src/` 폴더의 조각들을 이어 붙여 만든 결과물이에요.

## 고치는 방법
1. `src/` 안에서 고칠 기능의 파일을 열어 고쳐요. 파일 이름의 번호 순서대로 이어 붙여져요.
2. `python3 build.py` 를 실행하면 `ruin-city.html` 이 다시 만들어져요.
3. `python3 build.py --check` 는 `ruin-city.html` 이 `src/` 와 같은지 확인해요. 다르면 1을 반환해요.

## 파일 지도
| 파일 | 내용 |
|---|---|
| 00-page-head.html | 화면(HTML/CSS)과 버튼 |
| 01-renderer-scene | 렌더러, 장면, 하늘 |
| 02-physics-rapier | Rapier 물리엔진 연결 (부품, 잔해, 차, 바닥 타일) |
| 03~07-world-* | 도시 생성: 지형, 도로, 블록, 지구, 고가도로, 청크 |
| 08-robot-model | 로봇 모델(뼈대, 외장, 자동차 모드) |
| 09-arena-props | 소품, 1대1 경기장 |
| 10-fx-audio-collision | 입자, 소리, 충돌 |
| 11-fighters-damage | 로봇 능력치, 피해, 찌그러짐, 필살기 게이지 |
| 12-ult-flame-sword | 추고 필살기(불꽃검) |
| 13-sparks-explosions | 스파크, 폭발, 그을림 |
| 14-dismemberment | 팔다리 절단, 잘린 단면 |
| 15-hero-moves-blades | 추고 격투 기술, 검술, 점프 내려찍기, 반 가르기 |
| 16-shots-cannons | 캐논 탄, 콘크리트 |
| 17-input-ai | 입력, CPU |
| 18-update-match | 매 프레임 갱신, 라운드, 부대전 |
| 19-pose-transform | 서기·걷기·기어가기 등 자세와 변신 |
| 20-camera-roster | 카메라, 로봇 선택 |
| 21-layout-map | 화면 배치, 지도 |
| 22-main-loop | 메인 루프 |
| 99-page-tail.html | 마무리 태그 |

## 유기적 도로 / 지역 (src/05c, 05d)
- `05c-organic-city.js`: 교외·신도시의 간선(1.5km) 셀 11개는 격자 소도로를 없애고 곡선 도로망으로 바꿈
  - `warp` 휘어진 격자, `radial` 원형 신도시(중앙 로터리 + 순환도로 + 방사형 도로), `loops` 굽은 간선 + 고리형 골목·막다른 길
  - 도로 사이 땅은 직사각형 부지로 채워 기존 건물 생성기(genBlock)로 지음 / 인도·가로등·가로수·로터리·교차로는 청크마다 그림
  - `orgPad`가 지면 높이(도로 0, 인도·부지 PAD)를 판정
- `05d-districts.js`: 지역 이름(`districtAt`), 지도 경계선·이름표, 지역 진입 배너

## 사이버 도시 쇼룸 (src/09b-cyber-showroom.js)
- 자유(오픈맵) 모드는 기존 도시 대신 x=30000의 투명 유리 바닥 쇼룸에서 시작(그 영역은 지면 0·벽 제한 없음)
- `SHP` 목록의 건물 13종이 x축으로 일렬 배치, 각 앞에 이름표 / 움직이는 부품은 `K.mov`
- 쇼룸에 있는 동안 밤하늘·조명으로 전환, 나가면 복구(`shTick`)

## 로봇 부품 Blender 리모델링 (tools/blender_robot.py → src/07z-robot-blender-meshes.js)
- 로봇의 박스·라운드박스·원기둥 부품(363종)을 같은 치수로 Blender(bpy 5.3)에서 다시 모델링: 둥근 다단 베벨, 큰 패널 볼록 곡면, 장갑판 돌출·이음선
- 08의 `bxg`/`rbox`/`cylG`가 크기 키로 `blendGeo`를 찾아 쓰고, 없으면 기존 도형
- 재생성: `pip install bpy==5.3.0` 후 `python tools/blender_robot.py tools/rbkeys.json src/07z-robot-blender-meshes.js`
- 설정 화질 '낮음'이면 기존 가벼운 도형 사용(새로고침 후 적용)
- 기계 재질 부품: 리브(냉각핀) / 도색 부품: 볼록 패널·장갑판 (키에 재질 플래그: rbkeys.json 3번째 값 1=도색, 2=기계)
- `08b-robot-internals.js`: 내부 메카닉 키트(기어·피스톤·코일 스프링·주름 호스·척추·서보·케이블, Blender 키 'k...')를 뼈대에 장착, 로봇 상태에서만 표시
- `curveShell`: 차체 패널을 균열 없이 세분화(`refineGeo`)한 뒤 차 좌표계 곡면 변형(측면 볼록·지붕 크라운·앞뒤 둥글게·유리창부 안쪽 기울기)
