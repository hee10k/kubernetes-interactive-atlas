# Kubernetes Interactive Atlas | 공식 개념과 작동 원리 중심의 학습 설계

2026-12-13 · [배포 기준 15f6f2b](https://github.com/hee10k/kubernetes-interactive-atlas/tree/15f6f2b) · 기존 자산 계승 개정판 · 구현 전

## 1. 어떤 서비스로 만들 것인가

**Kubernetes 공식 문서를 읽다가 ‘이 상태를 누가 만들었고, 다음에 무엇이 달라지는가?’가 궁금해졌을 때 구조와 동작을 직접 확인하는 시각 교재.**

학습의 중심은 Kubernetes API에 표현된 목표 상태, 이를 관측하는 여러 제어 루프, 노드에서 실행되는 워크로드, 관측 가능한 결과다. 특정 산업이나 가상의 제품을 미리 이해할 필요가 없다. 처음부터 순서대로 읽을 수도 있고, 공식 용어로 특정 주제를 검색해 필요한 범위만 확대할 수도 있다.

앞선 계획에서 8부 57개 본문, 개념의 선후 관계, 28개 실습과 복귀 원칙을 유지한다. 도입은 Kubernetes가 제공하는 기능으로 시작한다. 기존 SYS와 C1-01의 같은 설명은 하나로 합친다. 두 주소 모두 새 첫 장으로 연결하고 진도는 한 번만 센다.

**이번 개정의 핵심** · 기존 C3 자료 15개를 살리고 57장에 선택형 CKA 과제 70개를 연결한다. 기존 실습 28개에 안내 실습 12개와 독립 진단 30개를 더한다. 7절에서 공식 역량과 평가 기준을 확인할 수 있다. 같은 개념을 여러 번 설명한 자료는 한 화면에서 조건을 바꾸는 비교 도식으로 합친다. 공식 개념을 처음 읽는 사람은 대표 그림과 관찰 근거만으로 다음 장에 갈 수 있다.

### 첫 화면 원고

**Kubernetes는 무엇을 관리하는가?**

Kubernetes는 컨테이너화된 워크로드와 서비스를 관리하는 플랫폼이다. 사용자는 API 객체에 원하는 상태를 기록한다. 컨트롤러는 관측한 상태와 목표를 비교해 필요한 변경을 요청한다. 노드의 kubelet은 자신에게 배정된 Pod의 컨테이너가 실행되도록 관리한다.

**관찰할 질문** · 복제 수를 3으로 지정했는데 준비된 Pod가 2개다. 새 Pod를 만들어야 할까?

**한 번 바꿔 보기** · 준비된 수는 같게 두고, 왼쪽은 활성 Pod 2개, 오른쪽은 활성 Pod 3개 중 1개가 준비 중인 상태로 바꾼다. 안정된 단일 ReplicaSet, 삭제 중인 Pod 없음, 롤아웃 없음이 전제다. 첫 경우에는 활성 수가 부족하다. 둘째 경우에는 준비 수만으로 새 Pod 생성이 필요하다고 결론낼 수 없다. 첫 화면에서는 차이만 보여주고 2부에서 관리 주체를, 3부에서 실제 판단 과정을 펼친다.

## 2. 공식 문서를 시각 교재로 옮기는 규칙

공식 문서의 개념 분류와 용어를 기준으로 삼고 순차 학습을 위해 선수 개념을 먼저 배치한다. 아래 8부 구성과 실험은 이 교재의 편집안이다. Kubernetes가 지정한 학습 순서로 표시하지 않는다.

| 한 장의 구성 | 작성 기준 |
|---|---|
| 정의 | 공식 명칭과 한 문장 정의. 처음 등장하는 용어에는 원문을 병기한다. |
| 필요한 이유 | 이 기능 없이 어떤 문제를 해결하기 어려운지 한 가지로 한정한다. |
| 대표 시각화 | 개념에 가장 적합한 그림 하나를 기본으로 보여준다. 직전 장에서 이어진 대상이나 상태를 강조한다. |
| 구조 확대 | 관계가 있는 실행 단위를 직접 선택한다. 다음 화면의 제목은 선택한 단위와 일치한다. |
| 동작과 조건 | 조건 하나를 바꾸고 결과를 예측한다. 실제로 바뀐 필드와 그대로인 필드를 함께 보여준다. |
| 확인 근거 | 관련 API 필드·이벤트·조회 결과와 공식 문서 절을 연결한다. 모의 관측값과 실제 실습 결과를 구분한다. |
| 다음 질문 | 이번 장의 결과로 설명되지 않은 다음 문제 한 가지만 제시한다. |

**근거의 범위** · Concepts에서 개념과 보장 범위를, Reference에서 API 의미와 설정을, Tasks에서 실습 절차를 확인한다. 구현체 내부 구조는 해당 프로젝트 문서나 소스와 버전을 추가로 명시한다. 공식 문서가 내부 처리 순서를 보장하지 않으면 ‘설명용 모델’로 표시한다. 공식 문서와 연결되지 않은 세부 구현은 검증 전까지 일반 동작으로 단정하지 않는다.

## 3. C4를 사용해 무엇을 확대할 것인가

공식 C4의 첫 세 범위를 적용한다. 네 번째는 이 교재에서 정한 ‘동작 원리’다. C4의 원래 코드 다이어그램과 구분하며, 동적 다이어그램과 배치도는 필요한 질문에 맞춰 활용한다.

| 관점 | 범위 | 선택·확대의 결과 |
|---|---|---|
| L1 시스템 맥락 | 사람 또는 외부 시스템과 소프트웨어 시스템 하나 | 사용자가 무엇을 요청하고 시스템이 무엇을 제공하는지 보인다. 내부 프로그램은 숨긴다. |
| L2 실행 구조 | 선택한 시스템의 실행 프로그램·데이터 저장소, 직접 협력하는 외부 대상 | 해당 질문에 필요한 실행 단위와 통신 방향만 남긴다. 전체 구성은 보조 보기다. |
| L3 내부 기능 | L2에서 선택한 실행 단위 **하나**의 책임 분담 | 프로그램 내부의 기능과 외부 협력자를 경계로 구별한다. 기능 수를 세 개로 고정하지 않는다. |
| L4 동작 원리 | L3에서 선택한 판단이나 사건 하나 | 입력 → 조건 → 관찰 결과를 재생하거나 비교한다. 관련 주체를 다시 보여주되 선택한 기능을 계속 강조한다. |

### 비교로 이해하는 핵심 개념

도식에서 한 조건을 바꾸기 전에 바뀔 값과 유지될 값을 예측한다. 관찰 후에는 이유를 한 문장으로 설명하고 본문으로 돌아간다. 두 개념을 따로 풀이한 뒤에도 같은 설명을 요구하는 퀴즈는 생략한다.

| 혼동하는 개념 | 비교할 한 가지 조건 | 관찰할 차이 |
|---|---|---|
| 이미지와 컨테이너, 컨테이너와 Pod | 같은 이미지로 별도 Pod 또는 같은 Pod 안에 실행 | 실행 ID·네트워크 공유 범위 |
| spec과 status, Deployment와 ReplicaSet | Deployment 목표 수만 변경 | 소유 관계, 목표 전파와 상태 보고의 시간차 |
| Running과 Ready, 재시작과 대체 | 준비 검사 실패·프로세스 종료·Pod 삭제를 각각 실행 | Ready·재시작 횟수·UID |
| request와 limit | 먼저 요청량, 다음에는 사용량만 변경 | 배치 가능성과 실행 중 제한 |
| Service와 EndpointSlice | Pod의 라벨 또는 준비 상태만 변경 | 고정 접점과 실제 대상의 조건 |
| PVC 바인딩과 마운트 | 바인딩 뒤 노드 게시 단계에서 멈춤 | Bound여도 파일을 읽지 못하는 구간 |
| 인증과 인가 | 신원을 유지하고 요청 동사만 변경 | 같은 주체의 허용 범위 |
| cordon과 drain | 일반적인 신규 배정 차단 뒤 축출 시도 | 기존 Pod의 잔존 여부와 중단 예산 영향 |

### 혼동을 막는 그림 문법

- **실행 구조와 API 객체**. kube-apiserver, kube-scheduler, kubelet, etcd는 실행 구조에 놓는다. Deployment, ReplicaSet, Service, PVC는 API 객체로 표시한다. 객체 간 소유·참조·선택 관계는 별도 선으로 그린다. 객체 자체가 다른 객체를 호출하는 것처럼 보이지 않게 한다.
- **프로그램과 배치**. C4 Container는 실행 애플리케이션이나 데이터 저장소다. Kubernetes의 컨테이너와 구별해 ‘실행 단위’로 쓴다. 노드 수·Pod 위치·호스트 배치는 배치도에서 설명한다.
- **공통 구조와 선택 구현**. kube-proxy의 iptables 모드, 특정 CSI 드라이버, VXLAN, 외부 LB, 제어 노드 3대와 워커 5대는 예시 조건이다. 다른 구현이 가능한 부분을 범례에 표시한다.
- **제어와 통신**. API 조회·Watch, 변경 요청, 실제 트래픽, 객체 참조를 선 종류와 동사로 구분한다. 상태 관측을 프로세스 사이의 직접 호출로 표현하지 않는다.
- **구조와 시간**. 구조도에서 좌우 배치만으로 실행 순서를 암시하지 않는다. 요청 순서는 시퀀스로, 비동기 전파는 병렬 시간축으로, 상태 구분은 상태표로 전환한다.

모든 장에 시스템 맥락과 관련 구조로 가는 길을 둔다. 기본 화면은 질문에 따라 객체 관계도·배치도·동작 원리가 될 수 있다. 새 내부 기능이 없는 장은 관련 실행 주체의 검증된 구조를 공유한다. 매 장마다 같은 네 화면을 읽도록 강제하지 않는다. 상단 전역 L1~L4는 복원하지 않는다.

### 기존 C3 도식 15개를 심화 자료로 연결하는 방법

기존 [도식 원본](https://github.com/hee10k/kubernetes-interactive-atlas/blob/15f6f2b/data.json)과 [요소 해설](https://github.com/hee10k/kubernetes-interactive-atlas/blob/15f6f2b/content/elements-v3.json)에서 기능명과 관계를 가져온다. 원본의 기술적 깊이는 유지하고 처음에는 현재 질문에 해당하는 경로만 강조한다. ‘전체 내부 구조’에서 주변 기능을 펼치고 닫을 수 있다. 이미 본문인 C3-01·C3-13은 같은 그림을 중복 생성하지 않는다. 나머지 13개도 해당 장 안에서 열며 목차 번호와 진도를 추가하지 않는다.

| 기존 자료 | 진입할 장 | L3에서 보존할 기능 | L4에서 확인할 변화 |
|---|---|---|---|
| C3-01 | C3-01 · DYN-03 | kube-apiserver의 인증·인가·어드미션·저장·Watch | 일반 조회와 변경 요청을 비교하고 거절 시 진행이 멈춘 위치 표시 |
| C3-02 | AUX-11 · DYN-20 | etcd의 Raft, WAL, MVCC, 백엔드 | 합의 로그와 키 변경 이력을 분리하고 내부 스냅샷과 운영 백업의 용도 비교 |
| C3-03 | DYN-04 · DYN-14 | kube-controller-manager의 informer·작업 큐·ReplicaSet 조정 | 소유한 활성 Pod 수와 목표의 차이가 생성 요청으로 이어지는 과정 |
| C3-04 | DYN-13 | 같은 프로세스 안의 Deployment 컨트롤러와 구·신 ReplicaSet 계산 | 새 버전 준비 실패 시 기존 버전 축소가 언제 멈추는지 표시 |
| C3-05 | DYN-05 · AUX-12 | 스케줄러 큐·캐시·Filter·Score·Reserve·Permit·Bind | 필수 조건 탈락과 낮은 점수 구별. 선택적 플러그인 지점은 활성 설정에 따라 표시 |
| C3-06 | DYN-06 · AUX-05 · AUX-06 | kubelet의 Pod 작업자·런타임 호출·볼륨·검사·상태 보고 | 준비 실패와 프로세스 종료가 조건·재시작 횟수에 미치는 영향 비교 |
| C3-07 | C2-03 | containerd의 CRI 처리·이미지·콘텐츠·스냅샷·태스크 | 캐시 유무에 따른 준비 단계. shim·저수준 런타임은 프로세스 밖에 구분 |
| C3-08 | C2-04 · DYN-09 | kube-proxy의 Service·EndpointSlice 캐시와 규칙 동기화 | iptables 예시에서 제어 정보 변경과 실제 커널 패킷 처리를 따로 재생 |
| C3-09 | DYN-06 · DYN-11 | Calico CNI 실행 파일의 설정·주소 할당·인터페이스 준비 | Pod 연결 준비와 이후 노드 간 패킷 전달을 별도 사건으로 비교 |
| C3-10 | DYN-08 | CoreDNS의 플러그인 체인·캐시·kubernetes·forward | 클러스터 내부 이름, 외부 이름, 캐시 적중을 실제 Corefile 예시로 분기 |
| C3-11 | C2-05 | CSI 컨트롤러 드라이버의 생성 및 연결 RPC | 외부 프로비저너의 PV 등록과 드라이버의 실제 볼륨 생성 시점 구분 |
| C3-12 | DYN-12 | CSI 노드 드라이버의 Stage·Publish·마운트 처리 | 드라이버 지원 여부에 따라 Stage를 생략하고 게시 실패 지점 확인 |
| C3-13 | C3-13 | Gateway 컨트롤러의 관측·검증·변환·설정 전달 | 라우트 참조 해결과 프록시 반영, 실제 접속 결과를 독립적으로 확인 |
| C3-14 | C2-07 | Metrics Server의 대상 발견·수집·캐시·응답 | 수집 시각과 조회 시각을 분리하고 아직 지표가 없는 경우 표시 |
| C3-15 | DYN-17 | kube-controller-manager 안의 HPA 컨트롤러, 권고 계산과 안정화 | 관측 지표, 권고 복제 수, 적용한 목표 수를 같은 시간축에서 비교 |

C3-04·C3-15는 C3-03의 내부 기능을 추가로 확대한다. C3-09에서 CNI 실행 파일이 이후의 모든 패킷을 처리하는 것으로 그리지 않는다. 컨트롤러의 내부 큐와 캐시 상태는 모의 값으로 표시하고 API에서 실제 조회한 값과 구별한다.

## 4. 완성 화면 예시

### 예시 A · 노드가 선택되는 과정

**기본 질문** · Pod 객체는 생성됐는데 어떤 노드에서 실행할지는 누가 결정하는가?

| 펼치는 범위 | 표시할 정보 | 다음 행동 |
|---|---|---|
| 시스템 맥락 | API 클라이언트가 Kubernetes에 워크로드를 선언한다. 배치는 플랫폼이 담당한다. | ‘배치를 맡는 프로그램 보기’ |
| 실행 구조 | 스케줄러가 API 서버를 통해 미배정 Pod와 노드 정보를 관측하고 배정 결과를 기록한다. kubelet도 API 서버를 통해 배정된 Pod를 관측한다. | ‘kube-scheduler 내부’ |
| 내부 기능 | 대기열과 캐시, 후보 필터, 점수 계산, 바인딩을 묶어 표시한다. API 서버는 밖에 둔다. | ‘CPU 요청량 바꾸기’ |
| 동작 원리 | 후보표의 남은 요청 가능량과 탈락 사유를 갱신한다. 선택 후 바인딩 결과가 API에 반영되면 spec.nodeName이 채워진다. | ‘배정된 Pod를 누가 실행할까?’ |

**모의 실험** · CPU만 비교하고 두 노드의 나머지 필수 조건은 모두 충족한다고 가정한다. A는 400m, B는 800m의 요청 여유가 있다. 요청 300m에서는 둘 다 후보이며 이 정보만으로 승자를 결정할 수 없다. 600m에서는 B만 통과한다. 900m에서는 선점이나 자원 변화가 없는 한 둘 모두 탈락한다. 실제 CPU 사용량과 요청량 합을 구별한다.

**시퀀스 요약** · 전체 스케줄링 프레임워크의 선택적 확장 지점은 해당 기능을 펼칠 때 제공한다.

```mermaid
sequenceDiagram
    participant A as API 서버
    participant S as kube-scheduler
    participant K as kubelet
    S->>A: Pod와 Node 목록 조회 및 변경 구독
    A-->>S: 미배정 Pod와 노드 정보
    S->>S: 필수 조건 검사와 후보 평가
    alt 배정 가능
        S->>A: 선택한 노드로 바인딩 요청
        A-->>K: 기존 구독을 통해 배정 변경 관측
    else 적합한 후보 없음
        S->>A: 배정 실패 상태와 이벤트 보고
    end
```

### 예시 B · Service가 연결 대상을 찾는 과정

먼저 Service의 selector와 Pod 라벨을 대응시킨다. 대상 하나의 라벨만 변경하면 매칭 집합과 EndpointSlice 반영 결과가 달라진다. 다음 실험에서는 라벨을 고정하고 Ready 조건만 바꾼다. 주소가 목록에 남아도 준비 조건에 따라 신규 연결 대상에서 제외될 수 있다. 일반적인 셀렉터 기반 Service와 기본 준비 조건을 전제로 한다.

‘누가 목록을 관리하나’를 누르면 kube-controller-manager 내부의 EndpointSlice 컨트롤러를 확대한다. ‘패킷은 어디로 가나’를 누르면 별도의 Service 전달 구현을 연다. 두 그림은 같은 엔드포인트를 강조한다. API 서버와 컨트롤러가 모든 패킷을 중계하는 오해를 막는다.

### 예시 C · 노드를 추가하면 무엇이 개선되는가

DEP-01과 DEP-03에서 시작해 DEP-09에서 다시 여는 하나의 배치 비교 도식을 만든다. 입문에서는 실행 방식과 역할 분리까지만 보여준다. 운영 부에서는 같은 배치도에 합의와 장애 조건을 더한다. 아래 각 구성은 비교용 예시이며 실제 클러스터를 순서대로 전환하는 절차가 아니다.

| 선택 상태 | 활용할 자료 | 고정할 것과 바꿀 것 | 관찰할 결과 |
|---|---|---|---|
| 한 호스트 | DEP-01·02 | 같은 프로그램을 직접 실행하거나 격리된 네트워크 공간에서 실행 | 프로세스·파일·포트·localhost의 범위 |
| 단일 노드 | DEP-03 | 컨테이너 하나 종료와 노드 전체 정지를 분리 | 재시작 시도 가능 여부, API 관측 가능 여부, 대체 위치 유무 |
| 역할 분리 | DEP-04·05 | 제어 노드 1대 유지, 워커를 1대에서 2대로 변경 | 워커 손실 시 대체 후보와 여유 용량. 제어 평면의 단일 장애 지점은 유지 |
| 고가용성 | DEP-06~09 | 겸임 여부·워커 수·중단할 노드를 선택 | 제어 API 접근, etcd 쓰기 가능성, 새 Pod 배치, 기존 워크로드 가용성을 각각 표시 |
| 외부 etcd | DEP-10 | 같은 제어 평면 수에서 etcd 배치를 분리 | 제어 노드와 투표 멤버의 장애 범위가 어떻게 달라지는지 비교 |

[etcd 정족수](https://etcd.io/docs/v3.6/faq/)는 전체 서버가 아닌 투표 멤버 수로 계산한다. 예를 들어 멤버 3대 중 2대가 서로 통신하면 과반수 조건을 충족한다. API 접점, 리더 상태, 남은 워커의 자원과 배치 제약은 별도 조건이다. 충분한 정보가 없으면 ‘추가 확인’으로 남긴다. 강조했던 노드와 확대 위치는 비교를 닫을 때 복원한다.

### 예시 D · 이름 조회부터 응답까지 패킷 추적하기

**질문** · DNS가 주소를 돌려줬는데 왜 연결이 실패할 수 있을까?

1. DYN-08에서 클라이언트의 DNS 질의와 응답을 끝낸다. DNS 응답 주소를 다음 연결의 목적지로 넘기고 DNS 서버는 통신 경로에서 제외한다.
2. DYN-09에서 일반 ClusterIP Service의 첫 연결을 선택한다. 예시 주소는 client Pod `10.244.1.10:41000` → Service `10.96.0.100:80` → backend Pod `10.244.2.10:8080`이다. iptables와 소스 주소가 보존되는 예시임을 표시한다. 목적지 변환 전후와 응답의 역변환을 같은 연결 ID로 묶는다.
3. DYN-11에서 ‘같은 노드 / 다른 노드’를 전환한다. 다른 노드는 라우팅 방식과 오버레이를 비교한다. AUX-10의 헤더 그림은 VXLAN을 선택했을 때만 펼친다. 내부 IP·포트, 외부 노드 주소·터널 포트, 캡슐화와 역캡슐화 지점을 구분한다.
4. DEP-13에서는 외부 진입 방식을 바꾼다. 아래 선택지 중 해당 환경에 필요한 홉만 표시한다. DYN-10의 HTTPS 요청과 응답은 범용 클라이언트와 서버로 바꿔 재사용한다.

| 비교할 환경 | 원본 | 짚어야 할 차이 |
|---|---|---|
| 온프레미스 외부 LB | DEP-12·13 | 공개 주소, 방화벽·주소 변환의 유무, LB 대상, NodePort, 로컬 엔드포인트 |
| MetalLB | DEP-14·15 | [L2](https://metallb.io/concepts/layer2/)의 ARP·NDP 응답과 [BGP](https://metallb.io/concepts/bgp/) 경로 광고를 구분한다. 주소 도달과 클러스터 안의 전달은 따로 본다. |
| 클라우드 | DEP-16·17 | 노드 대상과 Pod 직접 대상, L4 전달과 HTTP 라우팅 비교. 실제 제공자·구현 조건을 명시한다. |

경로에서 홉을 고르면 출발지·목적지 IP와 포트, 적용 규칙, 바뀐 필드만 표시한다. 외부 LB, NodePort, Gateway를 모든 구성에서 순서대로 통과하는 고정 경로로 만들지 않는다. 프록시가 연결을 종료하고 새 연결을 만드는 경우에는 연결 ID를 바꾼다.

### 예시 E · 비동기 종료와 실패 진단

DYN-19는 [Pod 종료](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/#pod-termination)와 [EndpointSlice 조건](https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/#conditions)을 두 시간축으로 표시한다. 공통 시작점은 삭제 요청이 API에 기록된 시점이다.

- 노드 쪽에는 kubelet 관측, 설정된 경우 preStop, 종료 신호, 유예 시간 내 종료 또는 강제 종료를 표시한다.
- 연결 쪽에는 엔드포인트의 terminating·ready·serving 변화와 전달 규칙 반영을 표시한다. 삭제 시작과 동시에 엔드포인트가 사라지는 것으로 가정하지 않는다.
- ‘종료 처리 지연’과 ‘대상 변경 전파 지연’을 각각 조작한다. 두 경로의 완료 순서를 고정하지 않는다. 새 연결과 기존 연결을 구분하고 앱의 연결 정리 방식이나 전달 구현에 따라 달라지는 결과를 명시한다.

기존 [진단표](https://github.com/hee10k/kubernetes-interactive-atlas/blob/15f6f2b/atlas-v3.js)는 증거를 먼저 고르는 연습으로 바꾼다. 아래 표의 관찰값은 다음 조사를 정하는 단서다.

| 관찰 결과 | 다음 확인 대상 | 이 단계에서 단정하지 않을 것 |
|---|---|---|
| Running, Ready=False | 준비 검사 응답·Pod 조건·엔드포인트 조건·재시작 횟수 | 준비 검사 실패 자체가 재시작을 일으킨다고 판단하지 않는다. |
| DNS 성공, HTTP 실패 | Service 포트·대상 주소·Ready·서버 수신 주소·정책 | DNS 성공만으로 전달 성공을 보장하지 않는다. |
| 같은 노드만 연결 성공 | 라우팅·터널 사용 여부·MTU·노드 간 통신 | 원인을 특정 CNI에 한정하지 않는다. |
| PVC Bound, Pod Pending | PodScheduled 조건·이벤트·연결 및 마운트 상태 | 바인딩 완료만으로 파일 사용 가능 여부를 판단하지 않는다. |
| 반복 재시작 | 직전 종료 사유·코드·이전 로그·이벤트 | 종료 코드 137 하나로 OOM을 확정하지 않는다. |
| 관리 API 조회 실패 | 현재 컨텍스트·접점 도달 여부·응답 사유·제어 평면 상태 | 기존 데이터 경로의 중단까지 추정하지 않는다. |

## 5. 8부 57장의 개정 목차

아래 ID는 기존 자료와 연결하기 위한 편집 키다. 공식 근거 열은 장별 편집의 출발점이며 모든 실습과 버전별 구현을 전수 검증했다는 뜻은 아니다.

**표 읽는 법** · ‘실습’ 표시는 [기존 CKA 실습](https://github.com/hee10k/kubernetes-interactive-atlas/blob/15f6f2b/content/cka.json)이 연결되는 장이다. 관찰 항목은 개정 후 확인할 목표이며 기존 실습이 모두 제공하는 결과는 아니다. 관리 권한이나 구현체별 계측이 필요한 경우에는 출처와 환경을 밝힌 기록 또는 모의 장면을 제공한다.

### 1부 · Kubernetes와 클러스터 구조

**무엇을 선언하고 누가 그 상태를 유지하는가?** 목표를 저장하는 일, 조정하는 일, 실제로 실행하는 일을 분리해서 설명한다.

| 순번 · ID | 핵심 개념 | 확대할 구조 또는 관계 | 동작 원리·시각화 | 관찰 근거 | 공식 근거 |
|---|---|---|---|---|---|
| 01 · C1-01 | Kubernetes가 제공하는 기능 | 관리자·배포 도구와 Kubernetes API의 관계 | 목표 수 3과 현재 수 2를 겹쳐 표시하고 관리 범위와 외부 의존성을 구별 | 목표 수·활성 수·준비 수를 각각 읽고 부족한 값 구별 | [overview](https://kubernetes.io/docs/concepts/overview/) |
| 02 · DEP-01 · 실습 | 이미지와 실행 중인 컨테이너 | 단일 호스트에서 프로세스·이미지·런타임의 관계 | 같은 이미지로 두 컨테이너를 시작해 서로 다른 실행 상태와 쓰기 계층 비교 | 컨테이너별 ID와 수신 주소, 포트 접근 결과 | [containers](https://kubernetes.io/docs/concepts/containers/) · [container-runtimes](https://kubernetes.io/docs/setup/production-environment/container-runtimes/) |
| 03 · DEP-03 | 클러스터와 노드 | 제어 평면과 노드의 책임을 논리 배치와 물리 배치로 구분 | 동일 호스트 겸임과 별도 노드 구성 비교. 1노드 중단 시 관측 불가 표시 | 노드 목록·역할·Pod 배치 위치와 API 응답 가능 여부 | [architecture](https://kubernetes.io/docs/concepts/architecture/) |
| 04 · C2-01 | 선언적 제어와 조정 루프 | API 서버를 통한 여러 주체의 관측과 변경 | 관측 → 차이 판단 → 변경 요청 → 재관측. 17개 요소 전체는 선택해서 보기 | ReplicaSet의 spec.replicas와 status.replicas 변화 | [controller](https://kubernetes.io/docs/concepts/architecture/controller/) · [architecture](https://kubernetes.io/docs/concepts/architecture/) |

### 2부 · API 객체와 워크로드 선언

**어떤 정보를 Kubernetes에 제출하는가?** 한 매니페스트에서 실행 단위, 관리 주체와 배치 조건을 읽는다.

| 순번 · ID | 핵심 개념 | 확대할 구조 또는 관계 | 동작 원리·시각화 | 관찰 근거 | 공식 근거 |
|---|---|---|---|---|---|
| 05 · AUX-01 | Kubernetes 객체와 API | apiVersion·kind·metadata와 리소스별 필드 | 매니페스트와 조회 결과를 나란히 놓고 spec과 status의 작성 주체 비교 | 적용한 YAML과 조회한 metadata·spec·status 비교 | [working-with-objects](https://kubernetes.io/docs/concepts/overview/working-with-objects/) · [api-concepts](https://kubernetes.io/docs/reference/using-api/api-concepts/) |
| 06 · AUX-02 | 이름·네임스페이스·라벨·셀렉터 | 객체 식별과 집합 선택을 분리 | 이름·UID와 라벨 변경을 비교하고 셀렉터가 선택한 집합 표시 | namespace·name·uid와 라벨 선택 결과 | [namespaces](https://kubernetes.io/docs/concepts/overview/working-with-objects/namespaces/) · [labels](https://kubernetes.io/docs/concepts/overview/working-with-objects/labels/) |
| 07 · AUX-16 · 실습 | Pod와 컨테이너의 관계 | Pod가 공유하는 네트워크와 명시적으로 공유하는 볼륨 | 한 Pod의 컨테이너 두 개와 서로 다른 Pod의 포트 사용 비교. init·sidecar는 심화 | Pod IP·컨테이너별 상태·volumeMounts | [pods](https://kubernetes.io/docs/concepts/workloads/pods/) · [init-containers](https://kubernetes.io/docs/concepts/workloads/pods/init-containers/) · [sidecar-containers](https://kubernetes.io/docs/concepts/workloads/pods/sidecar-containers/) |
| 08 · AUX-03 | Deployment·ReplicaSet·Pod | 소유 관계와 각각을 관리하는 컨트롤러 | 객체 소유선과 실제 생성 요청선을 전환하고 replicas 변경 결과 관찰 | ownerReferences의 UID와 각 컨트롤러의 목표 수 | [deployment](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) · [replicaset](https://kubernetes.io/docs/concepts/workloads/controllers/replicaset/) |
| 09 · AUX-17 · 실습 | ConfigMap과 Secret | 설정 객체와 Pod의 참조 방식 | 동일한 키를 환경 변수·일반 볼륨·subPath로 제공한 뒤 갱신 차이 비교 | 환경 변수·투영 파일의 갱신 시점과 앱 재읽기 여부. 비밀값 숨김 | [configmap](https://kubernetes.io/docs/concepts/configuration/configmap/) · [secret](https://kubernetes.io/docs/concepts/configuration/secret/) |
| 10 · AUX-18 · 실습 | 리소스 요청량과 제한 | 컨테이너의 requests·limits와 노드의 allocatable | 배치 입력과 실행 중 상한을 다른 눈금으로 표현. QoS·Quota·OOM은 확장 | requests·limits·QoS 등급과 종료 사유 | [manage-resources-containers](https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/) · [pod-qos](https://kubernetes.io/docs/concepts/workloads/pods/pod-qos/) |

### 3부 · API 요청에서 실행까지

**객체 생성과 프로세스 시작 사이에 어떤 판단이 일어나는가?** 객체가 생성됐지만 아직 실행되지 않는 이유를 관측값으로 좁힌다.

| 순번 · ID | 핵심 개념 | 확대할 구조 또는 관계 | 동작 원리·시각화 | 관찰 근거 | 공식 근거 |
|---|---|---|---|---|---|
| 11 · C2-02 | 제어 평면의 협력 방식 | API 서버·etcd·컨트롤러·스케줄러 | API 읽기·쓰기와 Watch를 구분하고 변경을 직접 호출로 오인하지 않게 표시 | 객체의 resourceVersion 변경과 변경 이벤트 수신 | [architecture](https://kubernetes.io/docs/concepts/architecture/) · [api-concepts](https://kubernetes.io/docs/reference/using-api/api-concepts/) |
| 12 · DYN-03 · 실습 | 매니페스트 적용과 API 응답 | 클라이언트 → API 서버 → 저장소 | 요청 접수, 검증, 영속화, 응답 시점에 멈춰 아직 보장되지 않은 것 표시 | API 응답과 조회한 객체, 아직 준비되지 않은 복제 수 | [api-concepts](https://kubernetes.io/docs/reference/using-api/api-concepts/) · [server-side-apply](https://kubernetes.io/docs/reference/using-api/server-side-apply/) |
| 13 · DYN-04 | 컨트롤러의 객체 생성 | Deployment 및 ReplicaSet 컨트롤러 | Deployment → ReplicaSet → 미배정 Pod 3개. 기존 5단계에서 기본 설명 종료 | 소유자 UID와 생성된 Pod 수. 미배정 시점은 기록 재생 가능 | [deployment](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) · [controller](https://kubernetes.io/docs/concepts/architecture/controller/) |
| 14 · DYN-05 | 스케줄링과 바인딩 | kube-scheduler의 후보 선별·점수·바인딩 | 미배정 Pod 하나를 선택해 후보 탈락 사유와 spec.nodeName 기록까지 추적 | spec.nodeName·PodScheduled·배치 이벤트 | [kube-scheduler](https://kubernetes.io/docs/concepts/scheduling-eviction/kube-scheduler/) · [scheduling-framework](https://kubernetes.io/docs/concepts/scheduling-eviction/scheduling-framework/) |
| 15 · DYN-06 | 노드의 Pod 시작 과정 | kubelet과 CRI 런타임의 역할 | 일반 Linux Pod 예시로 Sandbox·네트워크·이미지 준비·컨테이너 시작 관찰 | Pod IP와 containerStatuses의 시작 시각·대기 사유 | [pod-lifecycle](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/) · [container-runtimes](https://kubernetes.io/docs/setup/production-environment/container-runtimes/) |
| 16 · AUX-05 | Pod의 Phase와 Conditions | Pod 상태와 개별 컨테이너 상태 | Running이면서 Ready=False인 상태를 재현하고 조건 전이 비교 | status.phase와 Ready 조건 동시 비교 | [pod-lifecycle](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/) · [probes](https://kubernetes.io/docs/concepts/workloads/pods/probes/) |
| 17 · AUX-06 | 컨테이너 재시작과 대기 | kubelet의 재시작 정책과 지연 | 종료 코드·재시작 횟수·UID를 시간축에 표시 | restartCount·lastState·직전 로그 | [pod-lifecycle](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/) |
| 18 · DYN-14 | Pod 삭제와 대체 | 관리되는 Pod와 단독 Pod의 차이 | 동일 UID의 재시작, 새 UID의 대체, 대체 없음 비교 | 이전·새 Pod의 UID와 소유자 비교 | [pod-lifecycle](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/) · [controller](https://kubernetes.io/docs/concepts/architecture/controller/) |
| 19 · C2-03 | 노드 실행 구조 심화 | kubelet·런타임·운영체제 | 방금 본 시작 사건에 담당 프로세스를 대응. containerd와 shim은 구현 예시 | 설명에 사용한 런타임과 노드의 containerRuntimeVersion 대조 | [container-runtimes](https://kubernetes.io/docs/setup/production-environment/container-runtimes/) · [architecture](https://kubernetes.io/docs/concepts/architecture/) |
| 20 · AUX-12 | 스케줄러의 자원 계산 | 할당 가능량과 기존 요청량 | CPU 요청량 슬라이더로 후보 집합 변화 확인. 실제 사용률과 분리 | allocatable과 기존 요청 합, 신규 요청량 | [manage-resources-containers](https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/) · [scheduling-framework](https://kubernetes.io/docs/concepts/scheduling-eviction/scheduling-framework/) |
| 21 · AUX-20 · 실습 | 배치 제약과 선호 조건 | 노드 선택·Affinity·Taint·Toleration | 같은 후보에서 조건 하나씩 바꿔 필수 조건 탈락과 선호 점수 차이 확인 | 노드 라벨·테인트·Pod의 제약과 FailedScheduling 사유 | [assign-pod-node](https://kubernetes.io/docs/concepts/scheduling-eviction/assign-pod-node/) · [taint-and-toleration](https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/) · [topology-spread-constraints](https://kubernetes.io/docs/concepts/scheduling-eviction/topology-spread-constraints/) |

### 4부 · 서비스와 네트워킹

**교체되는 Pod에 어떻게 안정적으로 연결하는가?** 이름 해석, 대상 선택, 패킷 전달, 접근 정책을 분리해 판단한다.

| 순번 · ID | 핵심 개념 | 확대할 구조 또는 관계 | 동작 원리·시각화 | 관찰 근거 | 공식 근거 |
|---|---|---|---|---|---|
| 22 · AUX-09 | Node·Pod·Service 주소 | 주소의 소유자와 수명 | Pod 교체 전후 고정된 주소와 바뀐 주소 표시 | Pod IP·호스트 IP·ClusterIP의 교체 전후 | [services-networking](https://kubernetes.io/docs/concepts/services-networking/) · [service](https://kubernetes.io/docs/concepts/services-networking/service/) |
| 23 · AUX-04 · 실습 | Service와 EndpointSlice | 라벨 선택과 EndpointSlice 조정 | 라벨 변경 시 선택된 Pod와 엔드포인트 집합을 동시에 갱신 | selector·Pod 라벨·EndpointSlice 주소 | [service](https://kubernetes.io/docs/concepts/services-networking/service/) · [endpoint-slices](https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/) |
| 24 · DYN-07 · 실습 | 준비 검사와 연결 대상 | kubelet의 검사와 EndpointSlice 조건 | 일반 Service에서 Ready 변경부터 새 연결 대상 반영까지 지연을 표시 | 준비 파일 변경 전후 Ready·재시작 횟수·신규 요청 결과 | [probes](https://kubernetes.io/docs/concepts/workloads/pods/probes/) · [endpoint-slices](https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/) |
| 25 · DYN-08 · 실습 | 클러스터 DNS | 리졸버와 DNS 서버 | 일반 Service와 헤드리스 Service의 DNS 응답 비교 | resolv.conf·이름 조회·HTTP 연결 결과를 분리 | [dns-pod-service](https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/) |
| 26 · DYN-09 | 가상 IP와 백엔드 선택 | Service IP와 실제 엔드포인트 | 같은 연결의 후속 패킷과 새 연결의 목적지 비교. 프록시 모드 표기 | Service port와 targetPort, 선택한 대상, 변환 전후 패킷 예시 | [virtual-ips](https://kubernetes.io/docs/reference/networking/virtual-ips/) |
| 27 · C2-04 | 제어 정보와 데이터 경로 | API 관측자와 노드 전달 구현 | 규칙을 갱신하는 경로와 실제 패킷을 처리하는 경로 전환 | 전달 구현과 설정 모드, 엔드포인트 변경 반영 시점 | [services-networking](https://kubernetes.io/docs/concepts/services-networking/) · [virtual-ips](https://kubernetes.io/docs/reference/networking/virtual-ips/) |
| 28 · DYN-11 | 노드 간 Pod 통신 | 노드 간 라우팅과 선택적 오버레이 | 직접 라우팅과 VXLAN 예시를 비교하고 내부·외부 헤더를 홉별로 표시 | 출발·도착 노드와 내부 패킷, 선택한 터널 헤더 | [services-networking](https://kubernetes.io/docs/concepts/services-networking/) |
| 29 · AUX-19 · 실습 | Service 노출과 HTTP 라우팅 | ClusterIP·NodePort·LoadBalancer와 L7 경로 | 조건에 맞는 접점과 별도 라우팅 구성을 조합 | Service 유형·할당 주소·노출 포트 | [service](https://kubernetes.io/docs/concepts/services-networking/service/) · [ingress](https://kubernetes.io/docs/concepts/services-networking/ingress/) |
| 30 · DEP-13 | 외부 진입과 NodePort | 외부 클라이언트와 선택한 LB 구성 | 외부 LB가 NodePort를 사용하는 한 사례에서 Local·Cluster 경로 비교 | externalTrafficPolicy·노드별 준비된 로컬 대상 | [service](https://kubernetes.io/docs/concepts/services-networking/service/) · [virtual-ips](https://kubernetes.io/docs/reference/networking/virtual-ips/) |
| 31 · C3-13 · 실습 | Gateway API와 구현체 | GatewayClass·Gateway·HTTPRoute와 컨트롤러 | 객체 수락, 참조 해결, 프록시 설정, 실제 전달을 따로 표시 | Accepted·ResolvedRefs와 실제 접속 결과 | [gateway](https://kubernetes.io/docs/concepts/services-networking/gateway/) |
| 32 · AUX-22 · 실습 | NetworkPolicy의 허용 규칙 | 격리된 송신 측과 수신 측 | 출발지·라벨·포트를 바꾸는 허용 행렬. 정책 지원 전제 명시 | 송수신 양쪽 정책·Pod 라벨·새 연결 성공 여부 | [network-policies](https://kubernetes.io/docs/concepts/services-networking/network-policies/) |
| 33 · DYN-13 · 실습 | 롤링 업데이트와 가용성 | 구·신 ReplicaSet과 준비된 엔드포인트 | 버전·준비 수·가용 수를 시간축에 맞춰 표시하고 정체 원인 확인 | 구·신 ReplicaSet과 updatedReplicas·availableReplicas 변화 | [deployment](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) · [probes](https://kubernetes.io/docs/concepts/workloads/pods/probes/) |

### 5부 · 스토리지와 데이터 수명

**Pod의 수명과 저장된 데이터의 수명은 어떻게 다른가?** 요구·공급·바인딩·게시·회수를 나누어 설명한다.

| 순번 · ID | 핵심 개념 | 확대할 구조 또는 관계 | 동작 원리·시각화 | 관찰 근거 | 공식 근거 |
|---|---|---|---|---|---|
| 34 · AUX-07 | 볼륨·PVC·PV·StorageClass | 요구와 실제 공급 자원 | 기존 PV 매칭과 동적 공급을 분기하고 바인딩 시점 표시 | PVC 요청과 PV 용량·클래스·바인딩 상태 | [volumes](https://kubernetes.io/docs/concepts/storage/volumes/) · [persistent-volumes](https://kubernetes.io/docs/concepts/storage/persistent-volumes/) · [storage-classes](https://kubernetes.io/docs/concepts/storage/storage-classes/) |
| 35 · C2-05 | CSI와 볼륨 공급 | 외부 프로비저너와 드라이버의 책임 | 실제 저장소 생성과 PV 객체 등록 시점 분리 | 동적 공급 이벤트와 PV의 CSI 드라이버·volumeHandle | [persistent-volumes](https://kubernetes.io/docs/concepts/storage/persistent-volumes/) · [volumes](https://kubernetes.io/docs/concepts/storage/volumes/) |
| 36 · DYN-12 · 실습 | 노드에서 볼륨 사용하기 | kubelet과 CSI 노드 드라이버 | Bound와 사용 가능 상태 구분. 조건부 연결·스테이징을 선택 경로로 표시 | 같은 PVC를 다시 사용한 새 Pod의 파일 확인 | [persistent-volumes](https://kubernetes.io/docs/concepts/storage/persistent-volumes/) · [volumes](https://kubernetes.io/docs/concepts/storage/volumes/) |
| 37 · AUX-21 · 실습 | 회수와 스냅샷 | Pod·클레임·볼륨·스냅샷별 수명 | 삭제 대상을 바꿔 Retain·Delete와 별도 스냅샷 정책 비교 | 회수 정책·PV 단계·백엔드 잔존 여부를 구분 | [persistent-volumes](https://kubernetes.io/docs/concepts/storage/persistent-volumes/) · [volume-snapshots](https://kubernetes.io/docs/concepts/storage/volume-snapshots/) |
| 38 · AUX-15 · 실습 | 워크로드 관리 방식 선택 | Deployment·StatefulSet·DaemonSet·Job·CronJob | 복제 수, 식별자, 노드별 실행, 완료·일정 보장을 기준으로 선택. StatefulSet 실습 통합 | 고정 식별자·노드별 수·완료 횟수와 소유자 | [controllers](https://kubernetes.io/docs/concepts/workloads/controllers/) · [statefulset](https://kubernetes.io/docs/concepts/workloads/controllers/statefulset/) · [daemonset](https://kubernetes.io/docs/concepts/workloads/controllers/daemonset/) · [job](https://kubernetes.io/docs/concepts/workloads/controllers/job/) · [cron-jobs](https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/) |

### 6부 · 인증·인가·어드미션

**누가 어떤 리소스에 어떤 작업을 할 수 있는가?** 네트워크 연결과 API 접근 권한을 구분하고 거절 근거를 찾는다.

| 순번 · ID | 핵심 개념 | 확대할 구조 또는 관계 | 동작 원리·시각화 | 관찰 근거 | 공식 근거 |
|---|---|---|---|---|---|
| 39 · AUX-08 | 사용자·ServiceAccount·RBAC | 주체·바인딩·규칙 | 주체·동사·대상·네임스페이스별 권한 행렬 | 동일 주체의 네임스페이스·동사별 can-i 결과 | [authentication](https://kubernetes.io/docs/reference/access-authn-authz/authentication/) · [rbac](https://kubernetes.io/docs/reference/access-authn-authz/rbac/) |
| 40 · C3-01 | API 서버의 요청 처리 | 인증·인가·어드미션과 저장 | 일반 조회와 변경 요청이 거치는 단계 비교 | 조회와 변경 요청의 응답 및 저장 결과 | [controlling-access](https://kubernetes.io/docs/concepts/security/controlling-access/) · [admission-controllers](https://kubernetes.io/docs/reference/access-authn-authz/admission-controllers/) |
| 41 · AUX-23 · 실습 | 접근 거절의 근거 | 신원 확인과 권한·정책 판정 | 응답 사유와 정책을 대조해 실패 지점 선택. 인증서 검증은 별도 확대 | 인증·인가·정책 오류 메시지와 요청 주체 | [authentication](https://kubernetes.io/docs/reference/access-authn-authz/authentication/) · [authorization](https://kubernetes.io/docs/reference/access-authn-authz/authorization/) · [admission-controllers](https://kubernetes.io/docs/reference/access-authn-authz/admission-controllers/) |

### 7부 · 클러스터 설치·운영·확장

**어떤 조건에서 클러스터를 유지하고 확장할 수 있는가?** 설치, 가용성, 점검, 자동 조정, API 확장을 분리한다.

| 순번 · ID | 핵심 개념 | 확대할 구조 또는 관계 | 동작 원리·시각화 | 관찰 근거 | 공식 근거 |
|---|---|---|---|---|---|
| 42 · DYN-01 · 실습 | 제어 평면 초기화 | kubeadm과 kubelet | 정적 Pod와 API 응답 시작의 부팅 의존성 표시 | 정적 Pod 목록과 API 준비 상태 | [create-cluster-kubeadm](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/create-cluster-kubeadm/) · [implementation-details](https://kubernetes.io/docs/reference/setup-tools/kubeadm/implementation-details/) |
| 43 · DYN-02 · 실습 | 노드 참가와 등록 | 발견·인증서 발급·노드 등록 | 등록과 Ready 전환 시점 비교 | 인증서 요청 상태·노드 등록·Ready | [create-cluster-kubeadm](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/create-cluster-kubeadm/) · [implementation-details](https://kubernetes.io/docs/reference/setup-tools/kubeadm/implementation-details/) |
| 44 · AUX-11 | etcd 합의와 정족수 | 투표 멤버와 쓰기 가용성 | 3·5 멤버 구성에서 응답 수별 합의 가능 여부 계산 | 투표 멤버 수와 과반수 계산, 리더 관측 가능 여부 | [configure-upgrade-etcd](https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/) |
| 45 · DEP-09 | 고가용성 배치 예시 | 제어 평면과 워커의 물리 배치 | 제어 3·워커 5 예시에서 실패 영역을 바꾸며 기능 영향 비교 | 살아 있는 API 접점·투표 멤버·스케줄 가능한 노드 수 | [high-availability](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/) · [architecture](https://kubernetes.io/docs/concepts/architecture/) |
| 46 · DYN-20 · 실습 | etcd 스냅샷과 복구 범위 | 클러스터 상태와 외부 볼륨 데이터 | 복원 전후 두 시간축의 불일치 비교 | 스냅샷 시점의 객체와 외부 볼륨 데이터 시점 | [configure-upgrade-etcd](https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/) |
| 47 · DYN-18 · 실습 | 노드 비우기와 중단 예산 | 스케줄 불가 표시와 자발적 축출 | 가용 수를 바꿔 PDB에 따른 대기와 진행 확인 | 노드의 unschedulable·PDB의 disruptionsAllowed·대체 Pod | [disruptions](https://kubernetes.io/docs/concepts/workloads/pods/disruptions/) |
| 48 · AUX-26 · 실습 | 업그레이드와 인증서 점검 | 버전·가용성·인증서 조건 | 사전 조건에 따라 다음 점검 대상 선택 | 구성 요소 버전·인증서 유효 기간·점검 후 Ready | [kubeadm-upgrade](https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-upgrade/) · [kubeadm-certs](https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-certs/) |
| 49 · C2-07 · 실습 | 리소스 메트릭 공급 | kubelet·Metrics Server·집계 API | 지표 수집에서 조회까지 추적. Helm·Kustomize는 설치 도구 보충 자료로 분리 | 메트릭 API의 timestamp·window와 사용량 | [resource-metrics-pipeline](https://kubernetes.io/docs/tasks/debug/debug-cluster/resource-metrics-pipeline/) · [apiserver-aggregation](https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/apiserver-aggregation/) |
| 50 · AUX-28 · 실습 | 자동 확장의 대상 | 복제 수·개별 자원량·노드 용량 | 같은 부하에서 무엇이 부족한지 선택하고 조정 대상을 구별 | 목표 복제 수·개별 요청량·노드 용량 중 바뀐 항목 | [autoscaling](https://kubernetes.io/docs/concepts/workloads/autoscaling/) · [node-autoscaling](https://kubernetes.io/docs/concepts/cluster-administration/node-autoscaling/) |
| 51 · DYN-17 | HPA의 제어 루프 | 관측 지표·권고 수·실제 목표 수 | 유효한 지표 가정에서 부하 증가와 안정화 구간의 시차 비교 | HPA의 currentMetrics·desiredReplicas·조정 조건 | [horizontal-pod-autoscale](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/) |
| 52 · AUX-29 · 실습 | API와 컨트롤러 확장 | CRD·사용자 객체·사용자 컨트롤러 | API 등록만 한 상태와 조정 루프가 작동하는 상태 비교 | 리소스 검색 결과·사용자 객체·조정 후 외부 상태 | [custom-resources](https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/custom-resources/) · [operator](https://kubernetes.io/docs/concepts/extend-kubernetes/operator/) |

### 8부 · 관찰과 장애 진단

**목표와 관측 결과는 어느 지점에서 어긋났는가?** 추측과 증거를 구분하고 복구를 검증한다.

| 순번 · ID | 핵심 개념 | 확대할 구조 또는 관계 | 동작 원리·시각화 | 관찰 근거 | 공식 근거 |
|---|---|---|---|---|---|
| 53 · AUX-27 · 실습 | 증상에서 첫 증거 찾기 | 배정·기동·준비·연결의 관측 지점 | 증상별로 이벤트·로그·조건 중 첫 증거를 선택하고 가설 수정 | 이벤트·이전 로그·객체 필드 중 가설을 반박하는 증거 | [debug](https://kubernetes.io/docs/tasks/debug/) · [observability](https://kubernetes.io/docs/concepts/cluster-administration/observability/) |
| 54 · DYN-19 | Pod 종료와 연결 정리 | 종료 유예와 엔드포인트 변경 | 병렬 시간축으로 기존 연결과 새 연결의 결과를 따로 추적 | 종료 시각·엔드포인트 조건·기존 및 신규 연결 결과 | [pod-lifecycle](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/) · [endpoint-slices](https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/) |
| 55 · AUX-24 · 실습 | 삭제 요청과 Finalizer | API 객체의 삭제 대기 조건 | deletionTimestamp와 남은 키 비교. 담당 컨트롤러 부재 사례 포함 | deletionTimestamp·finalizers·정리 담당자 존재 여부 | [finalizers](https://kubernetes.io/docs/concepts/overview/working-with-objects/finalizers/) · [garbage-collection](https://kubernetes.io/docs/concepts/architecture/garbage-collection/) |
| 56 · DYN-15 · 실습 | 노드 장애와 대체 배치 | 노드 상태·테인트·축출·대체 조건 | 신호 단절과 실제 프로세스 종료를 구분하고 계획된 대피와 비교 | Lease 갱신·Ready 조건·테인트·대체 Pod UID | [nodes](https://kubernetes.io/docs/concepts/architecture/nodes/) · [leases](https://kubernetes.io/docs/concepts/architecture/leases/) · [taint-and-toleration](https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/) |
| 57 · DYN-16 | 제어 평면 장애와 서비스 지속 | 관리 API 접점과 저장소 합의, 기존 전달 경로 | 기존 연결·신규 연결·새 배포를 별도 검증하고 첫 장의 목표 상태로 돌아감 | 기존 연결·신규 연결·API 쓰기 결과를 독립 확인 | [architecture](https://kubernetes.io/docs/concepts/architecture/) · [high-availability](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/) · [configure-upgrade-etcd](https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/) |

## 6. 기존 예시 제거 및 자료 정합성

현행 저장소의 각 레코드에서 ‘쇼핑몰·주문·상품·장바구니·shop’ 중 하나라도 포함한 항목을 찾았다. 장별 정의 21/57개, 주제 16/16개, 실습 24/28개가 검토 대상이다. 검출 수는 자동 치환할 항목 수와 다르다. 기존 계획과 변경 이력은 보존한다.

| 범위 | 변경할 내용 |
|---|---|
| SYS·C1-01·DEP-01 | 기존 업무 시스템과 고객 경로를 제거한다. Kubernetes의 관리 범위, 컨테이너 실행 기반, 단일 노드 배치를 차례로 설명한다. 주소 호환용 DEP-02는 DEP-01의 비교 상태다. |
| data.json, elements-v3, relationships, topics, chapters, abstractions, learning | 제목·요약·SVG 텍스트·관계·실험·오답·FAQ를 같은 개념 단위로 검토한다. 바뀐 질문과 어울리지 않는 그림은 다시 구성한다. |
| server.js, atlas-topics.js, atlas-v3.js, app.js, chapters.js, atlas-learning.js, SVG 생성기 | 고정 문구와 추천 경로, 접근성 이름, 검색 인덱스, 도움말·초기 예시, 빌드 시 다시 삽입되는 문구를 정리한다. 이전 자료와 숨겨진 실험판도 별도 점검한다. |
| content/cka.json | 예시 네임스페이스는 lab, 배포는 web, 라벨은 app=web, Service는 web-svc, 호출자는 client처럼 역할로 이름을 정한다. 각 실습의 목적에 따라 분리한다. YAML과 명령, 선택자, DNS, 예상 결과, 정리 절차를 같이 변경한다. |
| 해시와 진도 | 기존 장 ID와 북마크는 보존한다. 사라진 노드 링크는 의미가 같은 대상이 있을 때만 대응하고 나머지는 해당 장 본문으로 이동한다. 이전 식별자는 호환 처리에만 남긴다. |

실습에서는 클러스터 범위·권한·부가 구성과 결과를 명시한다. 첫 Deployment의 replicas를 3으로 지정하면 후속 정적 예시도 3으로 맞춘다. 단일 복제본으로 충분한 독립 실습은 별도 조건을 밝힌다. 같은 이름의 기존 실습 리소스를 덮어쓰거나 이전 환경을 자동으로 정리하지 않는다.

### 실습과 관찰을 연결하는 방법

본문은 개념 → 그림 → 조건 변경 → 관찰 결과로 마무리한다. ‘실제 관찰’에서는 같은 상태를 볼 명령이나 필드를 보여준다. ‘CKA 실습’은 선택한 사람만 과제·힌트·성공 기준을 펼친다. 둘을 별도 필수 장으로 만들지 않는다.

- **DYN-07** · 준비 파일을 제거하기 전에 재시작 여부를 예측한다. 변경 전후 같은 Pod의 Ready와 restartCount, EndpointSlice 조건, 새 요청 결과를 비교한다. 복원 뒤 정상화까지 확인한다.
- **DYN-08** · 같은 클라이언트에서 이름 조회와 실제 연결을 따로 시도한다. 조회 성공만으로 HTTP 연결 성공을 추론하지 않도록 결과를 두 줄로 표시한다.
- **DYN-12** · 파일을 쓰고 같은 PVC를 사용하는 새 Pod에서 내용을 확인한다. Pod의 UID, 클레임과 파일 중 무엇이 유지됐는지 묻는다.
- **AUX-27** · 선언·관측 필드는 `kubectl get … -o yaml`, 조건과 이벤트는 `kubectl describe`, 직전 컨테이너 출력은 `kubectl logs --previous`에서 찾는다. 복수 컨테이너라면 관찰 대상을 명시한다. 로그가 남아 있지 않으면 별도 근거를 찾는다.

모의 결과와 실제 실행 결과를 표시로 구분한다. 실습 성공은 사용자가 확인했을 때만 기록한다. 기존 실습을 완료한 기록은 ID 기준으로 보존하고 비교 화면·실습을 닫으면 선택한 대상과 단계, 입력값, 확대 위치를 복원한다.

## 7. CKA 수행 역량과 실전 훈련

### 7.1 읽기와 실습을 연결하는 원칙

2026-12-13 확인 기준 [Linux Foundation 시험 안내](https://training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka/)와 [시험 FAQ](https://docs.linuxfoundation.org/tc-docs/certification/faq-cka-ckad-cks)는 Kubernetes v1.37 환경에서 명령줄로 수행하는 120분 시험과 합격선 66%를 안내한다. 아래 27개는 공개 교육과정의 세부 역량 수다. 실습 수, 사례 분포, 모의시험 배점과 준비도 목표는 Atlas의 편집 기준이다.

- **읽기** · 본문 57장과 각 장의 C4 탐색을 유지한다. L4의 시퀀스나 상태 전이에서 관찰할 필드를 선택하면 해당 실습을 펼친다. 실습은 축척에 추가하지 않는다.
- **따라 하기** · 기존 28개를 보강하고 P01~P12를 추가한다. 처음에는 완성 예제와 예상 출력을 제공하고, 재시도에서는 이름·수치·제약을 바꿔 목표와 성공 조건만 제시한다.
- **독립 진단** · D01~D30은 증상과 허용 변경 범위만 먼저 공개한다. 학습자가 가설과 증거를 기록한 뒤 힌트, 해설, 해당 L4 장면을 차례로 열 수 있다. 시도 후에는 틀린 가설을 배제한 근거까지 비교한다.
- **복습** · 총 70개 과제를 한 목록에서 관리한다. 한 과제가 여러 역량에 연결돼도 진도는 한 번만 센다. 틀린 과제는 다음 학습에서 다른 조건으로 다시 제시한다. 3회분 모의시험은 별도 평가이며 과제 수에 더하지 않는다.

### 7.2 공식 역량별 수행 기준

각 행의 첫 장에서 관련 과제를 찾을 수 있다. 추가 과제의 주 장은 아래 제작표에 지정한다. P·D 번호가 없는 행은 해당 장의 기존 실습을 보강한다. 모든 행은 실제 환경에서 확인할 결과를 갖는다.

| 영역·비중 | 세부 역량 | 장과 추가 과제 | 학습자가 남길 증거 |
|---|---|---|---|
| A1 구성 25% | RBAC 관리 | AUX-23 · AUX-08 · P01 | Role과 바인딩을 구성하고 동일 주체의 허용 작업과 금지 작업을 각각 확인한다. |
| A2 구성 | 설치 기반 준비 | DYN-01 · C2-03 · P02 | 호스트 통신, 런타임 소켓, cgroup 설정과 kubeadm 사전 점검 결과를 대조한다. |
| A3 구성 | kubeadm 생성·관리 | DYN-02 · DYN-01 · P03 | 초기화부터 네트워크 구성, 워커 참가·재참가까지 수행하고 워커에서 Pod를 실행한다. |
| A4 구성 | 클러스터 수명주기 | AUX-26 · DYN-18 · DYN-20 · P04 | 실제 업그레이드 전후 버전과 가용성을 확인한다. 별도 환경에서 백업 복구 후 API 객체를 대조한다. |
| A5 구성 | 고가용 제어 평면 | DEP-09 · AUX-11 · DYN-02 · P05 | 공통 API 주소와 다중 제어 평면을 구성하고 한 멤버 중단 중에도 새 객체를 생성·조회한다. |
| A6 구성 | Helm·Kustomize 설치 | C2-07 · P06 | 두 방식으로 각각 구성 요소를 설치하고 렌더링 결과, 실제 설정, 준비 상태를 대조한다. |
| A7 구성 | CRI·CNI·CSI | C2-03 · C2-04 · C2-05 · P07 | 컨테이너 시작, Pod 네트워크 준비, 볼륨 마운트에 관여한 구현체와 증거를 구분한다. |
| A8 구성 | CRD·Operator | AUX-29 · P08 | CRD와 Operator를 설치·설정하고 사용자 리소스 변경이 관리 대상에 반영되는지 확인한다. |
| W1 워크로드·배치 15% | 배포 갱신·롤백 | DYN-13 · AUX-03 | 실패한 버전을 되돌리고 리비전, 이미지와 가용 복제 수를 확인한다. |
| W2 워크로드·배치 | ConfigMap·Secret | AUX-17 | 환경 변수와 마운트 파일의 갱신 차이를 민감값 노출 없이 확인한다. |
| W3 워크로드·배치 | 자동 확장 | AUX-28 · DYN-17 | 메트릭과 요청량을 준비하고 부하 전후 HPA 조건과 실제 복제 수 변화를 확인한다. |
| W4 워크로드·배치 | 자가 복구 | DYN-07 · AUX-05 · AUX-06 · DYN-14 · P09 | 세 가지 probe의 실패 결과를 Ready, 재시작 횟수, Pod UID로 구별한다. |
| W5 워크로드·배치 | 승인·배치 조건 | AUX-20 · AUX-18 · AUX-12 · P10 | 할당량 거절과 배치 대기를 구분하고 제약을 충족한 노드 배정을 입증한다. |
| N1 서비스·네트워크 20% | Pod 간 연결 | DYN-11 · AUX-09 · C2-04 · P07 | 같은 노드와 다른 노드의 Pod IP로 각각 연결하고 경로 차이를 설명한다. |
| N2 서비스·네트워크 | NetworkPolicy | AUX-22 | 정책을 적용한 뒤 허용·차단 클라이언트와 필요한 DNS 통신을 각각 검사한다. |
| N3 서비스·네트워크 | Service 유형과 엔드포인트 | AUX-04 · DEP-13 · DYN-09 · P11 | 세 유형별 접근 위치와 포트를 선택하고 EndpointSlice 및 실제 응답을 대조한다. |
| N4 서비스·네트워크 | Gateway API | C3-13 | Gateway와 HTTPRoute를 연결하고 부모별 수락·참조 조건과 실제 호스트 요청을 확인한다. |
| N5 서비스·네트워크 | Ingress와 컨트롤러 | AUX-19 | IngressClass를 고르고 호스트·경로·TLS를 설정해 일치·불일치 요청 결과를 비교한다. |
| N6 서비스·네트워크 | CoreDNS | DYN-08 · D20 | 짧은 이름과 전체 도메인 이름을 조회하고 실습용 Corefile 수정 후 기존 이름도 재검사한다. |
| S1 스토리지 10% | 동적 공급 | C2-05 · AUX-07 · DYN-12 · P12 | StorageClass를 만들고 바인딩 모드별 소비 Pod 생성 시점과 PV 생성 시점을 비교한다. |
| S2 스토리지 | 유형·접근 모드·회수 정책 | AUX-21 · P12 | 지원되는 조합에서 마운트를 확인하고 Retain과 Delete의 PV 및 저장소 결과를 구분한다. |
| S3 스토리지 | PV·PVC 관리 | DYN-12 · AUX-21 | 정적 PV와 PVC를 연결하고 Pod 교체 후 같은 파일을 읽는다. |
| T1 장애 진단 30% | 클러스터·노드 | DYN-15 · AUX-27 · D01~D05 | Node 조건과 호스트 기록으로 원인을 좁히고 Ready 회복과 신규 배치를 확인한다. |
| T2 장애 진단 | 구성 요소 | DYN-16 · C2-02 · C2-03 · D06~D10 | API 접근, 새 객체 조정, 배정 중 멈춘 단계를 찾고 실제 재개를 입증한다. |
| T3 장애 진단 | 자원 사용량 관찰 | C2-07 · AUX-28 · D11~D14 | 노드·Pod 사용량을 정렬하고 요청량·제한·실측값을 구별해 병목 근거를 남긴다. |
| T4 장애 진단 | 컨테이너 출력 | AUX-16 · AUX-06 · AUX-27 · D15~D18 | 컨테이너와 현재·직전 실행을 구분해 오류 시점의 로그를 찾고 수정 후 재발 여부를 확인한다. |
| T5 장애 진단 | 서비스·네트워크 | AUX-27 · DYN-08 · DYN-09 · AUX-22 · D19~D26 | DNS, 대상 선택, 포트, 정책, 외부 경로를 분리하고 원래 호출 지점에서 재시험한다. |

### 7.3 신규 안내 실습 12개

| ID | 주 장 | 제작 범위와 제약 |
|---|---|---|
| P01 | AUX-23 | 지정 ServiceAccount에 한 네임스페이스의 Pod 조회 권한만 부여한다. 다른 네임스페이스와 삭제 권한을 검사한다. |
| P02 | DYN-01 | 초기 Linux VM에서 런타임과 kubelet의 호환 설정을 준비하고 사전 점검 실패 하나를 해결한다. |
| P03 | DYN-02 | 토큰 발급에서 워커 참가까지 진행하고 폐기 가능한 워커 한 대를 재등록한다. |
| P04 | AUX-26 | 지원되는 인접 마이너 버전으로 제어 평면과 워커를 순차 갱신한다. drain·복귀와 기존 앱 상태를 확인한다. |
| P05 | DEP-09 | 공통 엔드포인트 뒤에 제어 평면 3대를 구성한다. 한 대 중단·재개 전후 API 쓰기와 정족수를 확인한다. |
| P06 | C2-07 | 격리된 두 환경에서 같은 구성 요소를 Helm values와 Kustomize overlay로 각각 설치·변경·원복한다. |
| P07 | C2-03 | 볼륨이 있는 Pod와 원격 호출자를 준비한다. 런타임 상태, Pod IP 통신, 파일 쓰기를 각 인터페이스와 연결한다. |
| P08 | AUX-29 | 버전을 고정한 교육용 Operator를 설치하고 CR의 필드를 바꾼 뒤 조정 결과와 삭제 순서를 확인한다. |
| P09 | DYN-07 | 시작 지연, 준비 실패, 응답 정지를 따로 재현한다. 새 요청 대상 제외와 재시작을 구별한다. |
| P10 | AUX-20 | LimitRange·ResourceQuota, affinity·taint·toleration을 단계별 적용한다. 재시도에서 분산 배치와 우선순위 조건을 바꾼다. |
| P11 | AUX-04 | ClusterIP·NodePort·LoadBalancer를 비교한다. 외부 주소를 공급하는 환경에서만 외부 도달 성공을 채점한다. |
| P12 | C2-05 | 지원 CSI에서 즉시·지연 바인딩과 회수 정책을 실험한다. 접근 모드와 Filesystem·Block 지원 여부를 먼저 확인한다. |

### 7.4 독립 진단 30개

아래 원인은 제작자용이다. 각 번호는 별도 초기 상태에서 시작한다. 같은 증상은 서로 다른 원인으로 반복해 첫 명령을 외우는 습관을 줄인다.

| 연결 장 | 개별 사례 | 복구 확인 |
|---|---|---|
| DYN-15 | D01 kubelet 중단 · D02 런타임 중단 · D03 디스크 압박 | 조건 회복과 신규 Pod 실행 |
| C2-03 | D04 런타임 소켓 불일치 · D05 kubelet 설정 오류 | 서비스 재기동과 새 컨테이너 생성 |
| DYN-16 | D06 API 서버 정적 Pod 경로 오류 · D07 etcd 인증서 경로 오류 · D08 스케줄러 중단 | API 읽기·쓰기와 신규 배정 |
| C2-02 | D09 컨트롤러 관리자 중단 · D10 API 서버의 etcd 주소 오류 | 새 Deployment의 복제 수 수렴 |
| C2-07 | D11 메트릭 공급 중단 · D12 특정 노드 수집 실패 | 노드·Pod별 최신 표본 수집 |
| AUX-28 | D13 CPU 요청량 누락 · D14 HPA 대상 이름 오류 | 지표 계산과 부하에 따른 확장 |
| AUX-16 | D15 보조 컨테이너 설정 오류 · D16 초기화 컨테이너 실패 | 해당 로그와 전체 Pod 준비 완료 |
| AUX-06 | D17 시작 인자 오류 · D18 잘못된 liveness 경로 | 직전 로그 또는 이벤트로 판별하고 정해진 관찰 시간 동안 추가 재시작이 없는지 확인 |
| DYN-08 | D19 네임스페이스를 생략한 이름 · D20 Corefile 구성 오류 | 원래 호출자의 조회와 연결 |
| AUX-04 | D21 셀렉터 불일치 · D22 targetPort 오류 | 준비된 대상과 Service 응답 |
| AUX-22 | D23 DNS 송신 차단 · D24 수신 주체 라벨 오류 | 필요한 통신 허용과 나머지 차단 유지 |
| AUX-19 · C3-13 | D25 IngressClass 불일치 · D26 HTTPRoute 부모 참조 오류 | 지정 호스트·경로 응답과 처리 주체 확인 |
| DYN-12 | D27 StorageClass 이름 오류 · D28 PV 접근 모드 불일치 | 바인딩과 파일 읽기·쓰기 |
| AUX-20 | D29 노드 선택 조건 불일치 · D30 가용량을 초과한 요청 | 필수 제약을 지키며 배정·준비 완료 |

**D29 학습자 화면 예시** · “lab의 Deployment가 10분째 준비되지 않는다. 지정된 노드 풀에서 복제본 2개를 실행하라. 노드 라벨과 다른 워크로드는 유지한다.”

처음에는 증상만 보여준다. 첫 힌트는 Pod의 배정 여부, 두 번째는 이벤트와 노드 라벨 비교다. 해설은 DYN-05의 후보 노드 필터에서 탈락한 이유를 표시한다. 성공 조건은 지정 풀 배정, 준비된 복제본 2개, 금지된 변경 0건이다. 재시도에는 같은 증상의 D30을 섞어 판단 근거가 달라지는지 확인한다.

### 7.5 선수 지식과 실행 환경

필요한 순간에만 여는 짧은 설명 16개를 둔다. 각각 해당 장에서 실제로 만나는 출력 한 조각과 판독 질문 하나로 구성한다.

| 첫 연결 장 | 설명 4개씩 |
|---|---|
| DEP-01 | 파일 경로와 권한 · 프로세스와 종료 코드 · 표준 출력과 오류 · 파이프와 필터 |
| AUX-01 | YAML 들여쓰기와 자료형 · kubeconfig와 컨텍스트 · 네임스페이스와 리소스 범위 · JSONPath와 정렬 |
| AUX-09 | IP와 CIDR · 라우팅과 다음 홉 · 수신 포트와 TCP 연결 · DNS와 HTTP 호스트 |
| DYN-01 | SSH와 실행 호스트 · systemd와 journalctl · cgroup과 자원 단위 · 인증서와 유효기간 |

각 과제는 ID, 주 장, 역량, 대상 호스트·컨텍스트·네임스페이스, 권한, 필수 구성 요소와 버전, 초기 상태, 허용 변경, 목표, 단계별 힌트, 판정 방법, 초기화 절차를 기록한다.

- **환경 선택** · 기본 객체는 단일 노드, 노드 간 통신·배치는 다중 노드, 설치·업그레이드·제어 평면 장애·복구는 폐기 가능한 별도 VM에서 수행한다. HA 과제는 공통 API 주소와 제어 평면 3대가 필요하다. 부가 기능은 각 과제에서 사전 점검한다. 전제가 없으면 ‘환경 미충족’으로 표시한다.
- **기록** · 오프라인 HTML은 모의 출력과 명령 예시를 제공한다. 실제 명령은 학습용 터미널에서 실행한다. 정답 명령 문자열 대신 결과 상태, 금지된 변경, 관찰 기한으로 판정한다. 모의 완료·실제 자가 확인·독립 재시도 성공을 구분한다. 인증 정보나 원본 로그를 브라우저에 저장하지 않는다.
- **환경 복구** · 실습 전 대상을 확인하고 생성 자원만 정리한다. 노드·제어 평면 실험은 시작 전 VM 상태로 복원한다. 장애를 넣기 전 정상, 주입 직후 실패, 수정 후 성공을 같은 검사로 재현한다.
- **버전 관리** · 출시 전과 응시 직전에 공식 범위·버전·[허용 문서](https://docs.linuxfoundation.org/tc-docs/certification/certification-resources-allowed)를 재확인한다. AUX-26의 고정 v1.32.x 예시를 검증한 출발·목표 버전 쌍으로 교체한다. [kubeadm 업그레이드](https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-upgrade/)와 [HA 구성](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/) 절차를 해당 환경에서 재현하고 검증일을 기록한다.

### 7.6 모의시험과 준비도

각 회차는 120분, 100점으로 구성한다. 5개 영역에 각각 25·15·20·10·30점을 배정한다. 복합 과제는 판정 조건마다 한 영역에만 배점한다. 실제 시험 문항을 복제하지 않고 공개 역량에서 과제를 새로 만든다.

1. **1회차** · 기본 생성·설정과 단일 장애를 섞어 시간 배분과 실행 위치 실수를 기록한다.
2. **2회차** · 기존 리소스의 제약을 유지하며 변경하고, 비슷한 증상을 구별한다.
3. **3회차** · 처음 보는 환경과 이름으로 구성한다. 여러 호스트에서 작업하며 변경 전후 상태를 독립적으로 검증한다.

세 회차 모두 시작 전에 환경을 점검한다. 시험 중에는 Atlas 힌트와 풀이를 숨기고 공식 허용 자료만 사용한다. 종료 후 영역별 점수, 소요 시간, 놓친 증거, 원리로 돌아가는 링크를 제시한다. 내부 준비도 목표는 서로 다른 두 회차 연속 80점 이상과 미해결 과제의 무힌트 재수행 성공이다. 실제 합격 여부를 예측하는 점수로 표시하지 않는다.

## 8. 구현 순서와 완료 기준

1. **개념·근거 확정**. 57개 항목에 공식 근거 절, 한국어 정의, 선수 개념, 관찰 가능한 결과, 전제, 구현별 차이를 기록한다. 문서 버전과 실습 환경을 정하고 일치 여부를 확인한다.
2. **한 가지 목차**. 첫 화면·목차·하단 버튼·단축키·부별 도입·실습 추천·최근 위치가 동일한 순서 정의를 사용하게 한다. 기존 장 수와 실습의 소속은 ID로 검증한다. 이전 계획의 서버 장에서 전체 구성으로 가는 링크는 이번 순서에 맞게 갱신한다.
3. **공유 구조 정의**. 한 실행 단위를 여러 장에서 공유할 수 있도록 시스템·실행 단위·내부 기능을 연결한다. 현재 입력·출력 각 하나, 내부 기능 세 개, 실험 필드 세 개에 묶인 구조를 가변 목록으로 변경한다. 관계마다 출발·도착·동사·관계 종류를 둔다. API 객체와 프로세스 타입을 섞으면 빌드 단계에서 알린다.
4. **시각화 제작**. 기존 SVG 엔진과 시퀀스 재생을 재사용한다. [System Pattern Atlas](https://github.com/turastory/system-pattern-atlas/tree/main/src/shared/sim)의 대상 옆 수치와 상태 강조, [UI Pattern Atlas](https://github.com/ydj515/ui-pattern-atlas/blob/main/src/entities/pattern/ui/thumbnail-motion.css)의 대표 정지 장면을 참고한다. 구조는 정지 상태로도 읽혀야 한다. 순서·조건·반복·동시성에 맞춰 시퀀스, 판정표, 제어 루프, 병렬 시간축을 선택한다. 구조를 확대할 때 선택한 실행 단위와 관련 없는 맥락으로 이동하지 않는다.
5. **실습 검증**. 먼저 D29와 D30으로 같은 증상에서 다른 원인을 판별하고 본문으로 복귀하는 과정을 검증한다. 이어 구성·장애 진단부터 기존 실습을 보강하고 안내 실습과 독립 진단을 완성한다. 27개 역량마다 독립 수행 증거를 확보한 뒤 모의시험 3회를 편성한다.
6. **통합 검수**. 57장과 70개 과제의 연결을 한 변경 묶음으로 검토한다. 과거 계획서·호환 키를 제외하고 사용자에게 보이는 화면과 오프라인 결과물에서 기존 업무 사례가 노출되지 않아야 한다. 이름 변경 후 모든 참조·선택자와 출력 예시를 대조한다. 4개 화면 크기, 모션 감소, 키보드, 오프라인, 기존 직접 링크와 복귀를 검사한다.

### 출시 전 확인할 연결

- 57장마다 공식 근거, 관찰 대상, 모의·실제 구분이 있다. 기존 28개 실습의 소속과 진도 키가 한 번씩 대응한다.
- 27개 역량에서 과제로, 과제에서 본문으로 양방향 이동한다. 과제 70개에 고유 ID와 주 장이 있다. 선수 설명 16개와 모의시험 3회는 본문·실습 진도에 중복 산입하지 않는다.
- 실습별 검증 환경과 성공·실패 사례를 기록한다. 주석 예시, 모의 출력, 환경 미충족만으로 실제 수행 검증을 통과시킬 수 없다. 회차별 배점 합계와 제한 시간, 힌트 비노출, 종료 후 오답 복귀를 검사한다.
- C3-01~15 각각에 본문 진입점과 동일한 실행 단위로 돌아가는 경로가 있다. 확대 전후에 관련 없는 장으로 이동하지 않는다.
- 단일 노드·워커 증설·제어 평면 장애·외부 etcd 전환에서 투표 멤버 수와 API 접근, 워크로드 상태가 독립적으로 변한다.
- 같은 노드와 원격 노드, 외부 LB와 직접 대상, L2와 BGP 전환에서 해당 구성에 없는 홉이 사라진다. DNS 응답 이후의 데이터 경로에 DNS 서버가 남지 않는다.
- 종료 시간축은 두 경로의 선후가 다른 경우를 모두 보여준다. 모션을 꺼도 사건의 순서와 불확실성, 마지막 확인 근거가 읽힌다.

### 학습 성과 검토 질문

- 준비된 Pod가 2개라는 정보만으로 대체 생성이 필요한지 결정할 수 있는가?
- Pod 객체 생성, 노드 배정, 컨테이너 시작, 준비 완료를 어떤 필드로 구분하는가?
- Service의 연결 대상 목록을 조정하는 프로그램과 패킷을 전달하는 주체는 각각 무엇인가?
- 제어 평면에 문제가 있어도 기존 연결이 유지될 수 있는 이유와 추가로 확인할 근거는 무엇인가?

각 답에는 담당 주체, 판단 조건과 확인 근거가 들어가야 한다. 순차 이동이 정상이어도 이 질문에 답하기 어려운 장은 원인과 결과의 연결을 다시 편집한다.

### 설계 근거

[Kubernetes Concepts](https://kubernetes.io/docs/concepts/) · [Cluster Architecture](https://kubernetes.io/docs/concepts/architecture/) · [Controllers](https://kubernetes.io/docs/concepts/architecture/controller/) · [Kubernetes Objects](https://kubernetes.io/docs/concepts/overview/working-with-objects/) · [C4 System Context](https://c4model.com/diagrams/system-context) · [Container](https://c4model.com/diagrams/container) · [Component](https://c4model.com/diagrams/component) · [Dynamic](https://c4model.com/diagrams/dynamic) · [Deployment](https://c4model.com/diagrams/deployment)
