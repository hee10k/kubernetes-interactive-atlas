# Kubernetes Interactive Atlas | 57개 장을 관통하는 C4 학습 설계

2026-12-13 · [검토 기준 6f9e015](https://github.com/hee10k/kubernetes-interactive-atlas/tree/6f9e015) · 제안서 · 구현 전

## 1. 학습자가 각 장에서 할 수 있어야 하는 일

쇼핑몰 운영 중 생긴 한 가지 질문을 붙들고, 누가 어떤 결과를 기대하는지 설명한다. 그 결과를 만드는 프로그램 하나를 짚고, 내부 판단을 따라간다. 조건 하나를 바꾸고 실제 관찰값으로 예측을 확인한 뒤 읽던 위치에 돌아온다.

8부의 순서와 57개 본문 주소를 유지한다. 각 장에 고유한 설명 흐름을 마련하되 공유 도식을 필요한 범위로 잘라 쓰고, 같은 설명을 네 페이지로 복제하지 않는다. 16개 주제는 검색과 관련 학습에 활용한다. 실제 장 수와 숨은 자료 수를 구별한다. 기존 28개 실습, 해시, 읽음·즐겨찾기·진도, 오프라인 HTML과 숨겨진 실험판을 보존한다.

### 배포 기준본에서 재현한 문제

- Chromium에서 57개 장을 차례로 열어 현재 ID와 활성 경로를 대조했다. 30개가 경로 밖이다. 이는 현재 단계를 표시할 수 없는 수치다. 나머지 27개도 내용의 연속성은 별도 검수가 필요하다.
- [atlas-topics.js](https://github.com/hee10k/kubernetes-interactive-atlas/blob/6f9e015/atlas-topics.js)의 경로는 공통 SYS에서 시작하고 [paths.json](https://github.com/hee10k/kubernetes-interactive-atlas/blob/6f9e015/content/paths.json)의 주제별 대표 세 화면을 붙인다. 현재 페이지 하나만 경로에 끼워 넣기도 한다. 그 결과 설정 주입은 컨테이너 기동으로, NetworkPolicy는 VXLAN 전달로, Finalizer는 워커 장애로, CRD는 HPA 계산으로 끝난다.
- [atlas-v3.js](https://github.com/hee10k/kubernetes-interactive-atlas/blob/6f9e015/atlas-v3.js)의 renderHeader가 DEP 접두사만 보고 네 버튼을 고정한다. [app.js](https://github.com/hee10k/kubernetes-interactive-atlas/blob/6f9e015/app.js)에도 다른 배치 목록이 있다. DEP-03에서 서버 한 대를 누르면 기준 장이 DEP-01로 교체되고 서버 화면에서는 목록이 사라진다. 하단 다음 장은 우연히 DEP-03이지만 원래 선택과 확대 상태를 돌려주지 않는다.

## 2. 한 장의 화면 구조

1. 상단에 부·장 번호, 질문형 제목, 핵심 답 한 문장을 둔다. 전역 L1~L4 줄과 DEP 공통 탭은 제거한다. 전체 지도는 목차에서 열고, 현재 장 이름과 진도는 유지한다.
2. 본문은 질문에 가장 적합한 장면에서 연다. 예컨대 DYN은 재생 화면, DEP는 배치도, AUX는 객체 관계나 비교 실험에서 시작한다. 같은 설명을 도입부에서 한 번 더 읽게 하지 않는다.
3. 도식 바로 옆에 현재 대상과 다음 행동을 쓴다. 예를 들어 ‘누가 주문 앱을 유지하나 → 실행 프로그램 보기 → 복제 수 판단 열기 → Pod 1개 삭제해 보기’. 도식의 강조된 요소와 같은 이름을 쓴다. 이전 범위는 탐색 경로로, 전체 선택지는 ‘이 장의 구조’ 안에서 제공한다. L번호는 보조 표기다. 본문 자체가 해당 장면이면 중복 버튼을 없앤다.
4. 선택하면 같은 화면에서 제목·해설·도식·관측값이 함께 바뀐다. 선택한 상위 대상은 다음 도식의 외곽 제목이 된다. 상위로 가면 방금 펼친 요소가 강조된다. 관계 번호를 암기시키지 않도록 주요 선에는 ‘조회한다’, ‘저장한다’ 같은 동사를 표시한다.
5. 하단 이전·다음 장은 항상 기준 장을 따라간다. ‘한 단계 위’, ‘본문으로’, ‘비교 종료’의 목적지를 분리한다. 팝업, 강제 퀴즈, 별도 학습 모드 전환은 추가하지 않는다.

### C4를 적용하는 기준

| 범위 | 반드시 보이는 것 | 피할 것 |
|---|---|---|
| L1 시스템 맥락 | 현재 장의 사람·외부 시스템, 대상 시스템 하나, 사용 목적과 기대 결과 | 매번 같은 전체 지도, 내부 데몬, 객체를 시스템으로 승격 |
| L2 실행 구조 | L1 대상 안의 실행 앱·프로세스·저장소와 상대 시스템, 통신 책임 | Pod·Service·PVC·YAML을 실행 프로그램으로 표시 |
| L3 내부 기능 | L2에서 선택한 단일 실행 단위 안의 기능과 책임, 바깥 협력자는 경계 밖 | 여러 프로그램을 한 프로세스 안에 넣기 |
| L4 동작 상세 | 선택한 기능이 참여하는 사건의 전후, 판단 근거와 검증 결과 | 코드 나열, 의미 없는 반복 모션, 다른 장의 대표 시퀀스로 이동 |

C4의 네 번째 코드 수준을 이 교재에서 동작 상세로 바꾼다. 배치도·객체 소유 관계·정책표는 별도 관점으로 연결한다. C4의 컨테이너는 실행 앱 또는 데이터 저장소 단위다. 런타임 컨테이너와 구분해 화면에는 ‘실행 구조’로 쓴다. 여러 실행 단위를 함께 봐야 하는 경우 각 프로그램의 내부를 따로 열고 상호작용은 L4에서 합친다. 외부 플러그인이나 클라우드별 구현은 예시 환경을 명시한다.

### DEP-03에서의 이동 계약

| 출발과 행동 | 결과 | 복귀 |
|---|---|---|
| 1부 DEP-01 | ‘직접 실행 ↔ 컨테이너 실행’을 한 서버에서 비교한다. DEP-02는 둘째 상태로 연결한다 | 다음 장 ‘1노드에서 달라지는 것’ |
| DEP-03에서 ‘서버 한 대와 비교’ | 같은 장에서 직접 실행·컨테이너 실행·1노드를 동일한 주문 앱 기준으로 비교한다. 앱 위치, 재시작 책임, 배치 주체를 바꾼다 | ‘1노드 본문으로’가 항상 보이고 선택·확대·스크롤을 복원한다 |
| DEP-09 | 7부에서 제어 평면과 etcd의 장애 허용 범위를 설명한다. 8노드는 예시 구성임을 표시한다 | 관련 선행 지식으로 1노드를 열면 ‘8노드 구성으로’ |
| DEP-13 | 4부에서 외부 LB → 노드 주소와 포트 → 준비된 엔드포인트 경로를 설명한다 | Service 유형과 비교했다면 ‘NodePort 경로로’ |

직접 링크로 DEP-01을 열면 독립된 1장이다. 비교 중 새로고침한 경우에만 원래 장으로 돌아가는 버튼을 복구한다. 비교를 중첩해 열어도 한 단계씩 복귀하며, 본문 복귀는 한 번으로 끝난다. 비교만으로 진도를 올리지 않는다.

## 3. 57개 장별 편집표

행 하나가 현재 목차의 한 장이다. 첫 열은 L1에서 보여줄 관계와 질문이다. 둘째 열은 L2에서 강조할 실행 단위와 L3에서 열 기능이다. 셋째 열은 L4의 조작과 관찰값이다. 같은 프로그램이 여러 장에 나타나도 질문·강조 기능·관측 결과를 구별한다. 각 장의 기본 본문은 유지·통합·교체를 내용 단위로 판단한다. 아래는 목표 설계이며 현재 기능 목록이 아니다.


### 1부 · 서버에서 클러스터까지

| 본문 · 시스템 질문 | 실행 단위 → 내부 기능 | 동작 상세 · 학습자가 확인할 변화 |
|---|---|---|
| [DEP-01](https://hee10k.github.io/kubernetes-interactive-atlas/#DEP-01) 고객의 주문을 한 서버에서 어떻게 받나 | 주문 API → 설정 로딩과 DB 연결 | 직접 실행과 컨테이너의 파일 격리·호스트 포트 비교 |
| [DEP-03](https://hee10k.github.io/kubernetes-interactive-atlas/#DEP-03) 운영자가 앱 실행을 맡기면 무엇이 달라지나 | kubelet → Pod 동기화와 런타임 호출 | 컨테이너 종료와 서버 정지 비교. 한 노드에 대체 노드가 없는 이유 |
| [C1-01](https://hee10k.github.io/kubernetes-interactive-atlas/#C1-01) 고객 주문과 운영자 배포는 어디서 갈라지나 | 쇼핑몰 웹 서버 → API 전달 | DNS 조회 후 고객 HTTPS와 관리 API 요청을 따로 추적 |
| [C2-01](https://hee10k.github.io/kubernetes-interactive-atlas/#C2-01) 운영자가 주문 앱 수를 지정하면 누가 맞추나 | controller-manager → ReplicaSet 조정 | 목표 3과 관측 2의 차이가 생성 요청으로 바뀌는 루프 |
| [C2-02](https://hee10k.github.io/kubernetes-interactive-atlas/#C2-02) 여러 관리 프로그램은 상태를 어떻게 공유하나 | API 서버 → 저장과 Watch 통지 | 객체 갱신 전후 버전과 관측 시점 비교 |
| [C2-03](https://hee10k.github.io/kubernetes-interactive-atlas/#C2-03) 노드는 이미지를 어떻게 실행하나 | containerd → 이미지 준비와 태스크 실행 | 이미지 캐시 유무에 따른 호출 경로 비교 |

### 2부 · 선언에서 배포까지

| 본문 · 시스템 질문 | 실행 단위 → 내부 기능 | 동작 상세 · 학습자가 확인할 변화 |
|---|---|---|
| [AUX-01](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-01) 운영자가 쓴 목표와 관측 결과는 어디에 있나 | API 서버 → 객체 검증·저장 | spec 변경과 status 보고를 다른 시점에 표시 |
| [AUX-02](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-02) 두 팀이 같은 이름을 쓸 수 있나 | API 서버 → 요청 범위·저장 키 결정 | 같은 이름의 Pod와 클러스터 범위 Node 생성 비교 |
| [AUX-03](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-03) 운영자가 선언한 배포는 누구에게 이어지나 | controller-manager → Deployment 조정 | Deployment·RS·Pod 소유 관계와 실제 생성 주체를 겹쳐 보기 |
| [DYN-03](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-03) 관리자의 선언은 언제 받아들여지나 | API 서버 → 쓰기 요청 처리 | apply 요청·응답과 비동기 후속 조정 사이에서 정지 |
| [DYN-04](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-04) 선언 직후 누가 Pod를 만드나 | controller-manager → ReplicaSet의 수량 계산 | RS 생성부터 Pod API 요청까지 개수 추적 |
| [DYN-06](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-06) 배정된 앱은 언제 실행되나 | kubelet → 런타임 동기화 | Sandbox·네트워크 준비·컨테이너 시작을 단계 재생 |
| [AUX-05](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-05) 고객이 Running인 앱에 항상 접근할 수 있나 | kubelet → 상태 보고와 준비 검사 | Running인 채 Ready가 달라지는 상태표 |
| [AUX-06](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-06) 종료된 앱은 누가 다시 띄우나 | kubelet → 재시작 정책과 지연 | 종료 코드·재시작 횟수·대기 시간과 UID 비교 |
| [AUX-16](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-16) 주문 앱은 초기 준비를 언제 끝내나 | kubelet → 초기화 순서 판단 | 일반 init과 재시작 가능한 sidecar의 생존 구간 비교 |
| [AUX-15](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-15) 웹·DB·배치 작업에 같은 보장이 필요한가 | controller-manager → 선택한 워크로드의 조정기 | 동일 장애에서 복제 수·식별자·작업 완료 조건 비교 |
| [DYN-13](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-13) 고객 요청을 받으며 버전을 바꾸려면 | controller-manager → Deployment 교체 계산 | 준비 실패를 주입하고 구·신 RS와 가용 수 변화 관찰 |

### 3부 · 설정·자원·배치

| 본문 · 시스템 질문 | 실행 단위 → 내부 기능 | 동작 상세 · 학습자가 확인할 변화 |
|---|---|---|
| [AUX-17](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-17) 운영자가 설정을 바꿔도 앱이 모르는 이유는 | kubelet → 환경 변수 구성과 볼륨 갱신 | 환경 변수·일반 볼륨·subPath를 비교하고 앱의 재읽기 여부 표시 |
| [AUX-18](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-18) 배치 성공 후에도 앱이 종료되는 이유는 | 노드 커널 → cgroup 자원 제어 | 요청량과 사용량 분리. CPU 제한·메모리 압박과 OOM 사례 비교 |
| [AUX-12](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-12) 운영자의 요청량이 어느 노드에 들어가나 | scheduler → NodeResourcesFit | 할당 가능량에서 기존 요청량을 뺀 값과 후보 탈락 근거 |
| [DYN-05](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-05) 여러 후보 중 어느 노드가 선택되나 | scheduler → 필터·점수·바인딩 | 후보 목록과 점수를 추적하고 배정 결과 확인 |
| [AUX-20](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-20) 특정 팀의 앱은 왜 배치되지 않나 | scheduler → 필수 조건과 선호 규칙 | taint 허용 전후와 affinity 불일치 비교 |

### 4부 · 고객 요청과 서비스 연결

| 본문 · 시스템 질문 | 실행 단위 → 내부 기능 | 동작 상세 · 학습자가 확인할 변화 |
|---|---|---|
| [AUX-09](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-09) 주문 앱 교체 시 어떤 주소가 달라지나 | 노드 네트워크 에이전트 → 목적지 규칙 반영 | Pod 교체 전후 Node·Pod·Service 주소 비교 |
| [C2-04](https://hee10k.github.io/kubernetes-interactive-atlas/#C2-04) 운영자의 설정과 고객 패킷은 어디서 만나나 | kube-proxy → 서비스 규칙 동기화 | 제어 정보와 커널 데이터 경로를 분리 재생 |
| [AUX-04](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-04) 웹은 교체된 API를 어떻게 찾나 | controller-manager → EndpointSlice 조정 | 라벨 일치·불일치에 따른 엔드포인트 목록 차이 |
| [DYN-07](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-07) 준비가 안 된 API도 요청을 받나 | kubelet → readiness 검사 | 검사 실패부터 조건 변경과 신규 연결 대상 변경까지 추적 |
| [DYN-08](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-08) 웹은 서비스 이름을 어떻게 주소로 바꾸나 | CoreDNS → kubernetes 플러그인 | 일반 Service 조회와 존재하지 않는 이름 응답 비교 |
| [DYN-09](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-09) 고정 주소로 보낸 패킷은 어디로 가나 | Linux 커널 → netfilter와 연결 추적 | iptables 예시에서 첫 연결과 후속 패킷의 목적지 변환 |
| [AUX-19](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-19) 외부 고객에게 어떤 접점을 열까 | 게이트웨이 프록시 → 리스너와 경로 매칭 | Service 노출 방식과 HTTP 라우팅이 함께 쓰이는 사례 |
| [DEP-13](https://hee10k.github.io/kubernetes-interactive-atlas/#DEP-13) 외부 LB는 어느 노드로 보내나 | 노드 커널 → NodePort 전달 규칙 | 외부 LB 사례에서 Local과 Cluster의 대상 차이 |
| [C3-13](https://hee10k.github.io/kubernetes-interactive-atlas/#C3-13) 운영자의 경로 선언은 언제 효력을 내나 | Gateway 컨트롤러 → 참조 검증과 설정 반영 | 참조 오류 수정 전후 상태 조건 및 프록시 반영 확인 |
| [AUX-22](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-22) 웹에서 DB로 가는 연결은 허용되나 | 정책 지원 에이전트 → 선택자와 규칙 계산 | 송신·수신 격리와 허용 규칙을 표로 판정 |
| [DYN-11](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-11) 서로 다른 노드의 앱은 어떻게 연결되나 | 커널 → VXLAN 캡슐화 | 해당 CNI 구성에서 내부·외부 헤더를 홉별로 비교 |

### 5부 · 데이터 수명

| 본문 · 시스템 질문 | 실행 단위 → 내부 기능 | 동작 상세 · 학습자가 확인할 변화 |
|---|---|---|
| [AUX-07](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-07) 주문 DB의 저장 공간 요구는 어떻게 충족되나 | controller-manager → PV 바인더 | 기존 PV 매칭과 동적 공급 대기 조건 비교 |
| [C2-05](https://hee10k.github.io/kubernetes-interactive-atlas/#C2-05) 운영자가 요청한 볼륨은 누가 만드나 | CSI 컨트롤러 드라이버 → CreateVolume | 외부 프로비저너·드라이버·백엔드의 요청과 결과 추적 |
| [DYN-12](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-12) DB는 언제 디스크를 쓸 수 있나 | CSI 노드 드라이버 → NodePublishVolume | 드라이버별 선택적 연결·스테이징을 구분하고 마운트 실패에서 정지 |
| [AUX-21](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-21) DB를 지우면 주문 내역도 사라지나 | controller-manager → 회수 정책 처리 | Pod 삭제와 PVC 삭제를 분리하고 Retain·Delete와 스냅샷 수명 비교 |

### 6부 · 접근과 신뢰

| 본문 · 시스템 질문 | 실행 단위 → 내부 기능 | 동작 상세 · 학습자가 확인할 변화 |
|---|---|---|
| [C3-01](https://hee10k.github.io/kubernetes-interactive-atlas/#C3-01) 관리 요청은 어디까지 통과하나 | API 서버 → 인증·인가·어드미션 | 조회와 변경 요청의 통과 단계 비교 |
| [AUX-08](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-08) 주문 앱이 다른 팀의 정보를 읽을 수 있나 | API 서버 → RBAC 인가 | 주체·동사·리소스·범위 변경과 can-i 판정 대조 |
| [AUX-23](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-23) 신원이 확인된 사용자도 왜 거절되나 | API 서버 → 어드미션 정책 평가 | 인증 실패·권한 부족·정책 거부를 응답 근거로 구별 |

### 7부 · 운영·복구·확장

| 본문 · 시스템 질문 | 실행 단위 → 내부 기능 | 동작 상세 · 학습자가 확인할 변화 |
|---|---|---|
| [DEP-09](https://hee10k.github.io/kubernetes-interactive-atlas/#DEP-09) 한 서버가 꺼져도 어떤 기능이 남나 | etcd → 리더와 정족수 | 8노드 예시에서 워커 손실과 제어 노드 손실을 분리 |
| [DYN-01](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-01) 운영자가 첫 제어 평면을 어떻게 시작하나 | kubelet → static Pod 감시 | 매니페스트 작성부터 API 응답까지 부팅 순서 |
| [DYN-02](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-02) 새 워커는 어떻게 신뢰를 얻나 | kubelet → TLS 부트스트랩 | 발견·CSR·인증서 발급·등록과 Ready를 분리 |
| [AUX-11](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-11) 저장소는 언제 변경을 확정하나 | etcd → Raft 로그 합의 | 멤버 수와 단절 구간을 바꾸며 과반수 계산 |
| [DYN-20](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-20) 백업은 어떤 상태를 되돌리나 | etcd → 스냅샷 복구 | 제어 상태 복구 시점과 외부 데이터 볼륨의 별도 수명 대조 |
| [DYN-18](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-18) 운영자가 점검할 노드를 어떻게 비우나 | API 서버 → eviction 처리 | cordon 이후 PDB 차단과 대체 앱 준비 순서 |
| [AUX-26](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-26) 운영자는 언제 다음 노드를 점검해도 되나 | kubeadm → 업그레이드 사전 검사 | 버전·인증서·가용성 점검표와 진행 중단 조건 |
| [C2-07](https://hee10k.github.io/kubernetes-interactive-atlas/#C2-07) 배포 도구와 상시 실행 도구는 어떻게 다른가 | Metrics Server → 수집과 제공 | Helm·Kustomize의 산출물과 상시 메트릭 조회 경로 분리 |
| [AUX-28](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-28) 부하가 늘면 무엇을 늘려야 하나 | controller-manager → HPA 목표 수 계산 | 복제 수·Pod 자원·노드 용량을 별도 축으로 비교 |
| [DYN-17](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-17) 부하가 내려가도 왜 바로 줄지 않나 | controller-manager → HPA 안정화 판단 | 메트릭 시계열과 계산값·실제 복제 수를 함께 재생 |
| [AUX-29](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-29) 사용자 정의 리소스가 어떻게 동작을 얻나 | 사용자 컨트롤러 → 감시·조정 루프 | CRD만 설치한 경우와 컨트롤러 실행 후의 차이 |

### 8부 · 장애 진단

| 본문 · 시스템 질문 | 실행 단위 → 내부 기능 | 동작 상세 · 학습자가 확인할 변화 |
|---|---|---|
| [AUX-27](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-27) 고객이 접속하지 못하면 무엇부터 확인하나 | 선택한 원인에 해당하는 실행 단위 → 최초 실패 기능 | 증상에서 가설을 고른 뒤 이벤트·로그·상태 근거로 분기하고 재검증 |
| [DYN-15](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-15) 워커 중단 뒤 누가 앱을 대체하나 | controller-manager → 노드 상태·축출 판단 | 감지·허용 시간·삭제와 대체 배치의 조건부 타임라인 |
| [DYN-16](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-16) 관리 API 장애 중에도 주문이 가능한가 | etcd → 합의 가능 여부 | 기존 요청과 신규 배포를 각각 관찰하고 API 접점 장애와 비교 |
| [DYN-14](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-14) Pod 삭제 후 왜 다시 생기나 | controller-manager → ReplicaSet의 부족분 판단 | 관리되는 Pod와 단독 Pod 삭제 후 UID 비교 |
| [DYN-19](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-19) 앱이 종료될 때 진행 중인 요청은 어떻게 되나 | kubelet → 종료 절차 | 종료 유예와 엔드포인트 변경을 병렬로 표시 |
| [AUX-24](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-24) 삭제를 요청했는데 객체가 남은 이유는 | 정리 책임 컨트롤러 → 외부 자원 정리와 완료 기록 | deletionTimestamp·finalizers·정리 증거를 추적하고 재조정 결과 확인 |

## 4. 시각화와 교수법을 장의 내용에 맞추기

- **예측과 피드백**. 제목 아래 한 문장으로 학습 목표를 주고, 조작 직전에 결과를 예측할 수 있는 짧은 질문을 둔다. 선택을 강제하지 않는다. 조작 뒤에는 달라진 값과 그 원인을 같은 위치에서 설명한다.
- **완성 예시에서 독립 진단으로**. 입문에서는 주문 한 건을 처음부터 끝까지 시연한다. 중반부는 조건을 하나 바꿔 전후를 비교한다. 8부는 먼저 증거를 선택하고 가설을 수정하게 한다. 끝에는 답을 가린 회상 질문 하나와 관련 실습을 연결한다.
- **일관된 시각 문법**. 사용자·시스템·실행 단위·내부 기능·API 객체의 모양과 범례를 고정한다. 구조도는 정지 상태에서 읽혀야 한다. 통신, 상태 관측, 포함 관계를 다른 선과 짧은 동사로 구분한다. 색상 외에 기호와 텍스트를 병기한다. 핵심 수치는 해당 대상 옆에 둔다.
- **표현 방식 선택**. 시간 순서면 시퀀스, 병렬 처리면 여러 줄의 시간축, 배치면 후보 필터, 정책이면 허용표, 자원 수명이면 상태 전이, 장애면 증거 기반 분기를 쓴다. 움직이는 점은 실제 메시지 전송에만 쓴다. 제어 루프는 관측값과 목표값을 함께 갱신한다.
- **학습 맥락 유지**. 도식과 설명·실습 예시에서 동일한 주문 앱 이름, 버전, 주소를 쓴다. 재생·정지·한 단계·처음으로를 제공하고 모션 감소 시 수동 단계 전환만 사용한다. 모바일에서 두 대상만 보일 때도 소속 실행 단위·전체 중 위치·전체 보기·선택 복귀가 보인다.
- **검증 가능한 설명**. 각 장의 핵심 주장별로 공식 문서 절, 버전, 환경 전제, 관찰 명령과 예상 근거를 기록한다. 예시 출력은 모의 결과로 표시한다. 특정 CNI·CSI, 프록시 모드, 외부 LB, 자동 확장과 복구 조건을 보편적 동작으로 설명하지 않는다.

### 한 장을 끝까지 설계한 예시 · AUX-22

**질문** ‘주문 웹에서 DB로 바로 접속할 수 있어야 할까?’ 예시 환경은 NetworkPolicy 적용을 지원하는 CNI, 같은 네임스페이스의 web·api·db, DB 포트 TCP 5432다.

1. **맥락**. 쇼핑몰 운영자가 고객 주문을 받되 API만 DB를 읽고 쓰게 하려는 이유를 설명한다. 업무 요청과 운영자의 정책 선언을 구분한다.
2. **실행 구조**. web·api·db, API 서버, 노드 정책 에이전트와 데이터 경로를 표시한다. 선언을 읽는 쪽과 패킷을 처리하는 쪽을 분리한다.
3. **내부 기능**. 예시 정책 에이전트 하나를 펼친다. 대상 Pod 선택, 규칙 계산, 데이터 경로 반영의 입력과 출력을 표시한다. 실제 구현 이름은 채택한 CNI 문서와 대조한다.
4. **상세 동작**. 송신은 제한하지 않은 예시에서 DB 수신 격리 전 → 기본 거부 → api만 허용을 전환한다. web과 api의 새 연결 결과가 각각 ‘허용/허용 → 차단/차단 → 차단/허용’으로 바뀐다. 이어 api 송신도 격리하면 수신 허용만으로 충분하지 않음을 확인한다.
5. **검증**. Pod 라벨, 적용 정책, 두 출발지에서의 새 연결 관측을 나란히 비교한다. ‘왜 VXLAN 설정을 먼저 바꾸지 않았나?’로 회상한다. 패킷 캡슐화는 관련 자료로만 연결한다.

## 5. 구현 순서와 검수 기준

### 1차 시범 적용 후 설계 재검토

| 시범 장 | 검증할 설계 | 통과 조건 |
|---|---|---|
| DEP-03 | 한 서버 비교와 복귀 | 뒤로가기 없이 1노드와 선택 상태 복원. 다음 장은 C1-01 유지 |
| AUX-03 | 구조와 소유 관계 | Deployment가 직접 Pod를 만드는 것으로 읽히지 않으며 RS의 역할을 설명할 수 있음 |
| AUX-17 | 동일 데이터의 전후 비교 | 환경 변수와 파일 갱신 차이를 화면에서 확인. DYN-06으로 자동 이탈하지 않음 |
| AUX-22 | 정책 판단 | 출발지에 따른 허용 근거를 식별. DYN-11로 자동 이탈하지 않음 |
| AUX-24 | 장애 원인과 복구 | 미완료 정리 주체와 근거를 식별. DYN-15로 자동 이탈하지 않음 |

시범 장의 기존 화면과 수정 화면을 같은 문제로 비교한다. 사전 설명 없이 학습자가 현재 장, 다음에 펼칠 대상, 결과가 바뀐 이유를 말하고 원래 위치로 돌아오는지 기록한다. 잘못 선택한 경로와 이해하지 못한 용어를 남긴다. 장을 잃거나 실행 주체를 오해한 사례가 있으면 공통 설계를 수정한 뒤 재시험한다. 이 단계에서 검토를 거친 후 나머지 52개 장으로 확대한다.

### 편집 및 개발 작업

1. **목차와 자료 분류**. 57개 본문과 직접 참조하는 보충 자료에 유지·통합·재작성·참고 이동을 표시한다. DEP-02는 비교 상태로 유지하고 ABS 도입, SYS, C1-01의 중복 설명은 각 장에 필요한 분량만 둔다. 기존 ID를 삭제하지 않는다.
2. **장별 경로 정의**. 새 content/chapters.json에 장 ID, 질문, 첫 장면, 대상 시스템, 실행 단위 ID, 내부 기능 ID, 동작 시나리오, 관측값, 실습과 공식 근거를 기록한다. 공유 그림은 원본 ID와 강조 범위로 참조한다. 해당 장면이 없으면 작성 대기 상태로 표시하고 다른 주제의 대표 화면으로 대체하지 않는다.
3. **이동 상태 통합**. atlas-topics.js에서 기준 장과 현재 장면, 비교 출처를 분리한다. 상태 키에 장·분기·장면을 넣는다. app.js와 atlas-v3.js의 중복 헤더 생성을 한 곳으로 모은다. server.js는 비교 상태를 받는다. 기존 해시를 우선 해석하고 신규 공유 링크는 기준 장과 하위 장면을 함께 저장한다. 뒤로·앞으로, 새로고침, 복귀 시 단계·선택·확대·스크롤·키보드 초점·실습 초안을 복원한다.
4. **표현 확장**. engine/index.tsx와 layout.ts에서 현재 범위만 렌더링하고 기존 순서도와 공용 도형을 쓴다. atlas-learning.js의 시나리오 상태를 도식·설명·관측값이 함께 읽는다. 첫 시범에서는 비교·소유 관계·정책표·삭제 타임라인만 추가한다.
5. **확대**. 시범 검토 후 2~4부 잔여 장을 먼저 정비한다. 5~6부는 데이터 수명과 접근 판정, 7~8부는 장애 시간축과 증거 추적을 연결한다. 1부 잔여 장은 앞서 확정한 용어와 비교 기준으로 맞춘다. 부마다 공식 근거와 예외 조건을 검수한다.

### 출시 전 합격 기준

- 정적 검사에서 57개 기준 장의 누락·중복 0건. L2 대상의 L3 소속, L4에 해당 기능이 참여하는지, 선택자와 관측값 참조를 검사한다. 의미상 연결은 편집자가 표의 질문을 기준으로 검수한다.
- 브라우저에서 57장 각각 본문 → 구조 → 내부 → 동작 → 본문, 직접 링크·새로고침·뒤로·앞으로를 검증한다. 한 장 안에서 진행 번호 변경 0건, 무관한 대표 경로 자동 이동 0건, 비교 출구 누락 0건을 요구한다.
- 1440×900, 1024×768, 390×844, 320×640에서 페이지 가로 넘침·버튼 가림·라벨 겹침·포커스 유실을 검사한다. 밝은 화면·어두운 화면·키보드·모션 감소 상태에서 같은 결과를 확인한다.
- 28개 CKA 실습, 기존 직접 링크와 진도, 숨은 실험판, 오프라인 단일 HTML 빌드 회귀를 검사한다. 브라우저 테스트 통과와 학습자 이해도 검증을 각각 보고한다.

## 6. 참고 기준

- [C4 도식 분류](https://c4model.com/diagrams) · [컴포넌트 범위](https://c4model.com/diagrams/component) · [동적 도식](https://c4model.com/diagrams/dynamic) · [배치도](https://c4model.com/diagrams/deployment)
- [System Pattern Atlas 공용 도형과 상태 표현](https://github.com/turastory/system-pattern-atlas/tree/main/src/shared/sim) · [UI Pattern Atlas 모션과 정지 프레임](https://github.com/ydj515/ui-pattern-atlas/blob/main/src/entities/pattern/ui/thumbnail-motion.css)
- Kubernetes 공식 문서 [아키텍처](https://kubernetes.io/docs/concepts/architecture/) · [Deployment](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) · [ConfigMap](https://kubernetes.io/docs/concepts/configuration/configmap/) · [Service](https://kubernetes.io/docs/concepts/services-networking/service/) · [NetworkPolicy](https://kubernetes.io/docs/concepts/services-networking/network-policies/) · [영속 볼륨](https://kubernetes.io/docs/concepts/storage/persistent-volumes/) · [인가](https://kubernetes.io/docs/reference/access-authn-authz/authorization/) · [클러스터 관리](https://kubernetes.io/docs/tasks/administer-cluster/) · [Finalizer](https://kubernetes.io/docs/concepts/overview/working-with-objects/finalizers/)

위 목록은 개정 기준이다. 57개 장의 문장별 공식 문서 대조와 학습자 시험은 구현 단계에 남아 있다.
