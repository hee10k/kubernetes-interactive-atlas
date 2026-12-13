# Kubernetes Interactive Atlas 순차 학습 개편 계획

2026-12-13 · [검토 기준 15f6f2b](https://github.com/hee10k/kubernetes-interactive-atlas/tree/15f6f2b) · 설계 검토용 · 서비스 적용 전

## 1. 한 번의 주문과 한 번의 배포를 끝까지 따라간다

**첫 장에서 서버 한 대로 받은 주문을 마지막 장에서 장애가 난 상태로 다시 검증한다.** 고객이 주문하는 경로와 운영자가 앱을 배포하는 경로를 처음에 분리한다. 배포한 앱이 고객 요청을 받는 지점에서 두 경로를 연결한다. 이후에는 데이터를 지키고, 접근을 제한하고, 운영 중 발생한 장애를 좁힌다.

새 기본 경로는 8부 57장이다. 현재 57장 중 42장의 순번이 달라진다. 주소·읽음·즐겨찾기·28개 실습 기록을 보존하고, 설치 환경이나 심화 설명이 본문을 가로막지 않게 한다. 구조 보기와 실험은 장 안에서 선택할 수 있다. 별도 초급 코스나 새 필수 페이지를 추가하지 않는다.

### 지금 순서대로 읽었을 때의 문제

| 확인한 구간 | 독자가 잃는 연결 | 수정 방침 |
|---|---|---|
| 첫 화면과 1부 | SYS → 서버 → 1노드 → 전체 구성 → 프로그램 지도. 무엇을 확대했는지 설명하기 전에 14개 요소와 17개 요소의 도식이 연속 등장한다. | 같은 주문을 작은 범위에서 보여주고, 두 경로를 구별한 뒤 운영자의 요청만 확대한다. 큰 그림은 전체 보기로 유지한다. |
| 현 9~21장 | Pod를 만드는 과정을 보고 나서야 Pod 내부를 배운다. 11장 DYN-04가 노드 배정까지 끝내고 12장 DYN-06으로 넘어간다. 21장 DYN-05는 미배정 상태부터 다시 시작한다. | Pod 기초와 요청량을 먼저 소개한다. 생성 → 배정 → 시작을 바로 연결한다. |
| 현 16~17장 | StatefulSet 실습은 Headless Service와 PVC를 이미 안다고 가정한다. 롤링 업데이트에서는 아직 설명하지 않은 준비 상태와 트래픽 전환을 함께 해석해야 한다. | 유형 선택은 스토리지 부의 종합 문제로, 버전 교체는 네트워크 부의 종합 문제로 옮긴다. |
| 현 23~33장 | Service 대상을 배우기 전에 네트워크 실행 프로그램 12개가 나온다. 내부 전달 원리인 VXLAN은 외부 진입과 정책까지 끝난 뒤에 등장한다. | 주소 → 대상 → 준비 → DNS → 연결을 먼저 완성한다. 프로그램과 노드 간 전달은 방금 본 연결을 해부할 때 배치한다. |
| 현 38~51장 | 요청 주체를 배우기 전 API 서버 내부부터 본다. 8노드 완성도를 보고 단일 제어 평면 설치로 되돌아간다. | 주체·권한 → 요청 검사 → 거부 근거 순으로 배운다. 설치·HA, 점검·복구, 확장으로 운영 과제를 구분한다. |
| 현 52~57장 | 워커와 제어 평면 장애 뒤 다시 Pod 삭제로 돌아간다. 마지막에 정리되지 않은 ConfigMap을 다루고 전체 서비스의 결말이 없다. | Pod → 객체 → 노드 → 제어 평면으로 조사 범위를 넓힌다. 마지막 장에서 고객과 운영자의 성공 여부를 따로 검증한다. |

### 경로 검증 결과와 해석 범위

저장소의 배포 기준 HTML을 Chromium 1440×900, 390×844에서 열었다. SYS의 ‘본문 시작’부터 하단 버튼으로 이동한 순서가 양쪽 모두 57장 목차와 일치했다. 역순 56회와 현재 목차 강조도 일치했다. 8개 도입 버튼은 각 부의 첫 본문으로 연결됐다. 단, 직접 다음 장으로 넘기는 동안에는 8개의 도입 화면이 한 번도 나오지 않는다. 중요한 설명을 도입 화면에만 두면 놓치게 된다.

목차는 부마다 01로 다시 시작하고 하단은 전체 순번을 쓴다. ‘다음 장’의 목적지 제목은 title 속성에만 있고, CKA 준비 화면은 별도 추천 순서를 제공한다. 방향을 잃는 원인으로 판단한 부분은 설계 가설이다. 실제 수강자의 이탈률과 학습 효과는 측정하지 않았다.

## 2. 화면 단위의 수정

### 첫 5분

1. SYS에서 첫 질문은 ‘고객의 주문과 운영자의 배포는 같은 곳으로 갈까?’로 단순화한다. 하단에는 ‘시작 · 서버 한 대에서 주문 받기’를 표시한다.
2. DEP-01에서 고객 → 웹 → 주문 API → DB를 한 번 완주한다. 직접 실행과 컨테이너 실행 전환 시 같은 앱의 주소와 관리 주체만 바꾼다.
3. C1-01에서 고객의 경로를 유지하고 운영자 → Kubernetes를 더한다. 방화벽, 외부 LB와 NodePort의 상세 경로는 4부에서 연다.
4. DEP-03에서 기존 앱 위치를 고정하고 관리 기능만 더한다. ‘서버 한 대와 비교’는 현재 장 안에서 열고, 돌아오면 다음 장은 C2-01이다.
5. C2-01에서 ‘앱 하나가 사라지면 누가 알아차릴까?’를 그림으로 먼저 보여 준다. 다음 부에서 실행 단위의 이름이 Pod라는 사실과 교체 방법을 설명한다.

### 가장 중요한 연결 구간의 실제 원고

| 장 | 마지막으로 남길 사실 | 다음 장으로 이어지는 한 문장 |
|---|---|---|
| DYN-03 | API에 배포 목표가 기록됐다. | “앱을 세 개 실행하겠다는 기록은 생겼습니다. 실제 Pod 객체는 누가 만들까요?” |
| DYN-04 | ReplicaSet이 관리할 Pod가 생겼지만 아직 실행할 노드는 정해지지 않았다. | “세 Pod의 노드 칸이 비어 있습니다. 이 중 첫 번째 Pod를 어디에 놓을지 따라가 봅시다.” |
| DYN-05 | 예시 Pod의 spec.nodeName이 채워졌다. | “실행할 장소가 정해졌습니다. 이 노드에서 첫 프로세스를 시작하는 주체는 누구일까요?” |
| DYN-06 | 컨테이너 프로세스가 시작됐다. | “프로세스는 실행 중입니다. 지금 주문을 보내도 될까요?” |
| AUX-05 | Running 상태여도 Ready가 거짓일 수 있다. | “준비 검사가 실패한 경우와 앱이 실제로 종료된 경우를 구분해 봅시다.” |

수업에서 멈춘 시점은 관찰용 단면이다. 실제 비동기 제어 루프가 순차적으로 서로를 호출한다는 뜻으로 그리지 않는다. DYN-04의 기존 6·7단계 직접 링크는 유지하고, 새 기본 재생은 5단계에서 마친다. DYN-05 진입 시 같은 예시 Pod를 강조한다.

### 본문을 읽는 규칙

- 상단에 ‘3부 · 03/11 · 전체 13/57’과 현재 질문을 표시한다. 바로 앞 장에서 확정된 사실은 한 문장만 둔다. 직접 링크로 시작한 사람도 이 문장으로 맥락을 복구한다.
- 기본 그림 하나에서 원인을 짚고, 하단의 관측값 한 줄로 결과를 확인한다. 구조 보기에서는 같은 사례의 실행 단위와 내부 판단을 본다. 실험에서 나와도 조건·재생 위치·본문 선택을 유지한다.
- 장을 넘기는 기본 행동은 한 개다. 하단에 ‘다음 · 노드 선택’처럼 목적지를 노출한다. 부가 바뀌면 ‘4부 시작 · 주소가 바뀌면?’처럼 표시한다. 320px에서는 짧은 제목을 쓰고 전체 제목은 접근성 이름에 제공한다.
- 도입 ABS는 선택 복습용으로 유지한다. 도입의 핵심 질문은 첫 본문에 통합한다. ‘도입 → 첫 본문 → 구조 보기’에서 같은 설명을 세 번 보지 않게 한다.
- 7부는 목차 안에서 ‘클러스터 구축과 HA’, ‘백업과 점검’, ‘용량과 기능 확장’의 세 묶음으로만 나눈다. 추가 전환 화면은 없다.
- 마지막 DYN-16에 주문 실패 사례의 결론을 넣는다. 기존 연결 유지, 신규 주문 성공, 관리 API 쓰기를 각각 확인하고 첫 화면에서 분리한 두 경로를 다시 그린다. 성공 여부를 자동 판정하거나 읽음으로 강제 처리하지 않는다.

## 3. 57장 순서와 장별 수정 지시

번호는 전체 순번이다. 링크는 검토한 기존 장을 열며 배포된 목차는 이전 순서다. ‘실습’은 현재 자료의 소속을 나타낸다. 실습의 권장 실행 시점은 4절을 따른다.

### 1부 · 서버 한 대에서 시작하기 (4장)

**운영 중인 쇼핑몰을 왜 Kubernetes에 맡길까?** 주문을 처리하는 앱과 실행 상태를 관리하는 플랫폼을 구별한다.

| 새 순번 | 기존 | 본문 | 제안 제목 | 수정할 내용 |
|---:|---:|---|---|---|
| 1 | 1 | [DEP-01](https://hee10k.github.io/kubernetes-interactive-atlas/#DEP-01) · 실습 | 주문 한 건 따라가기 | 직접 실행과 컨테이너 실행을 같은 서버에서 비교한다. 웹·API·DB만 남긴다. |
| 2 | 3 | [C1-01](https://hee10k.github.io/kubernetes-interactive-atlas/#C1-01) | 고객과 운영자의 두 경로 | 주문 경로와 배포 경로를 분리한다. 14개 요소 전체는 펼칠 때만 보인다. |
| 3 | 2 | [DEP-03](https://hee10k.github.io/kubernetes-interactive-atlas/#DEP-03) | 같은 서버에 관리 기능을 더하면 | 기존 앱 위치를 유지하고 관리 주체를 더한다. 컨테이너 종료와 노드 정지를 구별한다. |
| 4 | 4 | [C2-01](https://hee10k.github.io/kubernetes-interactive-atlas/#C2-01) | 누가 목표와 실제 수를 맞추나 | 기본은 API 서버·컨트롤러·스케줄러·kubelet의 책임과 상태 저장소만 보여준다. 17개 전체는 참고로 남긴다. |

### 2부 · 첫 배포에 필요한 약속 (6장)

**운영자가 무엇을 선언해야 주문 앱을 실행할 수 있을까?** 배포 명세에서 이름·실행 단위·복제 수·설정·요청량을 찾는다.

| 새 순번 | 기존 | 본문 | 제안 제목 | 수정할 내용 |
|---:|---:|---|---|---|
| 5 | 15 | [AUX-16](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-16) · 실습 | Pod 하나부터 보기 | 앱 컨테이너와 공유 네트워크부터 설명한다. init·sidecar·Sandbox의 상세는 첫 기동 후 펼친다. |
| 6 | 7 | [AUX-01](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-01) | Pod 명세 읽기 | 앞 장의 앱을 실제 예시로 삼아 metadata·spec·status를 구별한다. |
| 7 | 8 | [AUX-02](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-02) | 같은 이름을 어느 팀에서 쓸까 | cka-shop을 예시 공간으로 정한다. 클러스터 범위 객체와 한 번만 비교한다. |
| 8 | 9 | [AUX-03](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-03) | Pod 세 개를 유지하는 선언 | 하나의 Pod 템플릿을 Deployment로 감싼다. 여기서는 소유 관계만, 실제 생성 순서는 뒤에서 본다. |
| 9 | 18 | [AUX-17](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-17) · 실습 | 이미지 밖에서 설정 넣기 | 앱에 필요한 설정을 실행 전에 정한다. 파일 갱신 실험은 실행 후 응용으로 둔다. |
| 10 | 19 | [AUX-18](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-18) · 실습 | 얼마나 많은 자원이 필요한가 | requests는 배치 입력으로 먼저 읽는다. limits·OOM·QoS·Quota는 비교 자료로 구분한다. |

### 3부 · 선언이 실행이 되는 과정 (11장)

**배포가 접수된 뒤 언제 고객 요청을 받을 수 있을까?** API 저장, Pod 생성, 노드 배정, 실행, 준비의 차이를 관측값으로 말한다.

| 새 순번 | 기존 | 본문 | 제안 제목 | 수정할 내용 |
|---:|---:|---|---|---|
| 11 | 5 | [C2-02](https://hee10k.github.io/kubernetes-interactive-atlas/#C2-02) | 누가 API를 통해 협력하나 | 1부의 역할 중 이번 배포에 참여하는 제어 평면만 확대한다. 저장·관측을 짚고 곧바로 적용한다. |
| 12 | 10 | [DYN-03](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-03) · 실습 | 첫 배포 요청을 기록한다 | 지금까지 읽은 명세를 제출한다. 성공 응답 직후에도 실행을 보장하지 않는 지점에서 끝낸다. |
| 13 | 11 | [DYN-04](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-04) | 목표 3에서 미배정 Pod 3개까지 | 기존 7단계 중 Pod 생성까지 5단계를 본문에 둔다. 마지막 2단계는 DYN-05로 인계한다. |
| 14 | 21 | [DYN-05](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-05) | 어느 노드에서 실행할까 | 바로 앞의 미배정 Pod를 유지한다. 후보·점수·배정까지 한 번만 설명하고 nodeName을 보여준다. |
| 15 | 12 | [DYN-06](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-06) | 배정된 노드에서 프로세스를 시작한다 | 직전 nodeName을 유지하고 Sandbox·네트워크·이미지·시작·상태 보고 순으로 재생한다. |
| 16 | 13 | [AUX-05](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-05) | Running과 Ready를 구별한다 | 실행 직후 확인할 두 상태를 비교한다. 실제 트래픽 대상 변경은 4부에서 다룬다. |
| 17 | 14 | [AUX-06](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-06) | 컨테이너 하나가 종료되면 | 같은 Pod UID와 재시작 횟수에 집중한다. OOM 예시는 이 지점에서 다시 연다. |
| 18 | 55 | [DYN-14](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-14) | Pod 자체가 사라지면 | 앞 장의 동일 UID와 새 UID를 나란히 비교한다. 단독 Pod와 관리되는 Pod를 구별한다. |
| 19 | 6 | [C2-03](https://hee10k.github.io/kubernetes-interactive-atlas/#C2-03) | 실행 경로를 거꾸로 해부한다 | 이미 본 시작 동작을 kubelet·containerd·shim·커널에 대응시킨다. 단계 재생을 반복하지 않는다. |
| 20 | 20 | [AUX-12](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-12) | 배치 결과를 숫자로 검산한다 | 요청량이 다른 두 번째 배포로 전환한다. 현재 사용률과 요청량 합의 차이를 계산한다. |
| 21 | 22 | [AUX-20](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-20) · 실습 | 여유가 있어도 배치되지 않는 이유 | 같은 후보에 taint와 affinity만 바꾼다. Pending 증거에서 원인을 확인하고 정상 상태로 되돌린다. |

### 4부 · 고객 요청을 앱으로 연결하기 (12장)

**Pod가 바뀌어도 고객은 어떻게 같은 주소로 접속할까?** 이름 조회와 패킷 전달, 내부 연결과 외부 진입, 정책 차단을 구분한다.

| 새 순번 | 기존 | 본문 | 제안 제목 | 수정할 내용 |
|---:|---:|---|---|---|
| 22 | 23 | [AUX-09](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-09) | 교체된 Pod 주소 확인 | DYN-14에서 교체된 Pod를 다시 보여준다. 고정된 호출 접점이 필요한 이유로 연결한다. |
| 23 | 25 | [AUX-04](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-04) · 실습 | 고정 주소와 바뀌는 대상을 잇기 | 라벨·선택자·EndpointSlice를 같은 앱 이름으로 설명한다. |
| 24 | 26 | [DYN-07](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-07) · 실습 | 준비되지 않은 대상 제외 | 3부의 Ready 변화를 신규 연결 대상 변경까지 이어 본다. |
| 25 | 27 | [DYN-08](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-08) · 실습 | 이름으로 주소 찾기 | 클러스터 내부 DNS의 답을 확인한다. DNS 성공과 요청 성공을 구분한다. |
| 26 | 28 | [DYN-09](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-09) | 그 주소로 연결하기 | 직전 DNS 응답을 첫 패킷의 목적지로 쓴다. 전달 규칙은 여기서 한 문장으로 소개한다. |
| 27 | 24 | [C2-04](https://hee10k.github.io/kubernetes-interactive-atlas/#C2-04) | 전달 규칙을 누가 만들었나 | 방금 본 패킷과 프로그램의 제어 경로를 겹쳐 본다. 전체 구성은 선택 시 펼친다. |
| 28 | 33 | [DYN-11](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-11) | 다른 노드까지 가는 경우 | 여기서 다중 노드 예시로 전환한다고 명시한다. VXLAN은 한 가지 구성 예시로 표시한다. |
| 29 | 29 | [AUX-19](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-19) · 실습 | 외부 고객에게 열 접점 선택 | NodePort·LoadBalancer와 HTTP 라우팅의 역할을 구별한다. 내부 전용과 공개 대상을 비교한다. |
| 30 | 30 | [DEP-13](https://hee10k.github.io/kubernetes-interactive-atlas/#DEP-13) | 외부 LB에서 노드까지 | 외부 DNS 조회 결과로 출발한다. 외부 LB가 NodePort로 보내는 참조 구성임을 밝힌다. |
| 31 | 31 | [C3-13](https://hee10k.github.io/kubernetes-interactive-atlas/#C3-13) · 실습 | 선언이 프록시 설정이 되는 과정 | 고객 요청 경로와 설정을 만드는 경로를 구별한다. 기존 요청 경로를 다시 그리지 않는다. |
| 32 | 32 | [AUX-22](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-22) · 실습 | 누구의 요청을 허용할까 | 정상 통신에서 출발해 송신·수신 조건을 바꾼다. 실습 끝에 정책 잔존 여부를 확인한다. |
| 33 | 17 | [DYN-13](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-13) · 실습 | 고객 요청을 받으며 버전 교체하기 | 복제 수·준비 검사·서비스 대상 변경을 한 장면에서 합친다. 실패와 복구를 확인한다. |

### 5부 · 앱이 교체돼도 주문 기록 남기기 (5장)

**주문 API는 바꿔도 되는데 DB도 똑같이 바꿔도 될까?** 데이터가 남는 조건을 설명하고 적합한 워크로드를 고른다.

| 새 순번 | 기존 | 본문 | 제안 제목 | 수정할 내용 |
|---:|---:|---|---|---|
| 34 | 34 | [AUX-07](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-07) | DB가 요구할 저장 공간 | 교체 뒤에도 남겨야 하는 주문 파일에서 PVC·PV·클래스를 도출한다. |
| 35 | 35 | [C2-05](https://hee10k.github.io/kubernetes-interactive-atlas/#C2-05) | 누가 공간을 공급하나 | 한 요청을 처리하는 프로비저너와 드라이버만 강조한다. |
| 36 | 36 | [DYN-12](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-12) · 실습 | Pod에서 파일을 쓸 수 있는 시점 | Bound에서 멈추지 않고 노드 게시와 파일 확인까지 이어 간다. |
| 37 | 37 | [AUX-21](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-21) · 실습 | 어떤 삭제가 데이터에 영향을 주나 | Pod와 PVC 삭제를 나눠 비교하고 회수 정책에 따른 결과를 확인한다. |
| 38 | 16 | [AUX-15](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-15) · 실습 | 웹·DB·배치 작업의 관리 방식 선택 | StatefulSet 실습이 요구하는 Headless Service와 PVC를 이미 배운 뒤 진행한다. 다른 유형은 보장 조건으로 비교한다. |

### 6부 · 관리 API에 대한 접근 통제 (3장)

**앱이 실행돼도 다른 팀의 정보를 읽지 못하는 이유는?** 통신 차단, 권한 부족, 변경 정책 거절을 구별한다.

| 새 순번 | 기존 | 본문 | 제안 제목 | 수정할 내용 |
|---:|---:|---|---|---|
| 39 | 39 | [AUX-08](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-08) | 누가 무엇을 읽을 수 있나 | ServiceAccount를 앱의 신원으로 소개하고 요청 주체·동사·범위를 대조한다. |
| 40 | 38 | [C3-01](https://hee10k.github.io/kubernetes-interactive-atlas/#C3-01) | API 서버가 요청을 검사하는 순서 | 동일한 주체의 조회와 쓰기를 비교한다. 첫 배포의 API 장면으로 연결한다. |
| 41 | 40 | [AUX-23](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-23) · 실습 | 실패한 관문 찾기 | 인증·인가·정책 거절의 관찰 근거만 비교한다. 전체 요청 순서를 재강의하지 않는다. |

### 7부 · 클러스터 설치·운영·확장 (11장)

**사용하던 클러스터를 직접 만들고 점검하려면?** 설치, 가용성, 유지보수, 확장을 서로 다른 운영 목표로 설명한다.

| 새 순번 | 기존 | 본문 | 제안 제목 | 수정할 내용 |
|---:|---:|---|---|---|
| 42 | 42 | [DYN-01](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-01) · 실습 | 첫 제어 평면 만들기 | 이제 운영자 관점으로 전환한다. 기존 앱 실습 환경과 분리한 설치 예시에서 시작한다. |
| 43 | 43 | [DYN-02](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-02) · 실습 | 워커를 등록하기 | 등록과 Ready의 차이를 확인한다. 단일 제어 평면이라는 한계를 지적한다. |
| 44 | 44 | [AUX-11](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-11) | 몇 대의 동의가 필요한가 | etcd 투표 멤버만 세어 본 뒤 고가용성 구성으로 넘어간다. |
| 45 | 41 | [DEP-09](https://hee10k.github.io/kubernetes-interactive-atlas/#DEP-09) | 8노드 예시에서 한 대를 잃으면 | 세 제어 노드와 다섯 워커의 위치를 확인한다. 앞의 설치 절차만으로 이 구성이 완성된다는 인상을 피한다. |
| 46 | 45 | [DYN-20](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-20) · 실습 | 상태를 어디까지 복원할 수 있나 | 설정 변경 전에 백업 범위를 확인한다. etcd 스냅샷과 DB 데이터 백업을 분리한다. |
| 47 | 46 | [DYN-18](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-18) · 실습 | 점검 대상 노드를 비우기 | 자발적 축출과 PDB·대체 용량을 확인한다. 같은 노드를 다음 점검 사례에 사용한다. |
| 48 | 47 | [AUX-26](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-26) · 실습 | 다음 노드로 넘어갈 조건 | Drain 순서는 되풀이하지 않고 버전·인증서·점검 후 복귀 기준에 집중한다. |
| 49 | 48 | [C2-07](https://hee10k.github.io/kubernetes-interactive-atlas/#C2-07) · 실습 | 지표 수집원 준비 | 설치 도구와 상시 실행 프로그램을 분리한다. 관찰할 CPU 지표를 남긴다. |
| 50 | 49 | [AUX-28](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-28) · 실습 | 무엇을 늘릴지 결정 | Pod 수, 개별 자원량, 노드 수 중 한 가지를 선택하게 한다. |
| 51 | 50 | [DYN-17](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-17) | 왜 바로 줄어들지 않을까 | 같은 부하 예시에서 목표·관측·안정화 구간을 따라간다. |
| 52 | 51 | [AUX-29](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-29) · 실습 | 새 관리 기능을 추가하기 | 자동 확장과 API 확장의 의미를 분리한다. 앞서 본 관측·조정 원리를 사용자 컨트롤러에 적용한다. |

### 8부 · 장애를 증거로 좁히기 (5장)

**고객 주문 실패를 어디부터 좁혀야 할까?** 현상·가설·반증·복구 확인을 한 흐름으로 완성한다.

| 새 순번 | 기존 | 본문 | 제안 제목 | 수정할 내용 |
|---:|---:|---|---|---|
| 53 | 52 | [AUX-27](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-27) · 실습 | 주문 실패 신고를 받는다 | 정상일 때의 주소·복제 수·준비 상태를 제시하고 첫 확인 근거를 고른다. |
| 54 | 56 | [DYN-19](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-19) | 종료 중인 요청은 어디로 가나 | 한 Pod가 내려가는 사례로 정상 종료와 연결 정리의 시간차를 구별한다. |
| 55 | 57 | [AUX-24](https://hee10k.github.io/kubernetes-interactive-atlas/#AUX-24) · 실습 | 종료와 객체 삭제를 구별하기 | 정리 의무가 남은 ConfigMap으로 대상 변경을 명시한다. 프로세스 종료와 API 객체 잔존을 비교한다. |
| 56 | 53 | [DYN-15](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-15) · 실습 | 워커를 잃었을 때 | 예정된 Drain과 비계획 장애를 대조한다. 대체 가능 조건과 관측 불가를 구별한다. |
| 57 | 54 | [DYN-16](https://hee10k.github.io/kubernetes-interactive-atlas/#DYN-16) | 관리 API와 주문 경로를 따로 검증하기 | 기존 주문, 신규 주문, 신규 배포의 결과로 원인을 구별한다. 첫 장의 주문이 다시 가능한지 확인하며 끝낸다. |

## 4. 실습에서 흐름이 끊기지 않게 하는 규칙

**한 장에서 설명한 개념, 예시 클러스터, 실제 실습이 같은 시점인지 표시한다.** 28개 실습을 모두 본문 사이에 강제로 끼워 넣지 않는다. 연속 학습, 실습만 따라가기, 시험 영역별 복습에서 같은 실습 ID를 사용한다.

| 발견한 차이 | 수정 지시 |
|---|---|
| DYN-03의 shop.yaml에 replicas가 없고 DYN-04의 시작 표시는 목표 3이다. | 연속 예시의 명세에 replicas 값을 3으로 명시하고 확인 출력과 자원 전제를 맞춘다. 독립 실습에서 한 개만 쓰면 ‘축소 실습’으로 표시하고 두 수치를 연결해 설명한다. |
| 처음 배우는 앱은 주문 API지만 독립 실습은 nginx를 사용한다. | 첫 실습에서 ‘shop-api는 연결을 확인하기 위한 예시 웹 서버’라고 밝힌다. 개념도의 실제 주문 거래와 실습 응답을 구분한다. |
| AUX-16을 앞당기면 기초 Pod 설명 직후 init·sidecar를 실습하게 된다. | 본문에는 Pod 하나와 공유 주소를 둔다. 상세 실습은 DYN-06 이후 권장한다. AUX-17·18의 파일 갱신과 OOM도 기동 이후로 미룬다. |
| DYN-13이 뒤로 가면서 앞선 실습의 정책이나 라벨 변경이 남을 수 있다. | 시작 시 대상 이름·컨테이너 이름·이미지·복제 수·선택자·정책을 확인한다. 독립 환경 준비와 연속 환경 복귀를 구별한다. 이름만 같다고 재사용하지 않는다. |
| 1노드에서 배운 뒤 다중 노드·외부 LB·동적 볼륨 공급을 당연하게 전제할 수 있다. | 전제가 달라지는 첫 장에 환경을 명시한다. 준비되지 않은 경우 모의 관찰로 계속 읽을 수 있게 한다. 설치·장애 실습의 대상 환경을 별도로 둔다. |

### 실습만 따라가는 권장 순서 (28개)

| 실습 구간 | 순서 |
|---|---|
| 서버와 첫 배포 | DEP-01 → DYN-03 |
| 실행과 배치 | AUX-16 → AUX-17 → AUX-18 → AUX-20 |
| 연결과 교체 | AUX-04 → DYN-07 → DYN-08 → AUX-19 → C3-13 → AUX-22 → DYN-13 |
| 데이터와 권한 | DYN-12 → AUX-21 → AUX-15 → AUX-23 |
| 설치·운영·확장 | DYN-01 → DYN-02 → DYN-20 → DYN-18 → AUX-26 → C2-07 → AUX-28 → AUX-29 |
| 진단 | AUX-27 → AUX-24 → DYN-15 |

본문에서 실습을 열면 ‘실습 닫기’는 읽던 장으로, ‘다음 실습’은 위 표로 연결한다. 주제·시험 영역 탭에서 추천하는 미완료 실습은 ‘영역 복습’으로 명시한다. 실습이 열리지 않은 본문에서는 두 번째 ‘다음’ 버튼을 노출하지 않는다.

## 5. 구현 순서와 의존성

| 순서 | 작업 대상 | 완료 조건 |
|---|---|---|
| P0 · 순서 정의 | 새 content/course.json에 부별 순서·도입·짧은 제목·실습 순서·전환 문장을 기록한다. scripts/build_learning.py가 검증해 모델에 포함한다. | 본문 57개와 실습 28개의 기존 ID 집합이 일치한다. DEP-02는 DEP-01의 비교 상태로만 센다. 보관 자료의 순서는 독립적으로 유지한다. |
| P0 · 이동 통합 | app.js의 chapters와 목차 그룹, atlas-topics.js의 opening·header·anchor, server.js의 직접 지정된 다음 장, atlas-v3.js의 CKA 로드맵·단축키·실습 추천을 같은 정의에서 계산한다. | DEP-01에서 모든 다음 장 경로가 C1-01로 일치한다. 하단·키보드·목차·도입 링크가 같은 경로를 따른다. |
| P0 · 인과관계 | DYN-03~06의 명세, 단계, 상태 스트립, 해설과 content/chapters.json을 함께 편집한다. 1부 C1-01·C2-01에는 기본 강조와 전체 보기를 나눈다. | 한 번의 배포에서 미배정 → 배정 → 시작이 한 번씩만 진행된다. 원본 상세 링크의 의미가 달라지지 않는다. |
| P1 · 본문 편집 | 장별 표에 따라 제목과 첫 문장·마지막 관측값·선행 자료를 수정한다. 4부 버전 교체와 5부 유형 선택은 앞의 지식을 통합하는 과제로 바꾼다. | 부마다 문제 하나를 해결한 결과가 다음 부의 출발점이 된다. 장 이동 뒤 이전 부 이름이나 번호가 남지 않는다. |
| P1 · 실습과 진도 | content/cka.json의 실제 자원과 준비·종료 상태를 확인한다. 1노드 필터, 최근 위치, 읽음·실습 완료·즐겨찾기를 ID 기반으로 유지한다. | 중간부터 열어도 예시 환경이 설명된다. 기존 완료 수는 동일하고 완료 항목이 새 부별 분모에 맞춰 재집계된다. |
| P2 · 통합 검토 | 기존 회귀 검사와 순차 독해 과제를 같은 빌드에 적용한다. | 전체 결과를 한 번에 검토한다. 일부 장별 승인 단계를 추가하지 않는다. |

현재 빌드는 chapters.json의 키 순서와 원본 순서의 일치를 요구하고, tests/test_learning_atlas.py는 실습 순서와 원본 순서가 같다고 가정한다. 이 검사를 지우면 누락을 발견하지 못한다. 원본과의 ID 집합 동일성, 과정 정의의 고유성과 선행 관계를 각각 검사하도록 전환한다. 자료의 part 필드를 직접 참조하는 제목과 목차도 같은 부 매핑을 사용한다.

## 6. 검증과 반영 결정

1. 1440×900, 1024×768, 390×844, 320×640에서 첫 화면 → 57장 → 역순 56회, 대괄호 단축키, 8개 도입, 28개 실습 링크를 대조한다. 마지막 장에서는 ‘다음 장’ 대신 첫 질문의 결과를 확인한다.
2. DEP-03 비교 복귀, DYN-04 옛 6·7단계 링크, AUX-15의 이전 부 북마크, DYN-13의 실습 초안, AUX-24의 실험 상태에서 새로고침·브라우저 뒤로가기·장 이동을 검사한다.
3. 1부에서 구조 보기를 열지 않은 학습자도 고객과 운영자의 경로를 구분할 수 있는지 본다. 3부에서는 배포 성공 후 왜 고객 요청이 실패할 수 있는지 설명하게 한다. 4부에서는 DNS 응답과 실제 연결을 구분하게 한다. 8부에서는 주문 성공과 배포 실패가 공존할 수 있는 이유를 묻는다.
4. 같은 문제로 기존판과 개편판을 비교한다. 선행 개념을 찾으러 되돌아간 횟수, 다음 목적지를 틀린 횟수, 증거 없이 답한 구간을 기록한다. 보고되지 않은 학습 성과를 수치로 가정하지 않는다.

### 검토 근거

- [현재 목차와 진도 계산](https://github.com/hee10k/kubernetes-interactive-atlas/blob/15f6f2b/app.js) · [상위·이전·다음 이동](https://github.com/hee10k/kubernetes-interactive-atlas/blob/15f6f2b/atlas-topics.js) · [서버 비교](https://github.com/hee10k/kubernetes-interactive-atlas/blob/15f6f2b/server.js)
- [원본 시퀀스](https://github.com/hee10k/kubernetes-interactive-atlas/blob/15f6f2b/data.json) · [단계별 상태와 로드맵](https://github.com/hee10k/kubernetes-interactive-atlas/blob/15f6f2b/atlas-v3.js) · [장별 실험](https://github.com/hee10k/kubernetes-interactive-atlas/blob/15f6f2b/content/chapters.json) · [실습 명세](https://github.com/hee10k/kubernetes-interactive-atlas/blob/15f6f2b/content/cka.json)
- [빌드 검증](https://github.com/hee10k/kubernetes-interactive-atlas/blob/15f6f2b/scripts/build_learning.py) · [회귀 검사](https://github.com/hee10k/kubernetes-interactive-atlas/blob/15f6f2b/tests/test_learning_atlas.py)
