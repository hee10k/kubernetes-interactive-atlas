# Kubernetes Interactive Atlas 전면 재작업 계획

2026-12-14 · 설계 검토안 · [기준 커밋 27a4783](https://github.com/hee10k/kubernetes-interactive-atlas/tree/27a478345e007dff61c63054d914e73c97629863) · 기존 계획과 분리한 새 문서

## 1. 제품 목표와 검수 원칙

학습자가 도식을 닫고도 **누가 무엇을 요청했는지, 어느 프로그램이 판단했는지, 실제로 바뀐 상태를 어떻게 확인할지** 설명할 수 있게 한다. 입문자는 처음부터 순서대로 읽고, 운영자는 증상이나 공식 용어를 검색해 같은 그림에서 원인과 증거를 찾는다. 쇼핑몰 같은 별도 업무 도메인은 도입하지 않는다.

**이번 의사결정**은 8부 57개 학습 주소를 유지하고 순서와 본문을 다시 설계하는 것이다. 57개는 호환의 기준이다. 같은 답을 가르치는 두 화면은 통합하고 과거 주소를 해당 소주제에 연결한다. 새 장이 필요하면 기존 장에서 다룰 수 없는 선수 지식과 평가 과제를 먼저 명시한다.

|기준 버전에서 확인한 사실|재작업 결정|통과 증거|
|---|---|---|
|L1 한 장의 기본 구조를 8개 기능 강조에 재사용|장별로 외부 관계와 질문을 선정한다. 전체 플랫폼 지도는 처음과 전체 보기에서만 사용|장 이름을 가리고도 강조된 관계로 질문을 구분|
|대표 본문은 시스템 맥락 1, 실행 구조 6, 내부 구성 2, 시퀀스 19, 개념도 25, 배치도 4|기존 29개 보조 도식을 해당 층의 근거로 편입하고 별도 학습 단계를 없앤다|모든 목차 진입에서 현재 위치와 다음 목적지가 하나씩 표시|
|15f6f2b와 비교해 원본 SVG 46개가 동일하고 11개가 달라짐|57개 모두 새 스토리보드 작성. 변경된 11개도 같은 검수 적용|전후 그림, 유지한 요소의 이유, 삭제한 중복, 학습 근거 기록|
|현재 L3는 세 기능 상자에 의존하며 L4에 182개 관찰 조건이 있음|조건 수와 화면 수는 회귀 지표로 남긴다. 구조와 애니메이션은 원인에 따라 다시 제작|상태 전이 기록과 실제 판독 과제로 의미 확인|
|공식 링크 111회, 고유 URL 68개|링크별 본문 대조 및 누락 검토를 구현 전 수행|문장과 그림의 각 주장에 근거 절, 확인 버전, 확인일 기재|

현재 수치는 저장소의 [과정](../content/course.json), [장별 데이터](../content/chapters.json), [도식](../data.json), [장면 생성](../chapters.js), [맥락 생성](../architecture.js)을 조사한 결과다. 이 문서의 장별 표는 구현 사양 초안이다. 68개 문서와 모든 그림을 대조하는 내용 검수는 아직 수행 전이다.

## 2. 한 장을 읽는 방식

### 같은 대상을 확대하는 네 화면

|화면|답할 질문|도식 규칙|배제할 오류|
|---|---|---|---|
|L1 시스템 맥락|누가 어떤 결과를 기대하나|Kubernetes를 하나의 시스템으로 그린다. 요청자, 외부 시스템, 관리 대상, 이용자의 관계에 동사를 쓴다. 앱 사용자는 앱에 연결한다|내부 데몬, API 필드, 8개 버튼 반복, 사용자 트래픽을 관리 API로 연결|
|L2 실행 구조|어떤 실행 단위가 역할을 나누나|L1 시스템을 열어 실제 프로세스와 저장소를 보여준다. 통신 방향과 목적을 쓰고 L3 확대 대상을 선택한다|Pod·Service·PVC·YAML을 실행 프로그램처럼 표시, 물리 서버와 프로세스를 같은 종류로 표현|
|L3 내부 구성|선택한 단위 안에서 무엇이 판단하나|L2에서 선택한 단위 하나의 내부만 펼친다. 입력·처리·저장·출력 관계를 선으로 잇고 외부 협력자는 테두리 밖에 남긴다|여러 실행 단위의 기능을 한 상자에 섞기, 일률적인 세 카드, 근거 없는 내부 모듈 이름|
|L4 동작 원리|조건을 바꾸면 어느 관측값이 왜 달라지나|코드 계층을 대체한 학습용 동적 보기다. 시퀀스·상태도·시간축·필터·경로·수명선 중 선택한다|모든 장을 같은 표로 끝내기, 시간 순서를 보장하지 않는 작업을 직렬로 고정|

L1~L3의 근거는 [System Context](https://c4model.com/diagrams/system-context), [Container](https://c4model.com/diagrams/container), [Component](https://c4model.com/diagrams/component)다. L4는 [Dynamic diagram](https://c4model.com/diagrams/dynamic)을 참고한 Atlas 확장이다. C4 Container는 독립 실행 단위 또는 저장소를 가리킨다. Kubernetes의 컨테이너 용어와 첫 등장 시 구분한다. 배치 위치는 [Deployment diagram](https://c4model.com/diagrams/deployment)으로 분리한다.

**공통 기반과 장별 설계의 경계**. 같은 Kubernetes 시스템과 실행 단위는 일관된 좌표와 이름을 재사용한다. 장별로 외부 계약, 확대할 실행 단위, 인과관계, 실패 시나리오와 확인 증거를 직접 저작한다. L1 관계가 같으면 해당 관계를 공유하고 장 전환 시 달라진 질문부터 보여준다. 기능 이름이나 색만 바꾼 사본을 만들지 않는다. 내부 구현을 공식 개념 문서에서 확인할 수 없으면 버전을 고정한 프로젝트 소스·구현체 문서를 인용한다. 논리적 책임을 요약한 그림에는 ‘개념 모델’을 붙인다.

### 탐색 규칙

1. **목차와 이전 장·다음 장, 대괄호 키**는 하나의 과정 순서를 공유한다. 직접 진입은 대표층으로 열린다. C1-01은 L1, C2-01은 L2, C3 계열은 L3, 동작 중심 장은 L4가 기본이다. AUX와 DEP는 표의 질문에 맞춰 대표층을 지정한다. 예컨대 AUX-04는 L2와 대상 관계도, DEP-03은 L2와 배치도를 함께 연다.
2. **상단은 항상 같은 네 층과 이전 단계·다음 단계**를 유지한다. 현재 장·층·확대 대상을 표시하고 다음 버튼에 도착할 층 또는 장 제목을 쓴다. 순차 탐색은 L1 → L2 → L3 → L4 → 다음 장 L1, 역방향도 대칭이다. 첫 장과 마지막 장의 끝 버튼은 비활성 상태로 남긴다. 한 화면에 같은 이동 버튼을 여러 번 넣지 않는다.
3. **도식 선택은 같은 장에 머문다.** 프로그램을 고르면 선택 대상을 유지하고 L3에서 선택한 프로그램을 연다. L4에서 돌아오면 선택한 조건·확대·스크롤·포커스를 복구한다. 확장 가능한 프로그램만 드릴다운 표시를 붙인다. 지원하지 않는 대상은 해설과 관련 장 링크로 구분한다.
4. **배치·객체 관계·실습은 보조 보기**다. 원래 장과 층을 유지한 채 열고 ‘원래 그림으로’로 복귀한다. DEP-01은 서버 한 대의 직접 실행과 컨테이너 실행 비교를 통합한다. DEP-02는 비교 상태로 연결한다. DEP-03의 서버 한 대 비교는 닫으면 DEP-03으로 돌아온다. DEP-09의 HA와 DEP-13의 NodePort는 각각 운영·네트워킹에서 다룬다.
5. **과거 링크와 학습 기록**을 이관한다. 원본 68개 참조와 보관 경로, 기존 노드·시퀀스 해시, 뒤로·앞으로, 새로고침을 대조한다. 대표층이 바뀌어도 완료·북마크·시험 응답을 유지한다. 의미가 있는 이동만 히스토리에 넣고 재생 프레임은 기록하지 않는다.

## 3. 57장 재설계 명세와 새 학습 순서

표의 번호가 순차 읽기 순서다. 링크는 기존 ID와 공식 문서 출발점을 겸한다. L1 열은 공통 주체인 Kubernetes와 관계를 맺는 사람·시스템을 뜻한다. L2는 주요 협력자, L3는 그중 하나의 내부, L4는 직접 바꿔 볼 조건이다. 마지막 열을 읽고 예측을 확인할 수 있어야 한 장이 끝난다.

주요 이동은 AUX-15를 워크로드 설계로, AUX-12·20을 배정 앞으로, C2-03을 Pod 시작 앞으로, DYN-13을 배포 흐름 끝으로 옮기는 것이다. 롤링 업데이트에서는 준비 조건과 가용 수까지만 다루고 실제 트래픽 제외는 4부에서 이어간다. 네트워크는 Pod 간 도달 → 서비스 대상 → 이름 → 전달 → 외부 노출 → 정책 순서로 읽는다.


### 1부 · 플랫폼의 역할과 실행 환경

|순서와 기존 ID|질문과 공식 자료|L1 외부 관계|L2 실행 구조|L3 확대 대상과 내부|L4 시각화와 조작|확인할 증거|
|---|---|---|---|---|---|---|
|01 · `C1-01`|누가 Kubernetes에 무엇을 맡기나<br>[overview](https://kubernetes.io/docs/concepts/overview/)|개발자·운영자·CI와 앱 사용자|API 서버·etcd·컨트롤러 관리자·노드 에이전트|API 서버의 요청 처리와 상태 조회|배포 요청과 앱 이용 경로를 갈라 관리 API 장애 시 영향 예측|기존 연결과 관리 요청의 결과|
|02 · `DEP-01`|이미지가 같으면 실행 환경도 같을까<br>[containers](https://kubernetes.io/docs/concepts/containers/) · [container-runtimes](https://kubernetes.io/docs/setup/production-environment/container-runtimes/)|빌드 도구와 이미지 저장소|노드 에이전트·런타임·레지스트리|containerd 예시의 콘텐츠 저장소와 스냅샷|한 서버 위에서 직접 실행과 이미지 실행을 겹쳐 파일 변경층 비교|이미지 ID와 실행 인스턴스 ID|
|03 · `DEP-03`|서버가 클러스터에 참여한다는 의미<br>[architecture](https://kubernetes.io/docs/concepts/architecture/)|관리자와 서버 제공자|API 서버·kubelet·런타임|kubelet의 등록과 상태 보고|같은 서버에 역할을 겹친 뒤 작업 노드를 추가해 관리 범위 비교|노드 목록과 상태|
|04 · `C2-01`|선언적 제어와 조정 루프<br>[controller](https://kubernetes.io/docs/concepts/architecture/controller/) · [architecture](https://kubernetes.io/docs/concepts/architecture/)|개발자의 유지 요청과 사용자에게 제공되는 앱|API 서버·컨트롤러 관리자·스케줄러·kubelet|컨트롤러 관리자의 캐시·작업 큐·ReplicaSet 조정기|목표 3에서 C 손실 후 D 생성, 준비 지연과 부족 구분|spec.replicas와 현재·준비 수|

### 2부 · 객체와 워크로드 설계

|순서와 기존 ID|질문과 공식 자료|L1 외부 관계|L2 실행 구조|L3 확대 대상과 내부|L4 시각화와 조작|확인할 증거|
|---|---|---|---|---|---|---|
|05 · `AUX-01`|선언과 관측 결과를 어디서 읽나<br>[working-with-objects](https://kubernetes.io/docs/concepts/overview/working-with-objects/) · [api-concepts](https://kubernetes.io/docs/reference/using-api/api-concepts/)|작성자와 자동화 도구|kubectl·API 서버·etcd|API 서버의 리소스 처리기와 저장 계층|객체 단면에서 spec 변경과 status 갱신을 시간차로 표시|세대와 관측 상태|
|06 · `AUX-02`|이름과 선택 조건은 어떻게 다른가<br>[namespaces](https://kubernetes.io/docs/concepts/overview/working-with-objects/namespaces/) · [labels](https://kubernetes.io/docs/concepts/overview/working-with-objects/labels/)|서로 다른 팀의 관리 범위|클라이언트·API 서버·컨트롤러 관리자|API 서버의 범위 해석과 목록 필터|두 네임스페이스에 같은 이름을 놓고 라벨 교차 선택|조회 범위와 선택 개수|
|07 · `AUX-16`|왜 컨테이너를 Pod로 묶나<br>[pods](https://kubernetes.io/docs/concepts/workloads/pods/) · [init-containers](https://kubernetes.io/docs/concepts/workloads/pods/init-containers/) · [sidecar-containers](https://kubernetes.io/docs/concepts/workloads/pods/sidecar-containers/)|앱과 보조 프로세스를 함께 배포하는 개발자|kubelet·CRI 런타임|런타임의 Pod 샌드박스와 컨테이너 관리|공유 주소와 선택적 볼륨 마운트, 개별 재시작 비교|Pod UID와 컨테이너별 재시작 수|
|08 · `AUX-15`|어떤 실행 형태가 필요한가<br>[controllers](https://kubernetes.io/docs/concepts/workloads/controllers/) · [statefulset](https://kubernetes.io/docs/concepts/workloads/controllers/statefulset/) · [daemonset](https://kubernetes.io/docs/concepts/workloads/controllers/daemonset/) · [job](https://kubernetes.io/docs/concepts/workloads/controllers/job/) · [cron-jobs](https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/)|상시 서비스·노드 작업·배치 작업 작성자|API 서버·컨트롤러 관리자|관리자 안의 워크로드별 조정기|노드 추가와 작업 완료를 각각 적용해 Deployment·StatefulSet·DaemonSet·Job·CronJob 비교|소유자와 완료 조건|
|09 · `AUX-03`|배포 버전과 복제 수는 누가 유지하나<br>[deployment](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) · [replicaset](https://kubernetes.io/docs/concepts/workloads/controllers/replicaset/)|개발자의 릴리스 선언|API 서버·컨트롤러 관리자|Deployment와 ReplicaSet 조정기의 책임|소유 관계와 라벨 선택을 다른 선으로 표시하고 이미지 변경 시 새 집합 분기|ownerReferences와 리비전|
|10 · `AUX-17`|설정이 언제 앱에 반영되나<br>[configmap](https://kubernetes.io/docs/concepts/configuration/configmap/) · [secret](https://kubernetes.io/docs/concepts/configuration/secret/)|설정 관리자와 앱 작성자|API 서버·kubelet·앱|kubelet의 설정 조회와 볼륨 투영|환경 변수와 파일 갱신 시차를 나란히 비교, subPath 예외 표시|컨테이너 안의 실제 값|
|11 · `AUX-18`|예약 기준과 사용 상한은 어떻게 다른가<br>[manage-resources-containers](https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/) · [pod-qos](https://kubernetes.io/docs/concepts/workloads/pods/pod-qos/)|팀의 자원 요구와 운영자의 용량 계획|스케줄러·kubelet·런타임|스케줄러의 NodeResourcesFit|요청량에 따른 배치 가능성, 실행 후 CPU 제한과 메모리 압박을 분리|Events·종료 이유·사용 지표|

### 3부 · 요청 접수부터 배포와 교체까지

|순서와 기존 ID|질문과 공식 자료|L1 외부 관계|L2 실행 구조|L3 확대 대상과 내부|L4 시각화와 조작|확인할 증거|
|---|---|---|---|---|---|---|
|12 · `C2-02`|누가 클러스터 상태를 공유하나<br>[architecture](https://kubernetes.io/docs/concepts/architecture/) · [api-concepts](https://kubernetes.io/docs/reference/using-api/api-concepts/)|운영 도구와 클러스터|API 서버·etcd·스케줄러·컨트롤러 관리자|API 서버의 저장 처리와 변경 통지|API 허브 위에 기록자와 관측자를 차례로 강조|각 주체가 변경하는 필드|
|13 · `DYN-03`|적용 성공이 실행 성공을 뜻하나<br>[api-concepts](https://kubernetes.io/docs/reference/using-api/api-concepts/) · [server-side-apply](https://kubernetes.io/docs/reference/using-api/server-side-apply/)|선언 도구의 제출과 응답|kubectl·API 서버·etcd|API 서버의 검증과 필드 관리|잘못된 요청과 저장 성공을 분기하고 응답선에서 정지|응답과 실제 객체 존재|
|14 · `DYN-04`|한 선언에서 여러 객체가 생기는 이유<br>[deployment](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) · [controller](https://kubernetes.io/docs/concepts/architecture/controller/)|자동 배포 도구의 단일 요청|API 서버·컨트롤러 관리자|두 조정기의 독립 작업 큐|이벤트 시퀀스로 새 ReplicaSet과 Pod의 생성 요청을 분리|생성 시각과 소유 관계|
|15 · `AUX-12`|배치할 여유는 어떻게 계산하나<br>[manage-resources-containers](https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/) · [scheduling-framework](https://kubernetes.io/docs/concepts/scheduling-eviction/scheduling-framework/)|자원 요청자와 서버 제공자|API 서버·스케줄러|스케줄러의 노드 캐시와 자원 필터|노드별 할당 가능량에서 기예약분을 빼고 요청량 슬라이더 적용|allocatable과 요청량 합계|
|16 · `AUX-20`|필수 조건과 선호 조건은 어떻게 다른가<br>[assign-pod-node](https://kubernetes.io/docs/concepts/scheduling-eviction/assign-pod-node/) · [taint-and-toleration](https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/) · [topology-spread-constraints](https://kubernetes.io/docs/concepts/scheduling-eviction/topology-spread-constraints/)|운영자의 전용 서버 정책|API 서버·스케줄러|스케줄러의 친화성·테인트 필터와 점수 플러그인|조건별 후보 탈락과 점수 순위 분리, toleration만으로 배정되지 않음 확인|FailedScheduling 사유|
|17 · `DYN-05`|후보가 실제 배정으로 바뀌는 순간<br>[kube-scheduler](https://kubernetes.io/docs/concepts/scheduling-eviction/kube-scheduler/) · [scheduling-framework](https://kubernetes.io/docs/concepts/scheduling-eviction/scheduling-framework/)|배치 대기 중인 앱 작성자|스케줄러·API 서버·kubelet|스케줄러의 스케줄링 주기와 바인딩 주기|필터 결과부터 바인딩까지 추적하고 후보 없음에서 재시도|spec.nodeName|
|18 · `C2-03`|노드에서 누가 실행을 준비하나<br>[container-runtimes](https://kubernetes.io/docs/setup/production-environment/container-runtimes/) · [architecture](https://kubernetes.io/docs/concepts/architecture/)|운영자와 이미지 제공자|kubelet·런타임·노드 플러그인|kubelet의 Pod 작업자·볼륨 관리·런타임 관리|서로 다른 인터페이스의 책임을 겹쳐 CRI·CNI·CSI 장애 위치 구별|노드 이벤트와 런타임 상태|
|19 · `DYN-06`|배정 뒤 실행까지 어디서 지연되나<br>[pod-lifecycle](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/) · [container-runtimes](https://kubernetes.io/docs/setup/production-environment/container-runtimes/)|개발자와 사설 레지스트리|kubelet·런타임·이미지 저장소|kubelet의 동기화와 시작 판단|샌드박스·이미지·초기화 단계를 추적하고 이미지 인증 실패 삽입|Waiting 이유와 이벤트|
|20 · `AUX-05`|Running인데 요청을 못 받는 이유<br>[pod-lifecycle](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/) · [probes](https://kubernetes.io/docs/concepts/workloads/pods/probes/)|상태를 확인하는 운영자와 서비스 사용자|kubelet·API 서버|kubelet의 검사기와 상태 관리자|Phase와 Ready를 두 축으로 전환|상태 조건과 컨테이너 상태|
|21 · `AUX-06`|같은 Pod 안에서 왜 재시작하나<br>[pod-lifecycle](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/)|오류를 조사하는 앱 개발자|kubelet·런타임|kubelet의 재시작 판단과 대기 관리|반복 종료 사이의 대기 간격과 이전 로그 표시|lastState와 이전 로그|
|22 · `DYN-14`|삭제된 Pod의 신원은 유지되나<br>[pod-lifecycle](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/) · [controller](https://kubernetes.io/docs/concepts/architecture/controller/)|복제본을 관리하는 운영자|API 서버·컨트롤러 관리자·kubelet|ReplicaSet 조정기의 활성 집합 판정|기존 종료와 신규 생성을 겹친 시간축에 배치|이전·새 UID와 소유자|
|23 · `DYN-13`|새 버전이 준비되지 않으면 어떻게 되나<br>[deployment](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) · [probes](https://kubernetes.io/docs/concepts/workloads/pods/probes/)|릴리스 담당자와 서비스 이용자|API 서버·컨트롤러 관리자|Deployment 조정기의 진행·가용성 판정|두 버전의 수를 막대로 표시하고 교체 한도·정체·롤백 비교|rollout 상태와 리비전|

### 4부 · 서비스 발견과 실제 패킷

|순서와 기존 ID|질문과 공식 자료|L1 외부 관계|L2 실행 구조|L3 확대 대상과 내부|L4 시각화와 조작|확인할 증거|
|---|---|---|---|---|---|---|
|24 · `AUX-09`|노드·Pod·가상 주소는 왜 다른가<br>[services-networking](https://kubernetes.io/docs/concepts/services-networking/) · [service](https://kubernetes.io/docs/concepts/services-networking/service/)|앱 호출자와 네트워크 운영자|노드 런타임·네트워크 에이전트·서비스 프록시|네트워크 에이전트의 주소·경로 관리 예시|Pod 교체 전후 주소 수명을 투명 레이어로 비교|Pod IP·노드 IP·ClusterIP|
|25 · `DYN-11`|다른 노드의 Pod에 어떻게 도착하나<br>[services-networking](https://kubernetes.io/docs/concepts/services-networking/)|서로 통신하는 두 앱|양쪽 노드의 네트워크 에이전트와 커널|송신 노드 커널의 경로 탐색과 전달|직접 라우팅과 터널 예시에서 내부·외부 헤더 비교|경로와 목적지 IP|
|26 · `AUX-04`|고정 주소 뒤의 대상은 누가 정하나<br>[service](https://kubernetes.io/docs/concepts/services-networking/service/) · [endpoint-slices](https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/)|호출 앱과 배포자|API 서버·컨트롤러 관리자·서비스 프록시|EndpointSlice 조정기의 대상 선택|라벨을 바꾸면 대상 집합이 바뀌는 과정|EndpointSlice 주소|
|27 · `DYN-07`|준비 상태가 바뀌면 어디까지 전달되나<br>[probes](https://kubernetes.io/docs/concepts/workloads/pods/probes/) · [endpoint-slices](https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/)|사용자와 점검 중인 앱|kubelet·API 서버·컨트롤러 관리자·프록시|kubelet의 readiness 검사기|검사 실패부터 대상 조건과 새 연결 변화까지 지연 표시|ready 조건과 기존 연결|
|28 · `DYN-08`|이름 조회와 앱 호출은 어떻게 다른가<br>[dns-pod-service](https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/)|이름으로 접속하는 앱|리졸버·CoreDNS·API 서버|CoreDNS의 kubernetes 플러그인과 캐시 예시|일반 Service와 헤드리스 응답 비교 후 별도 연결|조회 결과와 접속 결과|
|29 · `C2-04`|설정 변경과 패킷은 같은 길을 가나<br>[services-networking](https://kubernetes.io/docs/concepts/services-networking/) · [virtual-ips](https://kubernetes.io/docs/reference/networking/virtual-ips/)|운영자 요청과 클라이언트 트래픽|API 서버·kube-proxy·노드 커널|kube-proxy의 관측과 규칙 동기화|제어선과 데이터선을 따로 켜고 규칙 반영 지연 비교|대상 목록과 실제 규칙|
|30 · `DYN-09`|가상 주소에서 어떤 백엔드를 선택하나<br>[virtual-ips](https://kubernetes.io/docs/reference/networking/virtual-ips/)|서비스 주소로 연결하는 앱|클라이언트·노드 데이터 경로·백엔드|Linux 예시의 NAT와 연결 추적|새 연결과 기존 연결의 목적지 변환 비교|변환 전후 주소와 포트|
|31 · `AUX-19`|서비스를 어디까지 공개할까<br>[service](https://kubernetes.io/docs/concepts/services-networking/service/) · [ingress](https://kubernetes.io/docs/concepts/services-networking/ingress/)|내부 호출자·외부 사용자·인프라 제공자|로드밸런서 구현체·진입 프록시·백엔드|진입 프록시의 호스트와 경로 매칭|Service 유형과 Ingress 라우팅을 독립 축으로 비교|주소 할당과 HTTP 응답|
|32 · `DEP-13`|외부 요청에 NodePort가 꼭 필요한가<br>[service](https://kubernetes.io/docs/concepts/services-networking/service/) · [virtual-ips](https://kubernetes.io/docs/reference/networking/virtual-ips/)|외부 LB와 접속 사용자|LB·노드 프록시·백엔드|서비스 프록시의 노드 포트와 로컬 대상 처리|노드 경유와 구현체별 직접 전달 경로 비교|노드 포트 값과 대상 위치|
|33 · `C3-13`|경로 선언을 누가 실제로 적용하나<br>[gateway](https://kubernetes.io/docs/concepts/services-networking/gateway/)|인프라 담당자와 앱 팀|Gateway 컨트롤러·프록시·API 서버|컨트롤러의 클래스 선택·경로 연결·상태 반영|Route 연결 거절과 허용을 전환한 후 프록시 전달 확인|Accepted·ResolvedRefs·Programmed의 소속|
|34 · `AUX-22`|정책이 허용한 통신은 무엇인가<br>[network-policies](https://kubernetes.io/docs/concepts/services-networking/network-policies/)|서로 다른 팀의 앱|정책 에이전트·노드 데이터 경로|에이전트의 선택자 해석과 규칙 작성 예시|송신과 수신 허용 행렬, 정책 집행 지원 전제 표시|같은 요청의 성공·차단 결과|

### 5부 · 저장소 요청과 데이터 수명

|순서와 기존 ID|질문과 공식 자료|L1 외부 관계|L2 실행 구조|L3 확대 대상과 내부|L4 시각화와 조작|확인할 증거|
|---|---|---|---|---|---|---|
|35 · `AUX-07`|앱과 데이터의 수명이 왜 다른가<br>[volumes](https://kubernetes.io/docs/concepts/storage/volumes/) · [persistent-volumes](https://kubernetes.io/docs/concepts/storage/persistent-volumes/) · [storage-classes](https://kubernetes.io/docs/concepts/storage/storage-classes/)|앱 팀과 저장소 제공자|API 서버·컨트롤러 관리자·스토리지 공급기|PV 조정기의 요구 조건 대조와 바인딩|Pod와 PVC를 각각 지워 보고 정적 공급과 동적 공급 구분|PVC 상태와 연결된 PV|
|36 · `C2-05`|저장소를 누가 실제로 생성하나<br>[persistent-volumes](https://kubernetes.io/docs/concepts/storage/persistent-volumes/) · [volumes](https://kubernetes.io/docs/concepts/storage/volumes/)|인프라 담당자와 스토리지 백엔드|외부 프로비저너·CSI 드라이버·API 서버|외부 프로비저너의 요청 감시와 공급 처리|즉시 공급과 첫 소비자 대기 시점 비교|StorageClass와 PVC 이벤트|
|37 · `DYN-12`|Bound인데 왜 시작되지 않나<br>[persistent-volumes](https://kubernetes.io/docs/concepts/storage/persistent-volumes/) · [volumes](https://kubernetes.io/docs/concepts/storage/volumes/)|앱과 볼륨 제공자|kubelet·CSI 노드 플러그인·백엔드|kubelet의 목표 마운트 상태와 조정기|드라이버에 따라 생략되는 연결·스테이징과 게시 단계 구분|FailedMount와 실제 파일 확인|
|38 · `AUX-21`|볼륨을 해제하면 무엇이 남나<br>[persistent-volumes](https://kubernetes.io/docs/concepts/storage/persistent-volumes/) · [volume-snapshots](https://kubernetes.io/docs/concepts/storage/volume-snapshots/)|데이터 소유자와 백업 제공자|컨트롤러 관리자·외부 프로비저너·스냅샷 컨트롤러|컨트롤러 관리자의 PV 회수 판정|Retain과 Delete 수명선, 별도 스냅샷 정책과 접근 모드 비교|PV 상태와 백엔드 자산|

### 6부 · 신원과 요청 허용

|순서와 기존 ID|질문과 공식 자료|L1 외부 관계|L2 실행 구조|L3 확대 대상과 내부|L4 시각화와 조작|확인할 증거|
|---|---|---|---|---|---|---|
|39 · `AUX-08`|누가 어떤 자원에 접근할 수 있나<br>[authentication](https://kubernetes.io/docs/reference/access-authn-authz/authentication/) · [rbac](https://kubernetes.io/docs/reference/access-authn-authz/rbac/)|사람·자동화 앱·신원 제공자|kubectl·API 서버·외부 인증 시스템|API 서버의 인증기와 RBAC 인가기|주체·역할·바인딩의 범위를 바꾸며 권한 비교|같은 동작의 네임스페이스별 can-i 결과|
|40 · `C3-01`|조회와 변경은 어떤 검사를 거치나<br>[controlling-access](https://kubernetes.io/docs/concepts/security/controlling-access/) · [admission-controllers](https://kubernetes.io/docs/reference/access-authn-authz/admission-controllers/)|요청자와 외부 정책 서비스|API 서버·웹훅·etcd|인증·인가·어드미션·저장 처리|일반 조회와 생성 요청을 병렬로 재생하고 거부 시 정지|응답 본문과 저장 여부|
|41 · `AUX-23`|권한이 있어도 왜 거절되나<br>[authentication](https://kubernetes.io/docs/reference/access-authn-authz/authentication/) · [authorization](https://kubernetes.io/docs/reference/access-authn-authz/authorization/) · [admission-controllers](https://kubernetes.io/docs/reference/access-authn-authz/admission-controllers/)|앱 팀과 정책 운영자|클라이언트·API 서버·검증 웹훅|API 서버 내 인가 결과와 정책 검증|인증 실패·권한 부족·정책 위반의 증거를 가리고 추론|상태 코드·거절 메시지·인가 결과|

### 7부 · 클러스터 구축과 운영

|순서와 기존 ID|질문과 공식 자료|L1 외부 관계|L2 실행 구조|L3 확대 대상과 내부|L4 시각화와 조작|확인할 증거|
|---|---|---|---|---|---|---|
|42 · `DYN-01`|첫 제어 평면은 어떻게 시작하나<br>[create-cluster-kubeadm](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/create-cluster-kubeadm/) · [implementation-details](https://kubernetes.io/docs/reference/setup-tools/kubeadm/implementation-details/)|설치 담당자와 이미지 공급자|kubeadm·kubelet·런타임·API 서버|kubeadm의 사전 검사·인증서·정적 매니페스트 단계|호스트 준비부터 제어 평면 시작 및 네트워크 설치 전후 비교|정적 Pod와 노드 조건|
|43 · `DYN-02`|새 서버는 어떻게 신뢰를 얻나<br>[create-cluster-kubeadm](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/create-cluster-kubeadm/) · [implementation-details](https://kubernetes.io/docs/reference/setup-tools/kubeadm/implementation-details/)|노드 관리자와 클러스터 관리자|kubeadm·kubelet·API 서버|kubelet의 TLS 부트스트랩과 자격 증명 관리|발견·인증서 요청·등록·준비를 구분|CSR과 노드 상태|
|44 · `AUX-11`|과반수를 잃으면 무엇이 멈추나<br>[configure-upgrade-etcd](https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/)|저장 가용성을 책임지는 운영자|API 서버와 etcd 멤버들|한 etcd 멤버의 Raft 로그와 커밋 처리|3개와 5개 멤버의 분할 선택, 쓰기 가능 영역 표시|리더와 커밋 진행|
|45 · `DEP-09`|서버 수와 고가용성은 같은가<br>[high-availability](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/) · [architecture](https://kubernetes.io/docs/concepts/architecture/)|관리자와 외부 LB 제공자|API 서버 복수 인스턴스·etcd·LB|LB의 상태 검사와 대상 선택 예시|단일·다중 제어 평면 및 외부 etcd 배치에서 장애 영역 제거|API 도달성·정족수·실행 용량|
|46 · `DYN-20`|복원할 수 있는 상태의 범위는 어디까지인가<br>[configure-upgrade-etcd](https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/)|백업 담당자와 외부 저장소|etcd·백업 도구·복원 도구|복원 도구의 스냅샷 검증과 데이터 디렉터리 구성|기록 시점을 이동하며 API 객체와 실제 볼륨 데이터 비교|스냅샷 상태와 복원 후 객체|
|47 · `DYN-18`|점검 중 축출이 왜 멈추나<br>[disruptions](https://kubernetes.io/docs/concepts/workloads/pods/disruptions/)|점검 담당자와 서비스 담당자|kubectl·API 서버·컨트롤러 관리자|API 서버의 축출 처리와 중단 예산 검사|cordon과 drain을 분리하고 허용 중단 수 변경|disruptionsAllowed와 축출 응답|
|48 · `AUX-26`|업그레이드 전 무엇부터 확인하나<br>[kubeadm-upgrade](https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-upgrade/) · [kubeadm-certs](https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-certs/)|클러스터 관리자와 패키지 공급자|kubeadm·kubelet·제어 평면|kubeadm의 계획 판정과 인증서 점검|버전 호환과 인증서 유효 기간을 별도 시간축으로 검토|upgrade plan과 인증서 만료 목록|
|49 · `C2-07`|사용량 지표는 누가 수집하나<br>[resource-metrics-pipeline](https://kubernetes.io/docs/tasks/debug/debug-cluster/resource-metrics-pipeline/) · [apiserver-aggregation](https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/apiserver-aggregation/)|운영자와 모니터링 도구|kubelet·Metrics Server·API 서버|Metrics Server의 수집·보관·응답|수집 지연과 조회 실패를 구분|지표 시각과 top 결과|
|50 · `AUX-28`|확장하려는 대상이 무엇인가<br>[autoscaling](https://kubernetes.io/docs/concepts/workloads/autoscaling/) · [node-autoscaling](https://kubernetes.io/docs/concepts/cluster-administration/node-autoscaling/)|서비스 운영자와 인프라 제공자|컨트롤러 관리자·선택적 VPA와 노드 확장기|노드 확장기의 배치 시뮬레이션 예시|복제 수·Pod 자원·서버 수를 따로 변경|복제 수와 Pending 원인|
|51 · `DYN-17`|부하 변화가 왜 즉시 반영되지 않나<br>[horizontal-pod-autoscale](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/)|부하를 받는 앱과 운영자|컨트롤러 관리자·지표 API 제공자·API 서버|HPA 조정기의 비율 계산과 안정화|요청량과 측정값 조작, 누락 지표와 안정화 표시|현재·목표 지표와 희망 복제 수|
|52 · `AUX-29`|새 API를 추가하면 자동으로 동작하나<br>[custom-resources](https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/custom-resources/) · [operator](https://kubernetes.io/docs/concepts/extend-kubernetes/operator/)|확장 기능 제작자와 사용자|API 서버·사용자 컨트롤러·외부 시스템|사용자 컨트롤러의 관측·조정·상태 기록|CRD만 설치한 경우와 Operator 동작 비교|사용자 객체와 관리 대상의 상태|

### 8부 · 증거 기반 장애 진단

|순서와 기존 ID|질문과 공식 자료|L1 외부 관계|L2 실행 구조|L3 확대 대상과 내부|L4 시각화와 조작|확인할 증거|
|---|---|---|---|---|---|---|
|53 · `AUX-27`|첫 증거를 어디서 찾을까<br>[debug](https://kubernetes.io/docs/tasks/debug/) · [observability](https://kubernetes.io/docs/concepts/cluster-administration/observability/)|증상 신고자와 당직 운영자|kubectl·API 서버·kubelet|kubectl의 조회·이벤트·로그 요청 경로|Pending·재시작·접속 불가를 나눠 첫 검사 선택 후 원인 공개|관측으로 배제한 가설|
|54 · `DYN-19`|종료 중인 앱에 왜 요청이 남나<br>[pod-lifecycle](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/) · [endpoint-slices](https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/)|호출자와 종료 중인 앱|kubelet·API 서버·서비스 프록시|kubelet의 종료 훅과 유예 시간 처리|종료 신호와 대상 갱신의 병행 시간축, 기존 연결 표시|종료 시각과 엔드포인트 조건|
|55 · `AUX-24`|삭제 요청 뒤 객체가 남는 이유<br>[finalizers](https://kubernetes.io/docs/concepts/overview/working-with-objects/finalizers/) · [garbage-collection](https://kubernetes.io/docs/concepts/architecture/garbage-collection/)|리소스 소유자와 외부 자산 제공자|API 서버·정리 컨트롤러·외부 서비스|정리 컨트롤러의 재시도와 완료 기록|외부 정리 실패와 성공에 따른 삭제 대기 상태|deletionTimestamp와 finalizers|
|56 · `DYN-15`|노드가 응답하지 않으면 언제 대체되나<br>[nodes](https://kubernetes.io/docs/concepts/architecture/nodes/) · [leases](https://kubernetes.io/docs/concepts/architecture/leases/) · [taint-and-toleration](https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/)|서비스 운영자와 장애 서버 제공자|kubelet·API 서버·컨트롤러 관리자|노드 수명주기와 테인트 기반 축출 조정기|신호 누락·상태 판정·허용 시간·대체 가능 용량을 분리|Lease·노드 조건·새 Pod 위치|
|57 · `DYN-16`|제어 장애가 앱 장애로 이어지는 조건은 무엇인가<br>[architecture](https://kubernetes.io/docs/concepts/architecture/) · [high-availability](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/) · [configure-upgrade-etcd](https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/)|운영 도구와 기존 앱 사용자|LB·API 서버·etcd·노드 데이터 경로|API 서버의 준비 검사와 저장소 의존성|API 단절과 저장소 장애 시 기존 통신·신규 배포·복구 능력 대조|readyz·쓰기 결과·앱 응답|

## 4. 시각화와 동작 설계

[System Pattern Atlas의 디자인 원칙](https://github.com/turastory/system-pattern-atlas/blob/e247e4e/DESIGN.md)과 [SVG 도식 코드](https://github.com/turastory/system-pattern-atlas/blob/e247e4e/src/shared/sim/diagram.tsx)에서 상태에 색을 집중하는 방식과 경로 좌표를 공유하는 방식을 참고한다. [UI Pattern Atlas의 디자인 원칙](https://github.com/ydj515/ui-pattern-atlas/blob/24e8bf8/DESIGN.md)과 [PreviewStage](https://github.com/ydj515/ui-pattern-atlas/blob/24e8bf8/src/shared/ui/primitives/PreviewStage.tsx)에서는 고정된 시연 영역과 절제된 선택 표시를 참고한다. 기존 오프라인 빌드를 유지하고 시각 요소는 직접 작성한다.

- 화면은 목차, 중앙 학습 도식, 선택 해설의 3영역을 유지한다. 제목과 한 줄 질문 아래에 층 선택기를 고정한다. 전체 안내·기능 칩·카드 경계를 겹쳐 두지 않는다. 조건 변경 중 도식 바깥쪽 크기와 주요 노드 위치를 유지한다.
- 사람, 시스템, 실행 단위, 내부 기능은 모양과 짧은 종류 표기로 구분한다. 모든 관계선에 주체가 읽히는 동사를 붙인다. 제어 요청, 실제 데이터, 소유 관계, 물리 배치를 선 종류와 범례로 분리한다. 점선의 의미는 그림 안에서 하나로 고정한다.
- 강한 색은 현재 관측 대상과 상태 전이에 사용한다. 대기·실패·회복에는 텍스트와 기호를 병기한다. 처음에는 질문에 필요한 경로만 보이고, 전체 구성과 대체 구현은 같은 자리에 펼친다. 시각적으로 사라진 항목 수와 전체 보기 복귀 방법을 보여준다.
- 모션은 ‘발생 사건 → 처리 주체 → 바뀐 값’에 맞춘다. 정적 소유 관계에는 신호를 흘리지 않는다. 전달은 실제 선의 시작과 끝, 상태는 변경된 값, 실패는 멈춘 위치에 표시한다. 관측 전에는 결과를 먼저 그리지 않는다. 동시에 가능한 사건은 병렬 레인에 두고 예시 시간과 실제 보장 조건을 구분한다.
- 처음 열 때 자동 반복하지 않는다. 재생·일시정지·한 단계·처음부터를 제공하고, 조건 변경과 장 이동 시 이전 타이머와 강조를 취소한다. 모션 끄기와 동작 감소 설정에서는 같은 번호의 정지 장면과 증거가 남는다.
- 좁은 화면에서는 행위자와 캡션을 위아래로 재배치한다. 긴 시퀀스는 현재 교환과 직전 결과를 먼저 보여주고 전체도는 확대할 수 있게 한다. 문서 전체에 가로 스크롤을 만들지 않는다.

### 구현 착수 전 합의할 대표 장면

**C2-01 · 선언적 제어와 조정 루프**

1. L1에서 개발자와 CI는 원하는 상태를 전달하고 운영자는 결과를 관측한다. Kubernetes는 앱을 관리하고 사용자는 그 앱을 이용한다. 이미지 저장소와 인프라는 외부 의존성으로 배치한다. 첫 장 C1-01의 전체 기능 소개와 달리 ‘유지하라는 요청을 누가 이행하는가’에 집중한다.
2. L2는 기존 본문 자리를 쓴다. 관리 요청이 API 서버에 기록되고 컨트롤러 관리자·스케줄러·kubelet이 API를 통해 각자 상태를 읽고 쓰는 관계를 그린다. 기본 화면에서 무관한 통신·저장소 플러그인은 접는다. 컨트롤러 관리자를 선택하면 해당 위치를 기준으로 L3가 열린다.
3. L3에서는 변경 관측 → 캐시 갱신과 작업 키 등록 → 작업자가 최신 상태 대조 → 생성 요청을 표시한다. API 서버는 바깥에 둔다. 큐가 Pod를 담거나 컨트롤러가 노드에 직접 실행을 지시하는 그림은 반려한다.
4. L4에서 안정된 단일 ReplicaSet과 삭제 중인 Pod가 없는 예시로 시작한다. C 소실을 관측한 뒤 목표 3·활성 2·준비 2에서 한 개 생성을 요청한다. D가 집계되면 활성 3·준비 2다. 이후 준비 3으로 바뀐다. D가 준비되지 않은 조건으로 바꾸고 추가 생성 여부를 예측시킨다. D의 신원과 C의 신원은 다르다. 상태 보고 지연을 표시한다.
5. 실습에서는 예시 이름에 맞춰 `kubectl get rs demo -o yaml`과 `kubectl get pods -l app=demo -o wide`를 비교한다. 라벨 일치만으로 소유자가 확정되지 않으므로 ownerReferences도 확인한다. 정답을 열기 전에는 관찰값만 보여준다.

**AUX-04 · Service와 EndpointSlice**에서는 이름·서비스 주소·선택 대상의 수명을 구분한다. 라벨을 변경하면 대상 목록부터 변하고 노드 규칙은 이후 동기화될 수 있다. 이미 열린 연결의 종료를 자동으로 그리지 않는다. **DYN-12 · 볼륨 사용**에서는 PVC가 Bound인 상황에서 마운트 실패를 삽입한다. 저장소 연결, 마운트, 앱 파일 접근을 독립 상태로 보여준다. 이 세 장은 제어·네트워크·저장소에서 같은 틀이 의미를 왜곡하는지 판별하는 기준이다.

## 5. 교수 설계와 CKA 보완

한 장을 ‘문제 제기 → 풀이 시범 → 조건 하나 변경 → 예측과 관측 → 근거를 설명하는 회상’으로 구성한다. 모든 항목을 새 화면이나 필수 팝업으로 만들지 않는다. 기본 설명은 한 문장과 핵심 관계, 선택 해설은 책임·입출력·오해·근거 순서다. 정답은 사용자가 요청할 때 공개한다.

|방법|적용 예|달성 판단|
|---|---|---|
|풀이 시범과 도움 줄이기|첫 Pending 사례는 Events 해석을 시연하고 두 번째는 조건만 준다|스스로 첫 확인 항목을 선택|
|대조 학습|같은 Ready 2에서 활성 2와 3을 교차 제시|재생성 여부와 이유를 구별|
|회상·간격 반복|3부에서 익힌 상태 조건을 4부 대상 선택과 8부 장애에서 다시 묻는다|보기를 읽기 전 가설과 증거 제시|
|교차 연습과 전이|접속 실패라는 같은 결과에 DNS·빈 대상·정책 거부를 섞는다|관측 결과로 두 가설을 배제|
|자기 설명|L3에서 선택한 기능이 L4에서 바꾼 필드를 한 문장으로 설명|역할·원인·관측값이 함께 등장|

[CNCF CKA 범위 기준본](https://github.com/cncf/curriculum/blob/1e0dae4/cka/README.md)과 [기존 27개 수행 기준](../content/skills.json)을 대조한다. 아래 비중은 기준본의 시험 영역 비중이며 장 수에 그대로 적용하지 않는다. 구현 시작일과 출시일에 [시험 안내](https://training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka/) 및 허용 환경을 다시 확인한다.

|영역|기존 기준|반드시 제작하거나 재검증할 수행 과제|
|---|---|---|
|구축·구성 25%|A1~A8|권한 부여와 회수, 호스트 준비, kubeadm 설치·참가·업그레이드, HA, Helm·Kustomize, CRI·CNI·CSI 역할 판별, CRD·Operator 설치|
|워크로드·배치 15%|W1~W5|롤백, 설정 적용 차이, HPA 지표 누락, 자가 복구, 자원과 배치 제약 수정|
|서비스·네트워크 20%|N1~N6|노드 간 연결, 정책 양방향 판정, 서비스 유형·대상, Gateway API와 Ingress 각각 구성, CoreDNS 진단|
|스토리지 10%|S1~S3|동적 공급, 접근 모드와 회수, PV·PVC 연결과 마운트 증거 분리|
|장애 진단 30%|T1~T5|노드·제어 구성 요소·자원·컨테이너 로그·서비스 장애를 섞은 무힌트 진단과 복구 후 재검증|

A6는 현재 C2-07 한 곳에 연결된다. DYN-01 뒤의 설치 실습으로 옮기고 C2-07에는 실제 애드온 설치 적용 예를 남긴다. Helm 렌더링과 Kustomize 오버레이의 결과를 각각 확인하고 설치 뒤 준비 상태와 차이를 판독한다. N4와 N5는 별도 성공 조건을 둔다. 로그 실습은 현재·이전 컨테이너·다중 컨테이너 선택을 구분한다. 각 과제에 초기 상태, 성공·실패 증거, 복구 방법과 실제 클러스터 필요 여부를 쓴다.

기존 기본 실습 28개, 안내 12개, 독립 진단 30개, 모의시험 3회와 학습 기록은 보존 후 재검수한다. 수행 기준마다 풀이 예와 독립 과제를 하나 이상 연결하고 한 과제가 여러 기준을 증명하면 기준별 검증 절차를 따로 둔다. 오프라인 모의 성공과 실제 실습 완료는 별도로 기록한다. 이 계획만으로 합격이나 시험 범위의 완전성을 보장하지 않는다.

## 6. 구현 순서와 산출물

|순서|작업|다음 단계로 넘어가는 조건|
|---|---|---|
|0. 동결과 조사|기준 버전의 기존 해시·진도·도식·관찰 조건과 대표 화면 보관. 68개 링크의 유효성, 버전과 범위 대조|57개 행에 유지·교체·병합 판단, 공식 출처와 미확인 항목 표시|
|1. 전체 설계|57장 각각의 네 층 스케치, 학습 질문, 정상·실패 상태, 정답 근거 작성|장별로 L1 관계와 L2 단위, L3 책임과 L4 사건이 연결되고 선수 지식 역전이 없음|
|2. 공통 엔진 검증|C2-01·AUX-04·DYN-12를 같은 빌드에서 구현하고 기존 버전과 비교|세 유형의 구조와 시간 표현을 구분할 수 있고, 모바일·키보드·복귀 경로 통과. 이 시점은 중간 검수다|
|3. 전 장 제작|1~3부 → 4~5부 → 6~8부 순으로 제작. 앞선 세 장도 최종본에 포함|누적 23장 → 38장 → 57장 검수. 신규 템플릿에 텍스트만 채운 장은 미완료|
|4. CKA와 통합|27개 수행 기준과 기본·심화·모의 과제에 증거 연결, 옛 해시와 기록 이관|누락된 수행 기준 0개. 실제 환경 검증 여부 별도 보고|
|5. 출시 검수|한 번의 통합 빌드에서 57장 전후 비교·사용자 과제·회귀 검증. 이전 버전으로 복원 시험|아래 체크리스트와 미해결 이슈 공개. 검증된 버전만 배포 후보로 지정|

구현은 하나의 작업 브랜치에서 진행하고 단계별 변경을 분리해 기록한다. 세 장만 완성한 상태에서 전면 완료로 보고하거나 기본 사이트에 부분 배포하지 않는다. 기존 명세와 계획은 보존한다.

### 코드와 콘텐츠의 분리

- `content/course.json`은 순서와 대표층, 과거 ID 대응을 소유한다. `content/chapters.json`은 장별 질문과 설명, 관찰 조건을 관리한다. 신규 장별 도식 명세에 외부 주체, 실행 단위, 내부 기능, 관계, 상태 전이, 출처를 명시하고 기존 SVG는 보관 경로로 유지한다.
- `architecture.js`는 도형·선·레이아웃·접근성의 공통 기능을 맡는다. `chapters.js`는 현재 장·층·선택·단계·보조 보기를 관리한다. `mechanisms.js`의 장별 분기는 시퀀스·수명·선택·시간축·수치 비교 등으로 나눠 필요한 장에서 조합한다. 새 라이브러리는 전제하지 않는다.
- 빌드에서 L3의 소속 실행 단위가 L2에 있는지, L4 사건이 선언된 관계나 외부 입력에 근거하는지, 결과가 관찰 필드와 일치하는지 검사한다. 자동 생성 기본 도식으로 누락을 숨기지 않는다. 원래의 Python 표준 라이브러리 빌드와 단일 오프라인 HTML, 실험 빌드를 유지한다.

### 출시 전 필수 증거

- [ ] 57개 장별 검수표에 이전/이후 그림, 핵심 오해, 대표층, 공식 문서 절, 확인일, 실제 구현체 가정, 정상/실패 예측과 결과를 첨부했다. 개념 소개만 필요한 장은 실패 대신 유효한 대조 사례를 쓴다.
- [ ] 근거는 [구성 요소](https://kubernetes.io/docs/concepts/overview/components/), [컨트롤러](https://kubernetes.io/docs/concepts/architecture/controller/), [서비스](https://kubernetes.io/docs/concepts/services-networking/service/), [영속 볼륨](https://kubernetes.io/docs/concepts/storage/persistent-volumes/)부터 확인한다. 기능별 문서·버전별 소스에서 확인되지 않은 세부 동작은 표시하거나 삭제했다.
- [ ] 57×4개 층을 정순·역순으로 이동하고 목차 직접 진입, 조건 선택 후 복귀, 검색·새로고침·옛 주소를 검증했다. 서버 비교에서 DEP-03 복귀, C2-01에서 L2 → L1 → L2 복귀, DYN-05에서 조건을 바꾼 후 재진입을 별도 재현했다.
- [ ] 1440×900, 1024×768, 390×844, 320×640에서 912개 기본 화면을 캡처하고 글자 잘림·화살표 역전·겹침·포커스·가로 넘침을 확인했다. 각 장의 핵심 전이 전후를 사람이 대조했다. 다크 모드, 키보드, 동작 감소, 대비와 대체 설명은 별도 검수했다.
- [ ] 정상·실패 시나리오에서 재생, 수동 단계, 정지 화면의 판정이 같다. 전체 이동 테스트와 별개로 컨트롤러의 생성 판단, DNS 성공 후 접속 실패, Bound 이후 마운트 실패를 학습자가 근거와 함께 설명할 수 있다.
- [ ] 초심자와 CKA 준비자를 나눠 사전 힌트 없이 위 세 과제를 관찰한다. 제안 기준은 각 집단 5명 중 4명 이상이 각 과제를 독립적으로 설명하는 것이다. 표본 수와 실패 이유를 기록하고 참여자 검증을 못 하면 ‘미검증’으로 남긴다.
- [ ] 기존 테스트 6종과 새 관계·내용 검증, 오프라인 재빌드 일치, 실험 빌드, 학습 기록 보존을 확인했다. 보고서는 기능 테스트, 내용 검수, 학습자 관찰, 실제 클러스터 수행을 서로 다른 결과로 표시한다.
