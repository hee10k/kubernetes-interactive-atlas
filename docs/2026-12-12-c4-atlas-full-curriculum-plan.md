# Kubernetes Interactive Atlas | 8부 학습 과정과 C4 전 화면 통합 계획

2026-12-12 · 기준 [57c43f6](https://github.com/hee10k/kubernetes-interactive-atlas/tree/57c43f6) · 설계 제안 · 구현 전

## 개정 범위와 우선순위

**8부 목차가 학습 순서를 정하고, C4가 각 장에서 무엇을 펼쳐 볼지 정한다.** 학습자는 일반 서버에서 시작해 컨테이너와 클러스터를 이해하고, 쇼핑몰을 배포하고, 연결하고, 운영하다가 장애를 진단한다. 과정 중 언제든 선택한 프로그램의 내부와 실제 동작을 살펴본 뒤 읽던 장으로 돌아간다.

[58장 원본](https://github.com/hee10k/kubernetes-interactive-atlas/tree/4ea26f4)과 [68장 개편본](https://github.com/hee10k/kubernetes-interactive-atlas/tree/1596de5)의 빌드 결과를 대조했다. 후자에서 ABS 10개를 제외한 ID 순서가 원본 58장과 정확히 일치한다. 따라서 68장 개편본을 순서 기준으로 삼는다. 기존 [C4 계획](2026-12-12-c4-atlas-redesign-plan.md)을 이 문서에 통합했고, 이 문서에서 정한 목차와 이동 규칙을 우선한다.

- **8부와 58개 본문**은 왼쪽 기본 목차다. 기존 도입 10개는 해당 장의 질문·관점·상황으로 통합한다. 68개 주소를 보존하되 같은 그림을 다시 읽어야 다음 장으로 갈 수 있는 구조는 없앤다.
- **16개 주제**는 검색과 바로가기에 사용한다. 예전 주제별 네 화면은 공통 모델의 적절한 위치로 연결한다. 주제 목록과 기존 자료실이 교과 순서를 대신하지 않는다.
- **공식 문서와 실습**은 매 장에 연결한다. 자료실에만 근거를 남기거나 장마다 개요 링크 하나로 대체하지 않는다. 기존 통합 명세 5절의 공식 목차 대조표와 6절의 CKA 역량별 증거를 이관 검수표로 유지한다.
- **적용 범위**는 첫 화면, 8부 본문, 요소·관계 해설, 시퀀스, 배포도, 객체 관계, 진단 표, 검색, 북마크, 실습과 복귀 화면까지다. 원본을 보관했다는 이유만으로 본문 이관을 완료 처리하지 않는다.

## 1. 설계 결정

첫 화면은 **Kubernetes 플랫폼 한 시스템의 컨텍스트 지도**다. 사용자가 플랫폼을 펼치면 시스템 안의 프로그램과 저장소가 보인다. 그중 하나를 선택하면 그 프로그램 내부를 볼 수 있다. 마지막에는 선택한 기능이 실제로 작동하는 과정을 추적한다. 모든 화면에서 ‘지금 어디를 보고 있는가’, ‘이 요소는 무엇을 책임지는가’, ‘어떤 관계를 통해 일하는가’를 그림만으로도 읽을 수 있어야 한다.

| 화면의 실제 탭 | 확대 대상 | 반드시 보여줄 정보 | 다른 화면에 둘 정보 |
|---|---|---|---|
| L1 시스템 컨텍스트 | 소프트웨어 시스템 하나 | 직접 사용하는 사람, 외부 시스템, 상호작용의 목적 | 데몬, 프로토콜 세부, 서버 수 |
| L2 컨테이너 | 선택한 시스템의 내부 | 독립 실행 애플리케이션과 데이터 저장소, 책임, 기술, 통신 방법 | 클래스, 물리 노드 수, API 리소스 목록 |
| L3 컴포넌트 | L2의 컨테이너 하나 | 내부 기능 단위와 책임, 내부 의존, 직접 연결된 외부 요소 | 다른 프로그램의 내부, 호출의 시간 순서 |
| L4 동작 상세 | 선택한 기능의 단일 시나리오 | 참여자, 순서, 변경 전후, 분기 조건과 확인 근거 | 소스 코드, 클래스도, 함수 목록, 전체 시스템 재설명 |

L1~L3는 C4의 구조적 확대 규칙을 따른다. C4에서 컨테이너는 애플리케이션 또는 데이터 저장소다. Kubernetes의 컨테이너, Pod, Node와 일대일 대응하지 않는다. L4는 Atlas의 확장이다. 공식 C4의 Code 뷰는 생략하고 보조 동적 뷰와 시퀀스·상태·패킷 도식을 해당 위치에 연결한다. C4의 표준 4단계라는 설명은 쓰지 않는다.

## 2. 현재 화면에서 바꿀 것

| 기준 버전에서 확인한 문제 | 변경 결정 |
|---|---|
| `content/topics.json`의 16개 주제마다 네 단계가 별도 그림이고 `scripts/build_learning.py`가 3개 노드, 2개 연결, 3개 관찰을 강제한다. | 주제는 공통 구조를 찾아가는 색인으로 유지한다. 노드 수 조건을 제거하고 소속과 관계를 검증한다. |
| `atlas-topics.js`의 diagram은 같은 좌표에 원과 사각형을 바꾸고 timeline은 세 줄을 차례로 나열한다. | 시스템과 컨테이너의 포함 영역, 직접 의존, 다대일 연결을 표현한다. L4에서만 시간축과 재생을 사용한다. |
| 자료실의 기존 68개 도식과 학습 화면이 같은 대상을 중복 설명한다. 실제 내부를 다룬 C3 도식 13개가 보관 상태다. | 기존 도식에서 사실과 관계를 추출해 공통 모델로 통합한다. 구조적으로 정확한 내부 모델을 다시 노출한다. |
| 주제를 바꿔도 유사한 질문, 퀴즈, 다음 단계 안내가 캔버스 주변을 차지한다. | 제목을 ‘무엇의 어떤 구조인지’로 통일하고 선택한 요소의 책임과 근거를 우측에 표시한다. 퀴즈와 실습은 요청할 때만 연다. |

기존 계획서는 이력으로 유지한다. 이 개정안에서는 68장 노출, 16×4장 제작, 전 도식 상시 모션, 모든 주제에 네 단계를 강제하는 조건을 종료한다. 기존 해시, 실습 28개, 북마크, 진도, 오프라인 단일 HTML, 숨겨진 실험판은 보존한다.

## 3. 전체 화면 구성

### 데스크톱

- **상단**에는 제품명, 통합 검색, 실습과 테마만 둔다. 바로 아래 한 줄에 현재 경로와 네 단계 탭을 둔다. 예를 들어 ‘Kubernetes 플랫폼 › kube-scheduler › 후보 필터링 › CPU 부족’을 표시한다. 별도 상위 버튼과 중복 경로 표기는 합친다.
- **왼쪽 학습 목차**는 기본 232px이며 접을 수 있다. 현재 부와 장을 표시한다. ‘구조 탐색’을 선택하면 같은 자리에 플랫폼과 쇼핑몰의 C4 트리가 열린다. 목차로 돌아오면 스크롤과 열림 상태를 복원한다. 주제 검색 결과에는 실제 목적지 경로를 표시한다. 실습 순서와 도식 번호는 트리에서 뺀다.
- **중앙**은 한 장의 확대 가능한 SVG다. 제목은 ‘컨테이너 구조 | Kubernetes 플랫폼’처럼 범위와 유형을 명시한다. 캔버스 상단에 한 문장으로 관점을 설명한다. 범례와 화면 맞춤은 관계선을 가리지 않는 전용 여백에 배치한다.
- **오른쪽 해설**은 기본 320px이다. 미선택 시 범위·핵심 관계·환경 가정을, 선택 시 이름·유형·책임·입출력·관련 근거를 표시한다. 간선 선택 시 주체, 대상, 목적, 전달 정보, 프로토콜을 보여준다. 설명에 나온 이름을 누르면 그림에서 강조한다.
- **하단**에는 이전 장·현재 부와 장·다음 장을 둔다. L4에서만 그림 내부의 별도 줄에 이전 단계·다음 단계, 재생·정지, 실패 조건을 제공한다. L1~L3는 정지된 구조를 유지한다. L2의 배포 위치와 L3의 API 객체 관계는 별도 보조 보기로 연다. 원래 위치로 복귀할 수 있어야 한다.

### 좁은 화면

1024px에서는 왼쪽 트리를 먼저 접는다. 720px 이하에서는 경로와 단계 탭을 남기고 탐색과 해설을 각각 서랍으로 연다. 320px에서도 단계명은 ‘시스템·컨테이너·컴포넌트·동작’으로 읽힌다. 전체 맞춤과 선택 영역 맞춤을 구분한다. 작은 화면에서 구조를 일렬 카드로 재배열하지 않는다. 노드·관계 목록도 제공하고 시퀀스의 가로 이동은 그림 내부에서만 허용한다.

### 시각 규칙

| 요소 | 표현 |
|---|---|
| 사람과 외부 시스템 | 사람은 간결한 인물 기호, 외부 시스템은 중성 회색 사각형. 유형을 글자로 병기 |
| 중심 시스템과 내부 요소 | 중심 시스템은 진한 남색, 내부 애플리케이션은 옅은 청색 사각형, 저장소는 원통. 선택만 청록 외곽선으로 강조 |
| 범위 | 상위 요소를 펼칠 때 같은 이름과 유형을 가진 점선 영역으로 바꾼다. 외부 요소는 영역 밖에 유지 |
| 요소 내부 | 이름, 유형·기술, 책임 한 줄 순서. 제품 로고와 장식 아이콘은 생략 |
| 관계 | 단방향 화살표에 ‘배정 결과를 기록한다’처럼 목적을 쓴다. L2 이상에서는 시스템 간 통신 기술도 적는다. 왕복의 순서는 L4에서 표현 |
| 가독성 | 100%에서 제목 16px 이상, 본문·선 라벨 14px 이상을 목표로 한다. 한글 줄바꿈과 실제 경계 상자를 검사한다. 관계가 복잡하면 같은 모델의 관심사별 보기를 제공한다. |
| 상호작용 | 한 번 선택하면 강조와 해설, 명시적 ‘내부 보기’ 또는 Enter로 확대. 휠과 핀치는 배율만 변경한다. 자동 이동과 무의미한 신호 애니메이션을 제거한다. |

System Pattern Atlas에서 참고한 결정적 단계 재생은 L4의 원인 추적에 적용한다. UI Pattern Atlas에서 참고한 상태 대비는 정상·실패 조건 전환에 적용한다. 카드 갤러리와 반복 재생은 홈에 두지 않는다.

## 4. 첫 구현의 기준 화면 네 장

**공통 시나리오**는 쇼핑몰 운영자가 주문 앱 배포를 요청했을 때 실행 노드가 결정되는 과정이다. 아래는 구현할 모델의 검토용 도식이다. 최종 SVG에서는 각 상자 안에 유형과 책임을 표시한다.

### L1 · Kubernetes 플랫폼의 시스템 컨텍스트

```mermaid
flowchart TB
  op["운영자 · 사람"] -->|"쇼핑몰 앱의 배포와 운영을 요청한다"| k["Kubernetes 플랫폼 · 시스템"]
  k -->|"이미지를 가져온다"| reg["이미지 저장소 · 외부 시스템"]
  k -->|"앱을 배치하고 실행 상태를 관리한다"| mall["쇼핑몰 · 별도 소프트웨어 시스템"]
  mall -->|"내부 서비스 이름을 조회한다"| k
```

**화면 설명**　운영자는 어떤 앱을 실행할지 정한다. Kubernetes는 앱을 배치하고 상태를 관리한다. 상품과 주문 처리는 쇼핑몰이 담당한다.

이 예에서는 클러스터 DNS를 플랫폼 서비스에 포함한다. 쇼핑몰은 같은 클러스터에서 실행되지만 별도의 업무 시스템이다. 고객은 쇼핑몰을 사용하므로 쇼핑몰 컨텍스트에서 표시한다. 외부 DNS 조회, 방화벽, 외부 LB, 내부 DB의 물리 위치는 진입 시퀀스와 배포 보기에서 확인한다.

### L2 · Kubernetes 플랫폼의 컨테이너 구조

```mermaid
flowchart TB
  op["운영자 · kubectl 사용"] -->|"배포를 선언한다 · HTTPS"| api
  subgraph platform["Kubernetes 플랫폼 · 시스템"]
    api["kube-apiserver · API 요청 처리"] -->|"객체 상태를 읽고 쓴다 · gRPC"| db[("etcd · 상태 저장소")]
    cm["kube-controller-manager · 목표 조정"] -->|"목표를 관찰하고 Pod를 생성한다 · HTTPS"| api
    sch["kube-scheduler · 배치 결정"] -->|"미배정 Pod를 관찰하고 배정을 기록한다 · HTTPS"| api
    kl["kubelet · 노드 실행 관리"] -->|"배정을 관찰하고 상태를 보고한다 · HTTPS"| api
    kl -->|"실행을 요청한다 · CRI gRPC"| rt["containerd · 컨테이너 실행"]
  end
  rt -->|"이미지를 가져온다 · HTTPS"| reg["이미지 저장소"]
```

**화면 설명**　컨트롤러, 스케줄러, kubelet은 API 서버를 통해 상태를 공유한다. 스케줄러는 실행할 노드를 정하고 각 노드의 kubelet이 배정 결과를 확인한다.

위 그림은 배포 제어에 초점을 둔 보기다. 기본 L2 전체 보기에는 선택한 환경의 DNS, 네트워크, 저장소 관련 프로그램도 표시한다. 제어·네트워크·스토리지 필터는 같은 프로그램의 위치와 ID를 유지한다. Deployment, Service, PVC 등은 API 리소스이며 프로그램 상자로 만들지 않는다.

### L3 · kube-scheduler 내부 컴포넌트

```mermaid
flowchart TB
  api["kube-apiserver · 외부 컨테이너"]
  subgraph scheduler["kube-scheduler · 컨테이너"]
    obs["상태 관찰부"] -->|"배정 대상을 등록한다"| q["스케줄링 큐"]
    obs -->|"노드와 Pod 상태를 갱신한다"| cache["스케줄러 캐시"]
    cycle["스케줄링 주기 제어부"] -->|"처리할 Pod를 꺼낸다"| q
    cycle -->|"후보 상태를 읽는다"| cache
    cycle -->|"실행 가능 여부를 검사한다"| filter["필터 플러그인"]
    cycle -->|"가능한 노드를 평가한다"| score["점수 플러그인"]
    cycle -->|"선택한 노드를 넘긴다"| bind["바인딩 처리부"]
  end
  obs -->|"목록을 조회하고 변경을 구독한다 · HTTPS"| api
  bind -->|"배정을 기록한다 · HTTPS"| api
```

**화면 설명**　스케줄러는 배정 대상과 노드 상태를 별도로 관리한다. 필터가 실행 가능한 후보를 남기고 점수 플러그인이 후보의 선호도를 평가한다. 후보가 하나라면 점수 계산을 생략할 수 있다.

이 그림은 기능 책임을 기준으로 단순화했다. 플러그인은 별도 데몬이 아니다. 전체 확장 지점과 재시도 조건은 관련 동작에서 공개한다. kubelet과 etcd의 내부는 이 범위에 넣지 않는다.

### L4 · CPU 요청량으로 후보를 거르는 과정

```mermaid
sequenceDiagram
  participant Q as 스케줄링 큐
  participant S as 주기 제어부
  participant F as 필터
  participant B as 바인딩 처리부
  participant A as API 서버
  S->>Q: 다음 미배정 Pod 조회
  Q-->>S: orders, CPU 요청 500m
  S->>F: 캐시 기준 A와 B의 CPU 여유 검사
  alt A 400m, B 800m, 후속 검사 통과
    F-->>S: A 제외, B만 적합
    S->>B: B 선택 결과 전달
    B->>A: Pod의 노드 배정 요청
    A-->>B: 배정 기록 성공
  else A 400m, B 300m, 선점으로도 해결 불가
    F-->>S: 적합한 후보 없음
    S->>Q: 미배정 유지, 재시도 대기
  end
```

**화면 설명**　500m는 CPU 반 개 분량이다. 기존 요청량을 뺀 여유가 400m인 A는 제외된다. B에 배정하면 요청량 기준 여유가 300m 남는다. 배정 성공과 컨테이너 시작은 별도로 확인한다.

정상과 실패는 입력값만 바꿔 각각 다시 계산한다. 정상에서는 Pod의 노드 이름, 실패에서는 미배정 상태와 FailedScheduling 이벤트를 나란히 보여준다. Pending만으로 CPU 부족을 단정하지 않는다. 이 예는 다른 자원·배치 제약과 추가 플러그인을 생략한 모델이다.

## 5. 탐색 계약과 중복 제거

1. 첫 진입은 1부 도입 ABS-00이며 플랫폼 L1을 배경으로 연다. 주문 앱 세 개 중 하나가 사라지는 질문은 옆에 둔다. ‘과정 보기’에서만 교체 과정을 추적하고 ‘학습 시작’은 DEP-01로 이어진다. C1-01에서 같은 컨텍스트를 다시 열 때는 쇼핑몰과 플랫폼의 책임을 대조한다. L1에서 시스템을 선택해 L2로 들어가고, L2에서 프로그램을 고르면 L3가 열린다. L3에서 기능과 시나리오를 선택해 L4로 들어간다.
2. L3나 L4를 바로 누를 때 대상이 정해져 있으면 해당 경로를 사용한다. 후보가 여러 개면 캔버스 옆에 선택 가능한 대상만 펼친다. 첫 항목이나 같은 권역의 최근 방문 화면으로 임의 이동하지 않는다.
3. 검색에서 ‘내부 DNS’를 선택하면 플랫폼 › CoreDNS › Kubernetes 플러그인 › 일반 Service 이름 조회 경로를 설정한다. 같은 경로에서 L4 → L1 → L4는 정확히 복귀한다. L1은 공통 컨텍스트이며 DNS 전용 첫 장은 만들지 않는다.
4. 상위로 올라갈 때 펼쳤던 대상을 강조하고 배율을 복원한다. 다른 형제 요소를 선택하면 이전 하위 선택을 비운다. 브라우저 뒤로 가기는 방문 기록을 복원한다.
5. 최종 화면 하나에 정식 URL 하나를 부여한다. 예시 주소는 `#system/k8s/container/scheduler/component/filter/scenario/cpu-fit`이다. 기존 `#C3-05`, `#DYN-05`, `#learn-schedule-4`는 해당 범위로 연결한다. 선택 노드·단계까지 변환할 수 없으면 원본을 열고 새 경로를 명시한다.
6. 내부 근거가 부족한 저장소나 외부 시스템에는 L3를 억지로 만들지 않는다. L4가 여러 프로그램에 걸치면 L2에서 ‘협업 과정’을 직접 열고 닫을 때 출발점으로 돌아간다.

### 학습 위치와 구조 위치의 분리

- 학습 위치에는 부, 본문 ID, 최근 실습을 저장한다. 구조 위치에는 시스템, 프로그램, 컴포넌트, 시나리오, 관찰 단계를 저장한다. 보조 보기에는 객체·배포·진단 중 한 종류와 복귀 위치를 저장한다.
- ‘다음 장’은 목차만 따라간다. ‘내부 보기’는 구조만 확대한다. ‘다음 단계’는 시퀀스만 한 단계 진행한다. 확대해 읽는 동안 본문 진도를 임의로 완료하지 않는다.
- 예를 들어 4부 DYN-08에서 L3를 누르면 CoreDNS 내부, L2는 플랫폼 네트워크 구성, L1은 플랫폼 컨텍스트다. L4 복귀 시 기존 DNS 질의 단계가 유지된다. ‘다음 장’을 눌러야 DYN-09의 목적지 변환으로 넘어간다.
- 2부 DYN-04 뒤의 순차 본문은 원래대로 DYN-06이다. 중간에 필요한 배정 과정은 3부 DYN-05를 인용한 한 줄과 ‘배정 과정 보기’로 연결한다. 미리 본 뒤에는 2부로 복귀한다. 기술적 사건 순서와 교재에서 자세히 소개하는 순서를 구별한다.
- AUX-07에서는 PVC와 PV의 계약 관계를 유지한다. ‘실제 처리 프로그램’은 C2-05를 열고 ‘마운트 과정’은 DYN-12를 연다. 객체를 L3 컴포넌트로 승격하지 않는다.
- CKA 실습에서 구조를 열면 진행하던 문제, 입력, 모의 실행 결과와 힌트 상태를 유지한다. 검색·공유 주소 진입 시 해당 장을 목차에 표시하되 진행 중인 실습을 덮어쓰지 않는다.

### 16개 주제의 이관 기준

주제는 검색어와 추천 경로다. 아래 행 하나가 별도 지도 한 세트를 뜻하지 않는다.

| 기존 주제 | 주된 구조 또는 보조 보기 | 동작 상세 |
|---|---|---|
| 쿠버네티스의 역할 | 플랫폼 컨텍스트와 컨테이너 전체 | 한 번의 배포에 참여하는 프로그램 |
| 선언과 상태 조정 | controller-manager 내부 ReplicaSet 제어 | Pod 삭제 후 목표 수 회복 |
| 버전 교체 | 같은 프로그램의 Deployment 제어 | 신규 버전 준비 실패와 진행 정체 |
| 앱 실행과 재시작 | kubelet 내부 Pod 실행 관리 | 같은 UID 안에서 재시작과 대기 |
| 자원과 노드 배치 | kube-scheduler 필터와 점수 | CPU 부족, 후보 선택 |
| 설정과 비밀 값 | kubelet의 설정 전달과 객체 참조 | 환경 변수와 파일 갱신 시점 비교 |
| 내부 DNS 조회 | CoreDNS의 캐시와 Kubernetes 플러그인 | 질의, 응답, 이름 오류 |
| 서비스와 요청 전달 | kube-proxy와 서비스 전달 규칙 | ClusterIP에서 실제 목적지까지의 주소 변환 |
| 외부 HTTPS 진입 | 진입 프록시와 Gateway 컨트롤러 분리 | 주소 조회, TLS 종료, 백엔드 선택 |
| 노드 간 통신과 격리 | 선택한 CNI 구현과 노드 배포 보기 | 패킷 캡슐화와 정책 차단 |
| 데이터 보존 | CSI 제어·노드 프로그램과 볼륨 참조 | 요청, 공급, 연결, 마운트 |
| API 접근 제어 | API 서버의 인증·인가·승인 처리 | 수정 요청의 허용과 거부 |
| 클러스터 구성과 가용성 | etcd와 별도 배포 보기 | 과반 유지, 과반 상실과 복구 조건 |
| 부하와 자동 확장 | HPA 제어와 메트릭 공급원 | 관찰값에서 목표 복제 수 계산 |
| 노드 점검과 장애 대응 | 축출 API와 노드 상태 관리 | 계획된 점검과 응답 상실 구분 |
| 증상에서 원인 찾기 | 증거에 따라 관련 구조로 이동하는 진단 색인 | 배정 전 대기와 이미지 가져오기 실패 비교 |

### 원본 처리

| 원본 | 처리 |
|---|---|
| ABS 10개 | 핵심 설명, 비교 조건, 점검 질문만 관련 구조에 흡수한다. 동일한 개요 반복을 제거한다. |
| C1 1개, C2 6개, C3 2개 | 소속을 검수해 정식 시스템·프로그램·컴포넌트 모델로 재작성한다. C2의 부분도는 같은 시스템의 필터로 통합한다. |
| DYN 19개 | 참여자를 모델 ID에 연결한다. 시간 순서가 핵심인 경우에만 시퀀스를 쓴다. |
| DEP 5개, AUX 25개 | 물리 배치, 객체 참조, 정책 비교, 진단 표로 분류한다. 기본 확대 단계에 끼워 넣지 않는다. |
| 보관 35개 | C3 13개를 우선 검수한다. 구현별 조건이 부정확하거나 단순 중복인 장은 원본 링크만 보존한다. |

다이어그램마다 원본 ID, 주체, 상위 범위, 핵심 관계, 학습 질문, 근거, 유지·통합·수정·보관 판정과 목적지를 기록한다. 같은 범위와 관계에서 설명만 다른 경우 한 화면으로 합친다. 다른 시나리오가 같은 구조를 사용하면 관계와 상태만 바꾼다. 최종 장수는 이 검수 결과로 결정한다.

## 6. 전 과정 구현 순서와 완료 조건

| 순서 | 작업 | 통과 기준 |
|---|---|---|
| 1. 모델 확정 | 기존 103개 도식과 64개 학습 주소를 대조하고 시스템 범위, 소유자, 프로그램, 관계, 구현 가정을 정의 | 모든 기존 주소에 목적지 또는 명시적 보관 사유가 있다. 하나의 구성 요소에 하나의 소속 컨테이너가 있다. |
| 2. 대표 화면 검증 | 4절의 스케줄러 경로와 다른 성격의 CoreDNS 경로부터 구현 | 두 경로가 L1·L2를 공유하며 L3부터 분기한다. 전환 시 서로 섞이지 않는다. 신규 학습자가 배정 주체와 실제 실행 주체를 구별한다. |
| 3. 전체 이관 | 1~3부 배포와 배치, 4~6부 요청·저장·권한, 7~8부 운영·복구 순으로 본문과 실습을 함께 이관 | 모든 프로그램의 외부 의존과 시나리오 참여자를 추적할 수 있다. 기존 3요소 고정 화면이 기본 경로에 남지 않는다. |
| 4. 검증과 전환 | 데스크톱·모바일·다크 모드·키보드·오프라인 빌드 검수 후 기본 진입점 변경 | 아래 자동·수동 검수 통과 후 배포한다. 실패 시 이전 빌드로 복귀하고 저장된 진도는 보존한다. |

### 파일별 작업 범위

- 신규 `content/architecture.json`은 사람·시스템·컨테이너·컴포넌트의 ID, 유형, 소속, 역할, 기술, 관계와 근거를 정의한다. API 리소스, 네트워크 주소, 배포 인스턴스는 별도 유형이다.
- 신규 `content/scenarios.json`은 시작점, 참여자, 전제, 순서, 분기, 관찰값을 정의한다. `content/topics.json`은 주제와 경로의 색인으로 축소한다. 기존 데이터와 SVG는 이관 검증용으로 유지한다.
- `scripts/build_learning.py`는 크기 고정 검사를 소속·참조·중복·순환·정식 경로 검사로 교체한다. Python 표준 라이브러리와 단일 오프라인 HTML 빌드를 유지한다.
- `atlas-topics.js`의 고정 좌표와 세 줄 타임라인을 구조 뷰와 동작 뷰 렌더러로 분리한다. `app.js`, `atlas-v3.js`, `atlas-learning.js`의 단계·검색·히스토리는 같은 경로 해석기를 사용한다.
- `template.html`과 `atlas-learning.css`에서 캔버스, 트리, 인스펙터, 범례, 보조 보기의 영역을 재편한다. 실험판을 공개 탐색에 추가하지 않는다.

### 출시 검수

- **구조**　L1에 내부 데몬이 없고 L2에 API 객체를 실행 프로그램으로 그린 사례가 없다. L3의 내부 요소는 모두 같은 컨테이너에 속한다. L4의 참여자는 구조 모델 또는 명시된 외부 참여자로 해석된다.
- **정확성**　Service DNS 응답과 실제 연결, 배정과 실행, 컨트롤러와 요청 처리 프록시를 각각 구분한다. 클라우드·온프레미스 차이와 구현 예시를 표시한다.
- **표현**　1440×900, 1024×768, 390×844, 320×640에서 한글 잘림, 라벨 겹침, 무관한 노드 관통, 도구막대 가림, 문서 가로 넘침을 확인한다. 색을 제거해도 범위와 방향이 구분되어야 한다.
- **회귀**　기존 테스트의 세 노드 강제 검사를 제거하고 가변 요소 수, 단일 소속, 정상·실패 분기, 키보드 이동, 직접 링크, 뒤로 가기, 28개 실습, 실험판 숨김과 재현 빌드를 검사한다.
- **학습 검증 제안**　입문자 5명에게 ‘노드를 고르는 프로그램 찾기’, ‘후보에서 제외된 이유 설명하기’, ‘DNS 조회 후 연결이 실패할 수 있는 이유 말하기’를 요청한다. 각 과제를 도움 없이 4명 이상 해결하는 것을 초기 목표로 삼는다. 미달하면 이동과 설명 중 어디서 막혔는지 기록해 수정한다. 아직 수행하지 않은 평가다.

### 전체 전환의 출시 조건

기존 58개 본문, 10개 도입, 35개 보관 도식, 64개 주제 주소의 처리 결과가 모두 있어야 한다. 각 부의 첫 본문과 마지막 본문, 부 사이의 경계 7곳, 실습 28개에서 지도 왕복을 검사한다. 4개 크기에서 목차를 처음부터 끝까지 순회하며 반복되는 설명, 잘못된 상위 범위, 글자 겹침, 공식 문서 누락을 기록한다. 대표 화면 두 장의 통과로 나머지 장을 승인하지 않는다.

## 7. 근거 문서

- C4 공식 모델의 [시스템 컨텍스트](https://c4model.com/diagrams/system-context), [컨테이너의 정의](https://c4model.com/abstractions/container), [컨테이너 다이어그램](https://c4model.com/diagrams/container), [컴포넌트](https://c4model.com/diagrams/component), [코드](https://c4model.com/diagrams/code)
- C4의 [동적 다이어그램](https://c4model.com/diagrams/dynamic), [배포 다이어그램](https://c4model.com/diagrams/deployment), [표기 지침](https://c4model.com/diagrams/notation)
- Kubernetes 공식 문서의 [클러스터 아키텍처](https://kubernetes.io/docs/concepts/architecture/), [스케줄링 프레임워크](https://kubernetes.io/docs/concepts/scheduling-eviction/scheduling-framework/), [스케줄러](https://kubernetes.io/docs/concepts/scheduling-eviction/kube-scheduler/), [서비스와 Pod DNS](https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/)
- 저장소의 [기존 통합 명세](kubernetes-atlas-integrated-spec.md), [이전 검수안](atlas-learning-plan-review.md), [단계 렌더러](../atlas-topics.js), [빌드 검사](../scripts/build_learning.py)

위 자료는 모델의 정의와 동작을 확인하는 근거다. 시스템 경계 선택, 화면 크기, 주제 통합 방식, L4 대체와 학습 평가 기준은 이 서비스에 제안하는 설계 결정이다.


## 8. 8부 전체 학습 지도

각 부의 도입은 해당 부 첫 화면에 통합한다. 처음에는 쇼핑몰의 한 장면과 핵심 질문을 보여 주고, 본문에서 구조와 동작을 설명하고, 끝에서는 같은 장면에서 조건 하나를 바꿔 학습자가 원인을 찾게 한다. 필수 팝업은 없다.

| 부 | 본문 수 | 장면과 가르칠 순서 | 다음 부로 가기 전에 확인할 능력 | 대표 공식 근거 |
|---|---:|---|---|---|
| 1. 입문·클러스터 구조 | 7 | 일반 서버의 프로세스·포트 → 컨테이너 → 1노드 → 플랫폼과 쇼핑몰 → 제어와 실행 | 같은 앱이 PC와 서버에서 다르게 동작할 때 설정과 실행 환경을 구분하고 실행 위치를 짚는다. | [클러스터 구조](https://kubernetes.io/docs/concepts/architecture/) |
| 2. 기본 객체·워크로드·배포 | 11 | 선언과 소속 → 복제 관리 → API 요청 → 생성·실행 → 재시작 → 버전 교체 | 같은 Pod의 재시작, 대체 Pod 생성, 새 버전 배포를 구분한다. | [Deployment](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) |
| 3. 설정·자원·스케줄링 | 5 | 환경별 설정 → 요청과 상한 → 후보 계산 → 배정 → 정책 | 남은 CPU 수치와 배치 조건을 보고 탈락 이유를 설명한다. | [스케줄링 프레임워크](https://kubernetes.io/docs/concepts/scheduling-eviction/scheduling-framework/) |
| 4. 서비스·네트워킹·DNS | 11 | 주소 종류 → 네트워크 프로그램 → Service와 준비 상태 → 이름 조회 → 전달 → 외부 진입과 격리 | 고객의 공개 DNS 조회와 Web Pod의 내부 조회를 분리하고, 연결이 막힌 지점을 찾는다. | [서비스 DNS](https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/) |
| 5. 스토리지 | 4 | 요청과 실제 공간 → CSI → 마운트 → 회수와 스냅샷 | DB Pod 교체 후 주문 기록이 남는 조건과 마운트 실패를 설명한다. | [영속 볼륨](https://kubernetes.io/docs/concepts/storage/persistent-volumes/) |
| 6. 보안·접근 제어 | 3 | API 서버 내부 → 계정과 역할 → 정책과 실행 격리 | 조회는 가능하나 수정이 거부된 이유를 권한·정책 증거로 구별한다. | [API 접근 제어](https://kubernetes.io/docs/concepts/security/controlling-access/) |
| 7. 운영·HA·확장 | 11 | 8노드 → 구축과 합류 → 과반과 복구 → 점검 → 관측과 확장 | 관리 기능 장애와 주문 앱 장애를 구분하고, 앱 수와 노드 수의 변경 주체를 말한다. | [HPA](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/) |
| 8. 장애 진단·복구 | 6 | 증거 수집 → 워커·제어 장애 → 대체와 종료 → 삭제 지연 | 마지막 정상 지점과 첫 실패 증거를 찾고 같은 요청으로 복구를 검증한다. | [Pod 진단](https://kubernetes.io/docs/tasks/debug/debug-application/debug-pods/) |

### 전 화면 공통 편집 규칙

| 화면 | 필수 구성 | 중복 방지 |
|---|---|---|
| 본문 | 핵심 질문, 도식, 한 문장 결론, 확인 가능한 증거, 공식 자료 | 앞 장에서 정의한 용어는 선택 시 짧게 복습 |
| 요소·선 해설 | 책임과 위치, 호출 주체와 대상, 실제 전달값, 실패 시 영향 | 동일한 요소는 공통 정의 하나에 장별 맥락만 추가 |
| L4 | 시작 조건, 단계별 상태 변화, 실패 분기, 마지막 관측 | 제어와 데이터 흐름이 다르면 별도 경로를 선택 |
| 배포·객체·정책 | 현재 범위, 환경 가정, 구조로 돌아갈 대상 | 1노드·8노드, 클라우드·온프레미스는 조건별 비교 |
| 실습·진단 | 선행 개념, 환경, 수행 목표, 성공 증거, 실패 시 확인 순서 | 관련 장을 다시 작성하지 않고 그 위치를 연다. |

## 9. 기존 자료의 근거 검수

기준 빌드의 참고 문헌은 99개다. 이 중 kubernetes.io가 72개이며 나머지는 C4, etcd, CoreDNS, CSI, 클라우드 사업자 등이다. 68개 도식의 refs에서 직접 참조하는 고유 ID는 83개다. 나머지 16개는 도식 외부나 보관 자료에서 사용될 수 있으므로 삭제 후보로 단정하지 않는다.

| 확인한 연결 | 계획에 반영할 수정 |
|---|---|
| AUX-02에는 API 개요 R13만 연결됨 | [Namespaces](https://kubernetes.io/docs/concepts/overview/working-with-objects/namespaces/) R75를 추가하고 같은 이름의 서로 다른 범위를 비교 |
| DYN-05에는 스케줄러 설정 R16만 연결됨 | 스케줄링 실행 단계의 근거로 R56 추가. 설정 항목과 실제 실행 순서를 구분 |
| DYN-08에는 CoreDNS 플러그인 R18과 네트워킹 개요 R06이 연결됨 | 서비스 DNS 공식 문서를 추가해 일반 Service와 헤드리스 Service의 응답을 비교 |
| AUX-27의 R89·R90은 관측과 진단의 종합 자료 | Pod 진단 공식 절차를 함께 연결해 Pending에서 배정 전후로 갈라지는 근거를 제시 |

공식 근거는 장 제목과 연결하는 데 그치지 않고 설명 문장·도식 관계·실습 판정에 연결한다. 출처 ID, 문서 절, 적용 버전, 확인일, 표준 동작 또는 구현 예시 여부를 기록한다. 기능별 활성화 조건, 클러스터 도메인, 네트워크 구현, 스토리지 드라이버를 명시한다. 아래 링크는 기준 빌드에서 추출한 기존 연결이다. 이번 검수에서 대표 공식 문서를 대조했으며 99개 원문의 모든 문장과 버전별 동작을 재검증한 것은 아니다.

## 10. 68개 원본의 순서와 화면별 이관표

순번은 1596de5의 실제 order 값이다. ‘도입’은 본문에 흡수한다. ‘보조’는 C4 지도에 연결된 전용 도식이다. 실습 표시는 기존 CKA 데이터의 연결을 따른다. 문헌 번호를 누르면 해당 원문이 열린다.

### 1. 입문 · 클러스터 구조

| 순서 | 원본과 주제 | 새 화면과 역할 | 실습 | 원본 근거 |
|---:|---|---|:---:|---|
| 1 | `ABS-00` 주문 API 세 개 중 하나가 멈추면? | 도입 · L1 플랫폼과 주문 앱 교체 질문 | · | [R02](https://kubernetes.io/docs/concepts/architecture/) [R14](https://kubernetes.io/docs/concepts/architecture/controller/) [R15](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) [R17](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/) [R42](https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/) [R12](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/) |
| 2 | `DEP-01` 일반 Linux 서버 한 대 | 보조 · Linux 서버의 프로세스와 수신 포트 | 실습 | [R02](https://kubernetes.io/docs/concepts/architecture/) [R49](https://kubernetes.io/docs/concepts/workloads/pods/) [R90](https://kubernetes.io/docs/tasks/debug/) |
| 3 | `DEP-02` 컨테이너 기반 서버 한 대 | 보조 · 같은 앱의 이미지와 실행 환경 비교 | · | [R96](https://kubernetes.io/docs/concepts/containers/) [R97](https://kubernetes.io/docs/setup/production-environment/container-runtimes/) [R05](https://github.com/containerd/containerd/blob/main/docs/cri/architecture.md) |
| 4 | `DEP-03` Kubernetes 1노드 · 제어와 실행 겸임 | 보조 · 한 노드에 공존하는 제어와 실행 | · | [R02](https://kubernetes.io/docs/concepts/architecture/) [R100](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/create-cluster-kubeadm/) [R20](https://kubernetes.io/docs/reference/setup-tools/kubeadm/implementation-details/) |
| 5 | `C1-01` 쿠버네티스와 쇼핑몰의 전체 구성 | L1 · 쇼핑몰과 플랫폼의 직접 관계 | · | [R01](https://c4model.com/diagrams) [R02](https://kubernetes.io/docs/concepts/architecture/) [R06](https://kubernetes.io/docs/concepts/services-networking/) [R25](https://c4model.com/diagrams/deployment) [R26](https://kubernetes.io/docs/concepts/services-networking/network-policies/) [R27](https://kubernetes.io/docs/concepts/services-networking/service/) [R28](https://kubernetes.io/docs/tasks/access-application-cluster/create-external-load-balancer/) |
| 6 | `ABS-01` 목표와 실제 상태를 맞추는 과정 | 도입 · 제어 평면의 목표와 관측값 대조 | · | [R02](https://kubernetes.io/docs/concepts/architecture/) [R13](https://kubernetes.io/docs/reference/using-api/api-concepts/) [R14](https://kubernetes.io/docs/concepts/architecture/controller/) [R15](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) |
| 7 | `ABS-02` 쇼핑몰을 움직이는 여덟 가지 기능 | 도입 · 8부 목차와 L2 프로그램 대응 강조 | · | [R02](https://kubernetes.io/docs/concepts/architecture/) [R06](https://kubernetes.io/docs/concepts/services-networking/) [R14](https://kubernetes.io/docs/concepts/architecture/controller/) [R89](https://kubernetes.io/docs/concepts/cluster-administration/observability/) |
| 8 | `C2-01` Kubernetes 실행 프로그램의 역할 | L2 · 플랫폼 전체 프로그램과 상태 저장소 | · | [R01](https://c4model.com/diagrams) [R02](https://kubernetes.io/docs/concepts/architecture/) [R03](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/) |
| 9 | `C2-02` Control Plane 프로그램의 협력 | L2 · API 서버를 중심으로 제어 프로그램 강조 | · | [R02](https://kubernetes.io/docs/concepts/architecture/) [R85](https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/) |
| 10 | `C2-03` Linux 노드와 컨테이너 실행 계층 | L2 · kubelet과 런타임 강조, L3 실행 관리 연결 | · | [R02](https://kubernetes.io/docs/concepts/architecture/) [R05](https://github.com/containerd/containerd/blob/main/docs/cri/architecture.md) [R46](https://github.com/containerd/containerd/blob/main/docs/runtime-v2.md) [R49](https://kubernetes.io/docs/concepts/workloads/pods/) [R50](https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/) |

### 2. 기본 객체 · 워크로드 · 배포

| 순서 | 원본과 주제 | 새 화면과 역할 | 실습 | 원본 근거 |
|---:|---|---|:---:|---|
| 11 | `ABS-03` 새 버전은 어떻게 이전 버전을 대체할까? | 도입 · 주문 앱 v1과 v2 교체 예측 | · | [R15](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) [R17](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/) [R58](https://kubernetes.io/docs/concepts/workloads/pods/probes/) |
| 12 | `AUX-01` Kubernetes API 객체의 구조 | 보조 · metadata, spec, status의 역할 | · | [R13](https://kubernetes.io/docs/reference/using-api/api-concepts/) [R101](https://kubernetes.io/docs/reference/kubectl/quick-reference/) |
| 13 | `AUX-02` Namespace와 클러스터 범위 | 보조 · 네임스페이스와 클러스터 범위 비교 | · | [R13](https://kubernetes.io/docs/reference/using-api/api-concepts/) |
| 14 | `AUX-03` Deployment·ReplicaSet·Pod의 관계 | 보조 · Deployment, ReplicaSet, Pod 소유 관계 | · | [R15](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) |
| 15 | `DYN-03` kubectl apply · 관리 API에 목표 등록 | L4 · 선언 요청과 저장, 권한 검사 연결 | 실습 | [R13](https://kubernetes.io/docs/reference/using-api/api-concepts/) [R39](https://kubernetes.io/docs/reference/access-authn-authz/authentication/) [R40](https://kubernetes.io/docs/reference/access-authn-authz/authorization/) [R41](https://kubernetes.io/docs/reference/access-authn-authz/admission-controllers/) |
| 16 | `DYN-04` 목표 복제 수에서 Pod 객체 생성까지 | L4 · 두 컨트롤러의 객체 생성과 배정 전 상태 | · | [R14](https://kubernetes.io/docs/concepts/architecture/controller/) [R15](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) |
| 17 | `DYN-06` Pod Sandbox와 컨테이너 시작 | L4 · 배정된 Pod의 실행 환경과 프로세스 생성 | · | [R05](https://github.com/containerd/containerd/blob/main/docs/cri/architecture.md) [R17](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/) [R08](https://docs.tigera.io/calico/latest/reference/architecture/overview) |
| 18 | `AUX-05` Pod Phase와 실행 상태 | 보조 · Pod phase와 Ready 조건 구분 | · | [R17](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/) |
| 19 | `AUX-06` 컨테이너 상태와 재시작 | L4 · 컨테이너 상태 전이와 재시도 | · | [R17](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/) |
| 20 | `AUX-16` Pod 내부 · Sandbox, Init, Sidecar, SecurityContext | 보조 · Pod 안에서 공유하는 네트워크와 볼륨 | 실습 | [R49](https://kubernetes.io/docs/concepts/workloads/pods/) [R65](https://kubernetes.io/docs/concepts/workloads/pods/init-containers/) [R66](https://kubernetes.io/docs/concepts/workloads/pods/sidecar-containers/) |
| 21 | `AUX-15` 워크로드 선택 · Deployment, StatefulSet, DaemonSet, Job, CronJob | 보조 · 상시 실행, 상태 유지, 일회 작업 선택 | 실습 | [R54](https://kubernetes.io/docs/concepts/workloads/controllers/statefulset/) [R15](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) [R62](https://kubernetes.io/docs/concepts/workloads/controllers/daemonset/) [R63](https://kubernetes.io/docs/concepts/workloads/controllers/job/) [R64](https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/) |
| 22 | `DYN-13` Rolling Update · 버전 교체와 복제 수 | L4 · 롤링 업데이트 중 준비 수 변화 | 실습 | [R15](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) [R17](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/) |

### 3. 설정 · 자원 · 스케줄링

| 순서 | 원본과 주제 | 새 화면과 역할 | 실습 | 원본 근거 |
|---:|---|---|:---:|---|
| 23 | `ABS-04` 왜 자원이 남아도 배정되지 않을까? | 도입 · 자원 사용률과 예약량의 차이 | · | [R50](https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/) [R52](https://kubernetes.io/docs/concepts/configuration/configmap/) [R53](https://kubernetes.io/docs/concepts/configuration/secret/) [R70](https://kubernetes.io/docs/concepts/scheduling-eviction/assign-pod-node/) [R71](https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/) |
| 24 | `AUX-17` ConfigMap과 Secret · 앱 설정 주입 | 보조 · 설정 참조와 전달 방식별 갱신 시점 | 실습 | [R52](https://kubernetes.io/docs/concepts/configuration/configmap/) [R53](https://kubernetes.io/docs/concepts/configuration/secret/) [R67](https://kubernetes.io/docs/tasks/administer-cluster/encrypt-data/) |
| 25 | `AUX-18` Request, Limit, QoS, Quota와 OOM | 보조 · 요청량, 상한, QoS 조건 비교 | 실습 | [R50](https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/) [R61](https://kubernetes.io/docs/concepts/workloads/pods/pod-qos/) [R68](https://kubernetes.io/docs/concepts/scheduling-eviction/node-pressure-eviction/) |
| 26 | `AUX-12` Scheduler 자원 계산 예시 | L3 · 스케줄러 자원 필터의 입력값과 계산 | · | [R16](https://kubernetes.io/docs/reference/scheduling/config/) [R50](https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/) [R61](https://kubernetes.io/docs/concepts/workloads/pods/pod-qos/) |
| 27 | `DYN-05` 미배정 Pod의 노드 선택 과정 | L4 · 필터, 점수, 바인딩 및 배정 실패 | · | [R16](https://kubernetes.io/docs/reference/scheduling/config/) |
| 28 | `AUX-20` 스케줄링 정책 · Affinity, Taint, PriorityClass | 보조 · 필수 제약과 선호 조건의 적용 결과 | 실습 | [R57](https://kubernetes.io/docs/concepts/scheduling-eviction/pod-priority-preemption/) [R70](https://kubernetes.io/docs/concepts/scheduling-eviction/assign-pod-node/) [R71](https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/) [R72](https://kubernetes.io/docs/concepts/scheduling-eviction/topology-spread-constraints/) |

### 4. 서비스 · 네트워킹 · DNS

| 순서 | 원본과 주제 | 새 화면과 역할 | 실습 | 원본 근거 |
|---:|---|---|:---:|---|
| 29 | `ABS-05` 이름은 풀리는데 왜 연결되지 않을까? | 도입 · 주소 조회 성공 후 연결 실패 예측 | · | [R06](https://kubernetes.io/docs/concepts/services-networking/) [R07](https://kubernetes.io/docs/reference/networking/virtual-ips/) [R26](https://kubernetes.io/docs/concepts/services-networking/network-policies/) [R42](https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/) [R69](https://kubernetes.io/docs/concepts/services-networking/ingress/) [R19](https://gateway-api.sigs.k8s.io/docs/concepts/api-overview/) |
| 30 | `AUX-09` Node IP·Pod IP·Service IP | 보조 · 노드, Pod, Service 주소의 역할 | · | [R06](https://kubernetes.io/docs/concepts/services-networking/) [R07](https://kubernetes.io/docs/reference/networking/virtual-ips/) |
| 31 | `C2-04` 네트워크 프로그램과 커널 데이터 경로 | L2 · DNS, 프록시, 네트워크 플러그인의 구분 | · | [R06](https://kubernetes.io/docs/concepts/services-networking/) [R07](https://kubernetes.io/docs/reference/networking/virtual-ips/) [R08](https://docs.tigera.io/calico/latest/reference/architecture/overview) [R26](https://kubernetes.io/docs/concepts/services-networking/network-policies/) [R51](https://docs.tigera.io/calico/latest/reference/cni-plugin/configuration) |
| 32 | `AUX-04` Service와 EndpointSlice의 연결 | 보조 · selector와 EndpointSlice의 관계 | 실습 | [R06](https://kubernetes.io/docs/concepts/services-networking/) [R42](https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/) [R27](https://kubernetes.io/docs/concepts/services-networking/service/) |
| 33 | `DYN-07` Readiness와 Service 대상 변경 | L4 · 준비 상태와 엔드포인트 조건 반영 | 실습 | [R17](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/) [R06](https://kubernetes.io/docs/concepts/services-networking/) [R42](https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/) |
| 34 | `DYN-08` Pod의 내부 DNS 이름 조회 | L4 · 내부 이름 질의와 응답, CoreDNS 내부 연결 | 실습 | [R18](https://coredns.io/plugins/kubernetes/) [R06](https://kubernetes.io/docs/concepts/services-networking/) |
| 35 | `DYN-09` ClusterIP에서 백엔드 Pod까지 | L4 · 가상 주소에서 실제 목적지로 변환 | · | [R06](https://kubernetes.io/docs/concepts/services-networking/) [R07](https://kubernetes.io/docs/reference/networking/virtual-ips/) |
| 36 | `AUX-19` Service 유형과 HTTP 외부 진입 | 보조 · Service 유형과 HTTP 라우팅 선택 | 실습 | [R27](https://kubernetes.io/docs/concepts/services-networking/service/) [R42](https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/) [R69](https://kubernetes.io/docs/concepts/services-networking/ingress/) [R19](https://gateway-api.sigs.k8s.io/docs/concepts/api-overview/) |
| 37 | `DEP-13` 외부 L4 LB와 NodePort의 전달 원리 | 보조 · 외부 LB와 NodePort의 배포 위치 | · | [R06](https://kubernetes.io/docs/concepts/services-networking/) [R07](https://kubernetes.io/docs/reference/networking/virtual-ips/) [R19](https://gateway-api.sigs.k8s.io/docs/concepts/api-overview/) [R27](https://kubernetes.io/docs/concepts/services-networking/service/) [R28](https://kubernetes.io/docs/tasks/access-application-cluster/create-external-load-balancer/) |
| 38 | `C3-13` Gateway Controller 내부 · 선언에서 프록시 설정까지 | L3 · Gateway 컨트롤러 내부와 프록시 설정 반영 | 실습 | [R19](https://gateway-api.sigs.k8s.io/docs/concepts/api-overview/) |
| 39 | `AUX-22` Namespace와 NetworkPolicy · 쇼핑몰 접근 범위 | 보조 · 출발지와 목적지의 정책 허용 조합 | 실습 | [R26](https://kubernetes.io/docs/concepts/services-networking/network-policies/) [R75](https://kubernetes.io/docs/concepts/overview/working-with-objects/namespaces/) [R76](https://kubernetes.io/docs/concepts/security/multi-tenancy/) |
| 40 | `DYN-11` 노드 간 Pod 패킷의 VXLAN 전달 | L4 · VXLAN 구현 예의 내부·외부 패킷 헤더 | · | [R08](https://docs.tigera.io/calico/latest/reference/architecture/overview) |

### 5. 스토리지

| 순서 | 원본과 주제 | 새 화면과 역할 | 실습 | 원본 근거 |
|---:|---|---|:---:|---|
| 41 | `ABS-06` DB Pod를 바꿔도 파일이 남을까? | 도입 · DB 교체 시 유지되는 데이터 예측 | · | [R09](https://kubernetes.io/docs/concepts/storage/storage-classes/) [R43](https://kubernetes.io/docs/concepts/storage/persistent-volumes/) [R73](https://kubernetes.io/docs/concepts/storage/volumes/) [R74](https://kubernetes.io/docs/concepts/storage/volume-snapshots/) |
| 42 | `AUX-07` PVC·PV·StorageClass의 역할 | 보조 · PVC와 PV 바인딩 및 StorageClass 역할 | · | [R09](https://kubernetes.io/docs/concepts/storage/storage-classes/) [R10](https://kubernetes-csi.github.io/docs/deploying.html) [R43](https://kubernetes.io/docs/concepts/storage/persistent-volumes/) |
| 43 | `C2-05` 스토리지 API와 실행 프로그램 | L2 · CSI 제어와 노드 측 프로그램 | · | [R09](https://kubernetes.io/docs/concepts/storage/storage-classes/) [R10](https://kubernetes-csi.github.io/docs/deploying.html) [R43](https://kubernetes.io/docs/concepts/storage/persistent-volumes/) [R44](https://kubernetes-csi.github.io/docs/sidecar-containers.html) |
| 44 | `DYN-12` PVC에서 실제 볼륨 마운트까지 | L4 · 볼륨 공급, 연결, 마운트 단계와 실패 | 실습 | [R09](https://kubernetes.io/docs/concepts/storage/storage-classes/) [R10](https://kubernetes-csi.github.io/docs/deploying.html) [R43](https://kubernetes.io/docs/concepts/storage/persistent-volumes/) [R44](https://kubernetes-csi.github.io/docs/sidecar-containers.html) |
| 45 | `AUX-21` 볼륨 수명 · 접근 모드, 회수, 스냅샷 | 보조 · 접근 모드, 회수 정책, 스냅샷 구분 | 실습 | [R43](https://kubernetes.io/docs/concepts/storage/persistent-volumes/) [R09](https://kubernetes.io/docs/concepts/storage/storage-classes/) [R73](https://kubernetes.io/docs/concepts/storage/volumes/) [R74](https://kubernetes.io/docs/concepts/storage/volume-snapshots/) |

### 6. 보안 · 접근 제어

| 순서 | 원본과 주제 | 새 화면과 역할 | 실습 | 원본 근거 |
|---:|---|---|:---:|---|
| 46 | `ABS-07` 누가 어떤 요청을 거부했을까? | 도입 · 수정 요청 거부 원인 예측 | · | [R39](https://kubernetes.io/docs/reference/access-authn-authz/authentication/) [R40](https://kubernetes.io/docs/reference/access-authn-authz/authorization/) [R41](https://kubernetes.io/docs/reference/access-authn-authz/admission-controllers/) [R45](https://kubernetes.io/docs/reference/access-authn-authz/rbac/) [R26](https://kubernetes.io/docs/concepts/services-networking/network-policies/) |
| 47 | `C3-01` API Server 내부 · 요청과 저장 | L3 · API 서버 내부의 인증, 인가, 승인 처리 | · | [R02](https://kubernetes.io/docs/concepts/architecture/) [R13](https://kubernetes.io/docs/reference/using-api/api-concepts/) [R39](https://kubernetes.io/docs/reference/access-authn-authz/authentication/) [R40](https://kubernetes.io/docs/reference/access-authn-authz/authorization/) [R41](https://kubernetes.io/docs/reference/access-authn-authz/admission-controllers/) |
| 48 | `AUX-08` ServiceAccount와 RBAC | 보조 · ServiceAccount와 역할 바인딩 | · | [R13](https://kubernetes.io/docs/reference/using-api/api-concepts/) [R45](https://kubernetes.io/docs/reference/access-authn-authz/rbac/) |
| 49 | `AUX-23` 접근 제어 · PKI, RBAC, Admission | 보조 · API 접근과 실행 격리를 분리해 비교 | 실습 | [R77](https://kubernetes.io/docs/concepts/security/controlling-access/) [R78](https://kubernetes.io/docs/setup/best-practices/certificates/) [R79](https://kubernetes.io/docs/concepts/security/pod-security-standards/) [R41](https://kubernetes.io/docs/reference/access-authn-authz/admission-controllers/) |

### 7. 클러스터 운영 · HA · 확장

| 순서 | 원본과 주제 | 새 화면과 역할 | 실습 | 원본 근거 |
|---:|---|---|:---:|---|
| 50 | `ABS-08` 점검과 확장은 무엇을 바꿀까? | 도입 · 점검과 자동 확장의 대상 구분 | · | [R03](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/) [R22](https://kubernetes.io/docs/concepts/workloads/pods/disruptions/) [R12](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/) [R93](https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/custom-resources/) [R94](https://kubernetes.io/docs/concepts/extend-kubernetes/operator/) |
| 51 | `DEP-09` 8노드 · 기준 참조 아키텍처 | 보조 · 제어 노드 3대와 워커 5대의 예 | · | [R02](https://kubernetes.io/docs/concepts/architecture/) [R03](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/) [R20](https://kubernetes.io/docs/reference/setup-tools/kubeadm/implementation-details/) [R27](https://kubernetes.io/docs/concepts/services-networking/service/) [R28](https://kubernetes.io/docs/tasks/access-application-cluster/create-external-load-balancer/) |
| 52 | `DYN-01` kubeadm init · Control Plane 부팅 | L4 · 최초 제어 평면 초기화 | 실습 | [R03](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/) [R20](https://kubernetes.io/docs/reference/setup-tools/kubeadm/implementation-details/) |
| 53 | `DYN-02` kubeadm join · Worker 등록 | L4 · 워커의 가입과 신뢰 형성 | 실습 | [R20](https://kubernetes.io/docs/reference/setup-tools/kubeadm/implementation-details/) |
| 54 | `AUX-11` etcd의 Raft 과반수 | L4 · etcd 멤버 수와 과반 판정 | · | [R85](https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/) [R55](https://etcd.io/docs/v3.6/op-guide/recovery/) [R84](https://etcd.io/docs/v3.6/op-guide/maintenance/) |
| 55 | `DYN-20` etcd 백업과 클러스터 상태 복구 | L4 · 클러스터 상태 백업과 복구 검증 | 실습 | [R85](https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/) [R55](https://etcd.io/docs/v3.6/op-guide/recovery/) [R84](https://etcd.io/docs/v3.6/op-guide/maintenance/) |
| 56 | `DYN-18` Drain · 계획된 노드 유지보수 | L4 · drain과 중단 예산에 따른 대기 | 실습 | [R22](https://kubernetes.io/docs/concepts/workloads/pods/disruptions/) |
| 57 | `AUX-26` 클러스터 유지보수 · 버전, Drain, 인증서 | 보조 · 업그레이드 순서와 인증서 점검 | 실습 | [R86](https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-upgrade/) [R87](https://kubernetes.io/releases/version-skew-policy/) [R88](https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-certs/) [R22](https://kubernetes.io/docs/concepts/workloads/pods/disruptions/) |
| 58 | `C2-07` 클러스터 확장 애드온 · Metrics, Helm, Kustomize | L2 · 관측 및 확장 프로그램의 연결 | 실습 | [R02](https://kubernetes.io/docs/concepts/architecture/) [R11](https://kubernetes.io/docs/tasks/debug/debug-cluster/resource-metrics-pipeline/) [R12](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/) [R98](https://helm.sh/docs/) [R99](https://kubernetes.io/docs/tasks/manage-kubernetes-objects/kustomization/) |
| 59 | `AUX-28` 확장 대상 비교 · HPA, VPA, 노드 자동 확장 | 보조 · 앱 수, 자원량, 노드 수 비교 | 실습 | [R91](https://kubernetes.io/docs/concepts/workloads/autoscaling/) [R92](https://kubernetes.io/docs/concepts/cluster-administration/node-autoscaling/) [R12](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/) |
| 60 | `DYN-17` 메트릭 기반 자동 확장 과정 | L4 · 관측값과 목표 복제 수 산정 | · | [R11](https://kubernetes.io/docs/tasks/debug/debug-cluster/resource-metrics-pipeline/) [R12](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/) |
| 61 | `AUX-29` API 확장 · CRD, Controller, Operator | 보조 · API 확장과 제어 로직의 역할 | 실습 | [R93](https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/custom-resources/) [R94](https://kubernetes.io/docs/concepts/extend-kubernetes/operator/) [R95](https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/apiserver-aggregation/) |

### 8. 트러블슈팅 · 장애 복구

| 순서 | 원본과 주제 | 새 화면과 역할 | 실습 | 원본 근거 |
|---:|---|---|:---:|---|
| 62 | `ABS-09` 어디까지 정상인지 어떻게 확인할까? | 도입 · 마지막 정상 지점 찾기 | · | [R90](https://kubernetes.io/docs/tasks/debug/) [R89](https://kubernetes.io/docs/concepts/cluster-administration/observability/) [R21](https://kubernetes.io/docs/concepts/architecture/leases/) [R17](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/) [R42](https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/) |
| 63 | `AUX-27` CKA 장애 진단 흐름 · Events, Logs, Node SSH | 보조 · 증상과 첫 증거로 진단 경로 선택 | 실습 | [R89](https://kubernetes.io/docs/concepts/cluster-administration/observability/) [R90](https://kubernetes.io/docs/tasks/debug/) |
| 64 | `DYN-15` Worker 장애 감지와 대체 배치 | L4 · 노드 보고 중단, 감지와 대체 조건 | 실습 | [R21](https://kubernetes.io/docs/concepts/architecture/leases/) [R17](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/) |
| 65 | `DYN-16` Control Plane 노드 장애와 복구 조건 | L4 · 제어 평면 장애와 기존 앱 영향 분리 | · | [R03](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/) [R85](https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/) [R21](https://kubernetes.io/docs/concepts/architecture/leases/) |
| 66 | `DYN-14` Pod 삭제 후 대체 Pod 생성 | L4 · 삭제된 Pod와 대체 Pod의 UID 비교 | · | [R14](https://kubernetes.io/docs/concepts/architecture/controller/) [R17](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/) |
| 67 | `DYN-19` Pod 종료와 연결 정리 | L4 · 종료 신호와 엔드포인트 변경의 병행 | · | [R17](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/) [R06](https://kubernetes.io/docs/concepts/services-networking/) [R42](https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/) |
| 68 | `AUX-24` API 객체 생명주기 · Finalizer와 삭제 멈춤 해결 | 보조 · 삭제 시각과 finalizer 잔존 확인 | 실습 | [R80](https://kubernetes.io/docs/reference/using-api/server-side-apply/) [R81](https://kubernetes.io/docs/concepts/overview/working-with-objects/finalizers/) [R82](https://kubernetes.io/docs/concepts/architecture/garbage-collection/) [R83](https://kubernetes.io/docs/reference/access-authn-authz/extensible-admission-controllers/) |

### 68장 본문과 도입의 refs에 직접 등장하지 않은 자료

- [R04 · etcd persistent storage](https://etcd.io/docs/v3.7/learning/persistent-storage-files/)
- [R23 · etcd disaster recovery](https://etcd.io/docs/v3.7/op-guide/recovery/)
- [R24 · Kubernetes releases / v1.37](https://kubernetes.io/releases/)
- [R29 · MetalLB concepts](https://metallb.io/concepts/)
- [R30 · MetalLB Layer 2](https://metallb.io/concepts/layer2/)
- [R31 · MetalLB BGP](https://metallb.io/concepts/bgp/)
- [R32 · MetalLB configuration](https://metallb.io/configuration/)
- [R33 · AWS EKS Network Load Balancers](https://docs.aws.amazon.com/eks/latest/userguide/network-load-balancing.html)
- [R34 · AWS EKS Application Load Balancers](https://docs.aws.amazon.com/eks/latest/userguide/alb-ingress.html)
- [R35 · AWS EKS Load Balancing target modes](https://docs.aws.amazon.com/eks/latest/best-practices/load-balancing.html)
- [R36 · GKE Gateway deployment](https://docs.cloud.google.com/kubernetes-engine/docs/how-to/deploying-gateways)
- [R37 · Azure AKS load balancer](https://learn.microsoft.com/en-us/azure/aks/load-balancer-standard)
- [R38 · Kubernetes ExternalDNS](https://kubernetes-sigs.github.io/external-dns/)
- [R47 · CoreDNS forward plugin](https://coredns.io/plugins/forward/)
- [R48 · CoreDNS cache plugin](https://coredns.io/plugins/cache/)
- [R56 · Scheduling Framework](https://kubernetes.io/docs/concepts/scheduling-eviction/scheduling-framework/)
