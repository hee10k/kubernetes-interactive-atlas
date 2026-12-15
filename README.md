# Kubernetes Interactive Atlas

[아틀라스](atlas.html) · [한 권의 지도 · 24장 읽기](book.html) · [설계와 역량 대조표](docs/2026-12-14-atlas-book-map.md)

## 같은 지도에서 관계와 변화 읽기

[Service 진단 지도](atlas.html#AUX-04/scene/runtime/0)에서 **22장 · 연결 복구**를 누르고 정상 → 라벨 변경 → 조건 수정 → 응답 검증을 선택해 보세요. Pod의 Ready 상태가 유지돼도 Service가 고른 주소는 사라질 수 있습니다. 주소가 돌아온 뒤에도 HTTP 응답은 따로 확인합니다. 두 Pod의 조건 비교와 세 Pod의 복구 실습은 서로 다른 모의 사례입니다.

- 선의 동사를 선택하면 양 끝과 관련 연결이 강조됩니다. 점선은 관찰·조회·검사를 표시합니다. 상단 열기 버튼 또는 강조된 상자의 더블클릭으로 확대합니다. 배율은 +와 − 또는 Alt와 마우스 휠로 조절합니다.
- 모의 관찰은 직전 단계, 조건 비교는 첫 조건을 기준으로 값을 표시합니다. 조건 비교에는 자동 재생이 없습니다. 상위 버튼은 같은 주제의 상위 단계로, 이전·다음은 학습 순서로 이동합니다.
- [설계 근거와 적용표](docs/2026-12-15-visual-atlas-plan.md) · 관계 데이터는 `content/interactions.txt`, 주제별 관찰 연결은 `content/map-traces.json`, 자동 배치는 `scripts/map_layout.py`에서 관리합니다. 내부 단계의 강조는 기능별 관찰 신호를 따릅니다.
- `python tests/test_map_layout.py`로 도형과 선의 배치를, `python tests/test_map_traces.py`로 관찰 조건 및 사례 복귀를 검사합니다.

## 한 권의 지도

6부 24장, 96절을 차례로 읽으며 57개 주제를 탐색합니다. 상단의 이전·다음 절은 목차를 따릅니다. 지도 요소를 선택하면 우측에서 책임과 관련 주제를 확인할 수 있습니다. 다른 지도로 이동한 뒤 ‘본문 복귀’를 누르면 읽던 문단과 배율로 돌아갑니다. 모바일은 지도 아래에 본문이 있습니다.

- 1~3절은 시스템 맥락, 실행 구조, 한 프로그램의 내부 책임을 좁혀 갑니다. C4의 마지막 코드 단계는 4절의 사건·조건 비교로 대체했습니다. 내부 구조는 이해를 돕기 위한 기능 구분입니다.
- 4절에는 모의 관찰, 확인 문제, 실습 과제가 있습니다. 메뉴의 진행 기록은 브라우저에 남습니다. 읽음과 확인 문제 정답을 구별하며 실제 클러스터 수행 여부는 판정하지 않습니다.
- 주소의 read는 0부터 시작하는 독서 위치입니다. map, level, event, pick은 탐색한 주제, 지도 범위, 사건, 선택을 가리킵니다. 예를 들어 [8장 2절에서 복제본 생성 관찰](book.html#read=29&map=AUX-03&level=3&event=3&pick=-1)을 열 수 있습니다.
- 각 장의 질문·본문·정답·선수 연결은 book/chapters.txt에 있습니다. 정답은 해당 선택지의 첫 문자에 별표를 붙입니다. 주제는 content/chapters.json과 storyboards.json에서 결합합니다. book.html은 단일 오프라인 파일이며 외부 원문 링크를 열 때만 네트워크를 사용합니다.

```sh
python scripts/build_book.py
python tests/test_book.py
```

## 기존 학습 지도

[학습 지도 열기](https://hee10k.github.io/kubernetes-interactive-atlas/) · [통합 명세와 68개 학습 질문](docs/kubernetes-atlas-integrated-spec.md)

공식 Kubernetes 개념을 따라가는 **8부 57개 본문**입니다. 개발자·운영자·최종 사용자와 Kubernetes의 관계를 살펴본 뒤 이미지와 실행 환경, API와 워크로드, 배치, 네트워크, 스토리지, 보안, 운영, 장애 진단으로 이어집니다. #SYS는 첫 장 #C1-01로 연결됩니다. DEP-01과 DEP-02는 한 장에서 실행 방식을 비교하며 진도를 공유합니다.

[전면 재작업 계획](docs/2026-12-14-atlas-full-redesign-plan.md) · [57장 검수표](docs/2026-12-14-review.md)

## 학습 순서와 구조 탐색

- [장별 설계](content/storyboards.json)에서 요청 주체, 외부 관계, 내부 구성의 연결, 실험 유형과 예측 질문을 정의합니다. [공식 문서 위치](content/source_sections.json)는 조건 실험의 참고 자료에 사용합니다. 원본 도식은 기존 주소와 상세 보기에 남아 있습니다.

- [학습 순서와 장별 공식 자료](content/course.json), [장별 구조와 실험](content/chapters.json), [심화 자료 연결](content/structures.json)에 57장의 질문과 185개 관찰 조건을 정리했습니다. 구조 보기에서 실행 단위와 내부 기능을 선택하면 동작 실험으로 이어집니다.
- 상단 화살표로 각 장의 L1 시스템 맥락 → L2 실행 구조 → L3 내부 구성 → L4 동작 원리를 따라갑니다. L4 다음에는 다음 장의 L1이 열립니다. 목차에서 직접 열면 해당 도식의 위치로 이동합니다. 배치도와 객체 개념도는 별도 참고 그림입니다.
- [선언적 제어와 조정 루프](https://hee10k.github.io/kubernetes-interactive-atlas/#C2-01)는 L2에서 시작합니다. L3에서 컨트롤러 관리자의 내부를 펼치고 L4에서 복제본 조정 과정을 살펴보세요.
- 학습 목차의 이전 장·다음 장과 대괄호 키는 본문 순서를 따릅니다. 도입 질문 10개는 별도 진도 없이 볼 수 있습니다. 주제별 탭은 16개 바로가기입니다.
- L1~L3는 C4 구조를 따릅니다. L2 컨테이너는 독립 실행 프로그램이나 데이터 저장소를 뜻합니다. L4는 동작을 추적하는 Atlas 확장입니다. 조건 재생으로 판단과 결과를 비교합니다. 모션을 끄면 자동 재생을 멈추고 각 조건을 직접 선택할 수 있습니다.
- 예를 들어 [노드 배정](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-05)에서 L1은 플랫폼과 외부 관계, L2는 제어 평면 프로그램, L3는 스케줄러 내부, L4는 CPU 요청량에 따른 후보 판정입니다. [내부 DNS](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-08)의 L3는 CoreDNS 내부입니다.
- 구조를 탐색할 때 본문 위치는 유지됩니다. Alt+↑는 상위, /는 검색, 0은 화면 맞춤입니다. 모바일의 좁은 캔버스는 시퀀스의 현재 교환을 확대해 보여 줍니다.
- 상단 **CKA 훈련실**에서 [27개 수행 기준](content/skills.json), 기존 28개 기본 실습과 [안내 12개·독립 진단 30개](content/tasks.json), [기초 지식 16개](content/basics.json)를 엽니다. 기본 실습 필터와 완료 기록은 유지됩니다. 모의 결과와 실제 자가 확인은 구분됩니다.
- [경로 대응표](content/paths.json)에서 주제별 기본 컨테이너·컴포넌트·동작을 관리합니다. 원본 도식 및 보관 주소와 과거 learn-* 링크는 계속 열 수 있습니다.
- [모의시험 3회](content/exams.json)는 각 120분입니다. 마감 시각은 브라우저에 저장되며 닫은 뒤에도 경과합니다. 다시 열면 진행 중인 회차로 돌아갑니다. 시간 만료 또는 제출 시 체크한 조건으로 점수를 계산합니다. 내부 준비도 기준은 공식 합격 기준과 별개입니다.
- 미리 준비한 학습용 터미널과 독립된 클러스터에서만 실습하세요. 설치·복구·장애 과제에는 별도 VM과 초기 상태 구성이 필요합니다. 오프라인 HTML은 명령 실행, 환경 생성, 실제 결과 검증을 수행하지 않습니다. [공식 시험 범위](https://training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka/)와 [시험 환경](https://docs.linuxfoundation.org/tc-docs/certification/faq-cka-ckad-cks)은 응시 전에 다시 확인하세요.

## 실행과 검증

배포는 GitHub Pages의 main 루트입니다. 빌드는 Python 3.10 이상 표준 라이브러리만 사용합니다. 생성된 index.html은 오프라인에서 열 수 있습니다. 공식 문헌과 외부 패키지는 인터넷 연결이 필요합니다.

```sh
python scripts/build_learning.py
python -m http.server 8000
```

[원본 도식](data.json), [개념 지도와 상황](content/abstractions.json), [실습](content/cka.json)을 수정한 뒤 다시 빌드하세요. index.html을 직접 수정하지 않습니다. 테스트에는 Playwright와 Chromium이 필요합니다. 설치된 Chromium을 쓰려면 CHROMIUM 환경변수를 지정하세요.

```sh
python -m pip install playwright==1.51.0
python -m playwright install chromium
python scripts/build_learning.py
git diff --exit-code -- index.html
python tests/test_abstractions.py
python tests/test_chapter_scenes.py
python tests/test_course_flow.py
python tests/test_story_integrity.py
python tests/test_storyboards.py
python tests/test_training.py
python tests/test_learning_atlas.py
python scripts/build_learning.py --experimental
python tests/test_experimental_atlas.py
python scripts/build_learning.py
```

화면 검수 자료를 다시 만들려면 `ATLAS_CAPTURE=/tmp/atlas-scenes python tests/test_storyboards.py`를 실행하세요. 네 가지 화면 크기에서 각 장의 네 단계가 저장됩니다. 시퀀스가 있는 장은 L4에서 조건 실험도 함께 검사합니다.

실험판은 로컬 비교용입니다. 공개 기본 빌드에 실험 탭이 포함되지 않습니다. 브라우저 회귀 검사와 실제 Kubernetes 실습, 학습자 평가, 접근성 감사를 구분합니다.

<details>
<summary>이전 버전 기록과 원본 패키지 설명</summary>

아래는 과거 버전 기록입니다. 현재 도식 수, 실행법, 빌드·배포 설정은 위 내용을 따릅니다.

# Kubernetes Atlas — Learning Atlas v2

쿠버네티스의 전체 구조, 내부 기능, 물리 배치와 동작을 지도처럼 탐색하는 학습 사이트입니다. 코드 수준 다이어그램은 포함하지 않습니다.

## GitHub Pages 배포

이 저장소의 `main` 브랜치, `/ (root)`를 Pages 소스로 지정합니다. `index.html`은 학습 기능과 원본 아틀라스를 내장한 독립 실행형 파일이며 `.nojekyll`로 정적 파일을 그대로 제공합니다.

- 설정: https://github.com/hee10k/kubernetes-interactive-atlas/settings/pages
- 배포 예정 URL: https://hee10k.github.io/kubernetes-interactive-atlas/

현재 저장소에는 배포용 HTML과 원본에서 추출한 CSS, JavaScript, 데이터, 해설서, 템플릿이 포함됩니다. 아래 원본 패키지 구성 중 `model.json`, `atlas-source.zip`, `build.py`, 브라우저 테스트 파일 등은 별도 원본 ZIP에 있으며 이 커밋에는 포함되지 않습니다. GitHub Pages는 공개 사이트입니다.

## 실행

`index.html`은 모든 데이터, SVG, CSS 및 JavaScript를 내장한 단일 파일입니다. 일반 데스크톱 브라우저에서 파일을 열어 사용할 수 있습니다. 별도의 Node.js 설치, CDN, LLM API 또는 DB가 필요하지 않습니다. 모바일 파일 뷰어가 JavaScript를 차단하는 경우 정적 웹서버에 배포하고 브라우저에서 접속하세요. 북마크와 진도는 브라우저 저장소 사용이 허용될 때 동일 출처에 저장됩니다.

정적 서버로 실행하려면 ZIP을 풀고 아래 명령을 실행한 뒤 `http://localhost:8000`에 접속합니다.

```bash
python -m http.server 8000
```

GitHub Pages, Nginx 등의 정적 호스팅에는 `index.html`만 배포하면 됩니다. 공개 서버 배포는 이 패키지에서 수행하지 않았습니다.

## 조작

- 휠 확대·축소, 드래그로 이동. 터치 기기에서는 핀치와 드래그.
- `+` 표시가 있는 노드 위에서 계속 확대하거나 더블클릭하면 내부 뷰로 이동합니다. 한 번 클릭하면 오른쪽 해설 패널을 엽니다.
- `의미적 확대` 설정을 끄면 기하학적 확대만 적용합니다. 상위 버튼 또는 충분한 축소로 상위 계층으로 복귀합니다. 이전/다음 버튼은 앱 내부 탐색 기록을 복원합니다.
- 연결선과 노드를 클릭하면 역할, 원문 라벨, 해당 해설서 발췌와 관련 뷰를 표시합니다. Tab/Enter로 선택하고 Shift+Enter로 내부 탐색할 수 있습니다.
- 배치 뷰에서 1·2·3·4·5·8노드 구성을 비교하고 개별 노드 및 구성 목록을 선택합니다.
- Dynamic 뷰는 순서별 화살표를 선택하거나 재생할 수 있습니다. 실시간 클러스터 시뮬레이션이 아니라 정해진 동작 순서를 재생합니다.
- `/`로 검색, `+/-`로 줌, `0`으로 화면 맞춤, Esc로 선택 해제. 제목의 별과 하단의 학습 완료로 진도를 기록합니다.
- 장애 실습은 3멤버 stacked etcd 과반수 모델이며, 실제 서버를 조작하지 않습니다.

## 자료와 구현

기존 아틀라스의 71개 SVG, 196개 고유 요소(여러 뷰에 나타나는 요소 281개), 275개 정적 관계, 20개 시나리오 및 156개 단계를 기반으로 합니다. 해설서의 71개 장별 원문과 24개 참고 자료를 재사용했습니다. 모든 정적 관계에는 원본 관계명과 방향, 연결된 양 끝의 설명 및 해당 원문 문맥이 표시됩니다. 중요 관계에 개별 한글 설명을 추가하고, 그 외 관계에는 유형별 설명과 원문을 함께 표시합니다. 모든 관계를 독립적으로 다시 저술하거나 실제 Kubernetes에서 검증한 것은 아닙니다.

계획했던 React Flow 대신 의존성 없는 인라인 SVG와 JavaScript를 사용했습니다. 기존 그림의 레이아웃을 유지하면서 의미적 줌과 개별 항목 선택을 구현하기 위한 선택입니다. `model.json`과 `guide.md`, `atlas-source.zip`은 원본 자료이며 `build.py`가 SVG에 클릭 가능한 식별자를 추가하고 HTML을 생성합니다.

```text
index.html           독립 실행용 정적 사이트
model.json           원본 구조화 모델
atlas-source.zip     원본 SVG 및 생성 소스
guide.md            해설서 원문
build.py             데이터 변환 및 단일 HTML 빌드
app.js               탐색, 해설, 재생 및 상태 관리
style.css            화면 스타일
template.html        화면 구조
data.json            변환된 데이터
test_browser.py      Chromium/Playwright 회귀 테스트
test-results.txt     검증 결과
```

다시 빌드하려면 Python 및 lxml이 필요합니다. `python build.py`로 생성합니다. 테스트에는 Python playwright와 Chromium이 필요합니다. `CHROMIUM` 환경변수로 실행 파일 경로를 지정할 수 있습니다. 실행 환경의 탐색 정책으로 file:// 및 localhost 직접 접속이 차단되어 테스트에서는 실제 HTML을 Chromium 문서에 주입하여 수행했습니다. 따라서 파일 URL을 직접 여는 방식과 저장소의 새로고침 간 지속성은 이 환경에서 검증하지 않았습니다.

## 이번 구현 범위와 남은 사항

지도형 줌, 노드/관계 선택, 전체 뷰, 동작 단계 재생, 3멤버 장애 모형, 검색, 북마크/진도, 딥링크, 모바일 대응을 구현했습니다. 정적 뷰의 원본 영문 명칭은 유지합니다. 자동 경로 탐색, 트래픽·Namespace 고급 필터, 컴포넌트별 개별 장애 모델 및 실제 서비스 운영 배포는 후속 기능입니다. 모든 원본 도식의 기술적 정확성을 새로 감사하지 않았습니다.


## Learning Atlas v2

- 10개 입문 학습 과정과 개념 확인 문제, 진행 상태 저장.
- 학습 지도(한글 역할과 그룹), 읽기 목록(모바일 기본), 원본 도식의 세 가지 표현 방식.
- 275개 정적 관계 및 156개 동작 단계의 ID별 한글 해설. 원본 71개 뷰와 196개 고유 요소를 그대로 유지.
- 배포 상태 변화, 요청·통신 경로, 구성 요소 장애 실습. 실제 클러스터 동작이 아닌 교육용 사례.
- 검색 우선순위, 선택 딥링크, 탐색 기록·뷰포트 보존 개선.

### 개발

`app.js`, `learning.js`, `style.css`, `learning.css`, `data.json`, `content/learning.json`, `content/relationships.json`에서 콘텐츠와 동작을 관리합니다. `python scripts/build_learning.py`로 HTML을 다시 생성합니다. `pip install playwright==1.51.0`, `python -m playwright install chromium`, `python tests/test_learning_atlas.py`로 브라우저 회귀 검사를 실행합니다. GitHub Actions에서도 동일 검사를 실행하도록 구성했습니다.

### 제한

학습 지도는 원본 그래프를 재배치한 개별 뷰이며, 하나의 연속 좌표계에서 모든 C4 레벨을 렌더링하는 지도 엔진은 아직 아닙니다. 읽기 목록은 복잡한 도식을 대신 읽을 수 있는 보조 표현입니다. 관계 설명은 원본 모델과 해설을 기반으로 작성했지만 외부 기술 전문가의 전수 검수는 수행하지 않았습니다. 고급 트래픽/Namespace 필터, 자동 경로 탐색, 동적 장애 전파, 전체 196개 요소의 심화 해설, 실제 학습자 평가 등은 후속 작업입니다.

## Atlas v3 — 콘텐츠 중심 개정

자동 입문 팝업, 별도 퀴즈/실습 메뉴, 중복 지도 모드를 제거했습니다. 기존 71개 뷰를 단일 캔버스에서 탐색하며 196개 요소별 설명과 431개 관계의 한국어 라벨·의미 유형을 표시합니다. DEP-09는 인스턴스별 선택과 대표 통신 경로를 제공하며 DYN에는 상태 정보를 통합했습니다. 기존 원본 SVG와 v2 콘텐츠는 데이터/소스 이력에 유지합니다. `python scripts/build_learning.py`로 독립 실행형 index.html을 재생성합니다. 기술 내용의 독립 전수 검수와 실제 학습자 실험은 별도 필요합니다.

## Experimental Atlas — GNB comparison

The default classic tab preserves v3 and all 71 original views. The experimental tab (`?atlas=experimental`) shares the same element and relationship data, provides a single continuous coordinate space with expandable logical and eight-node deployment regions, embeds all 15 existing C3 graphs, and plays all 20 existing scenarios. Its moving dot represents a conceptual exchange rather than a packet capture or exact physical route. Some participants do not have a separate map anchor; their explanations remain available. The original 71 diagrams remain the reference for full detail. Both tabs retain their in-session view state; direct experimental URLs choose the tab but do not persist the experimental camera. No independent technical or learner usability audit is implied.

## Reference deployment context

Classic C1-01, C1-02, SL-01 and C2-06 now illustrate one on-premises reference deployment: external DNS, edge firewall, service/API LBs, Kubernetes-hosted Gateway and application workloads, internal PostgreSQL, and optionally external persistent-volume storage. External DB remains an alternative in DEP-11. C1 views combine context with explicit deployment location; diagram IDs are retained, but relation indices in the four redrawn views follow the new graph. The experimental rendering engine is unchanged; it consumes shared updated content. DYN-10 explicitly omits the external firewall to retain the existing scenario structure.

### Public build: classic only

The experimental implementation and its regression tests are preserved. The default `python scripts/build_learning.py` omits its UI and assets, so the published index has no version-switching tabs and only shows the classic Atlas. Use `python scripts/build_learning.py --experimental` for local comparison, then rebuild without the flag before publishing. CI tests both configurations.

## External network ingress patterns

Default reference: public DNS → firewall DNAT → external L4 load balancer → Worker NodePort → Gateway Pod. No MetalLB in the baseline. DEP-13–17 compare the baseline, MetalLB L2, MetalLB BGP, cloud L4 (AWS NLB instance/IP targets), and cloud L7 (AWS ALB IP target, without a required internal proxy). DEP-12 and DYN-10 now show concrete addresses and forwarding steps. DNS is not on the customer data path. All addresses and names are illustrative; cloud Pod addressing is provider-specific. Existing classic deployment and experiments are retained, with the experimental build still opt-in. DYN-10 step indices changed because previously omitted hops are now explicit.

## Content consolidation

74 primary diagrams (76 retained in data). SL-01 is consolidated into C1-01 (CI/CD, monitoring, storage and backup retained); AUX-13 is consolidated into DYN-13 (old/new replica example in the overview and existing state strip). The two original diagrams remain available by explicit hash URL; they are omitted from navigation and search. C1-01 uses the landscape layout; edge index 11 changed from IdP to CI, with IdP in C2-07. All 76 overview chapters and 220 element explanations were rewritten around role, mechanism and distinction. Selected diagnostic checks retained. The published build still excludes the experimental renderer. No independent line-by-line technical audit or live cluster test is implied.

</details>

### C4 도식 렌더러

학습 화면의 시스템 맥락(`SYS`), 실행 단위(`C2-*`), 내부 기능(`C3-*`), 동작 시퀀스(`DYN-*`)는 React와 TypeScript로 작성한 SVG 컴포넌트를 공유합니다. L4는 이 교재에서 코드 대신 실행 순서를 보여주는 단계입니다. 도식의 관계 번호는 연결 선택 목록과 대응하며, 시퀀스의 번호만 시간 순서를 뜻합니다. 캔버스 폭이 520px 미만이면 L2·L3에서 두 대상의 관계를 먼저 표시합니다. 위쪽 선택 목록에서 전체 지도를 볼 수 있습니다.

- `engine/layout.ts`에서 실행 단위와 내부 기능의 위치를 지정합니다. 연결선은 기존 데이터의 출발점과 도착점을 따라 도형 사이로 배치합니다.
- `engine/index.tsx`는 선택, 상황, 재생 단계와 모션 설정을 받아 도식을 그립니다. 기존 배치도, 보충 자료, 실습 화면은 각자의 렌더러를 유지합니다.
- 엔진 소스를 변경한 경우 Node.js 환경에서 `cd engine && npm ci && npm run build`를 실행하고 `atlas-c4.js`도 함께 커밋합니다. 저장소 루트에서 `python scripts/build_learning.py`를 실행하면 번들과 라이선스를 포함한 오프라인 HTML이 생성됩니다. 일반 교재 빌드에는 Node.js나 CDN 연결이 필요하지 않습니다.

### 참조 도식 관리

본문 57장과 참조 도식의 수는 다릅니다. 기존 주소로 접근하는 보충 자료까지 포함해 그래프 62개, 시퀀스 20개, 배치도 11개가 있습니다. 개념 지도 10개는 일반 화면과 좁은 화면에서 각각 생성합니다.

- 그래프의 행과 열, 짧은 설명, 8노드 인스턴스는 `content/diagram-layouts.json`에서 관리합니다. 점 하나는 빈 칸입니다.
- 번호를 선택하면 해당 관계와 양 끝 요소를 확인할 수 있습니다. 시퀀스는 현재 단계의 참여자와 방향을 강조합니다.
- 도식 데이터를 수정하면 다음 순서로 다시 생성하고 검증합니다. 마지막 명령은 개별 SVG 압축 파일과 오프라인 검수 화면을 지정한 폴더에 저장합니다.

```sh
python scripts/redraw.py --write
python scripts/build_learning.py
python tests/test_drawings.py
python scripts/export_drawings.py ../drawings
```
