# 쿠버네티스 아키텍처 지도책 해설서

웹 서비스로 이해하는 클러스터의 구조와 동작 원리

원본 Atlas 71개 도식의 ID를 유지합니다. 참조 환경: Linux, kubeadm, containerd, stacked etcd, Calico VXLAN, kube-proxy iptables. Gateway/CSI는 구현별 차이가 있습니다.

## 1부. 쿠버네티스와 전체 서비스

고객이 상품을 조회할 때와 운영자가 새 버전을 배포할 때는 서로 다른 시스템을 사용합니다. 이 차이를 이해하면 쿠버네티스가 전체 서비스의 어느 영역을 담당하는지 알 수 있습니다.

서비스를 운영하는 데 필요한 외부 시스템과 플랫폼의 책임을 구분합니다.

<!-- C1-01: 한글 보조도는 아래 원본 관계를 구분해 표시합니다. -->

### C1-01 쿠버네티스 플랫폼의 시스템 경계

![쿠버네티스 플랫폼의 시스템 경계](diagrams/C1-01.svg)

원본 지도책 4쪽

쇼핑몰을 운영하는 사람과 상품을 구매하는 사람은 같은 시스템을 사용하는 것처럼 보이지만, 요청 대상은 다릅니다. 고객은 업무 기능을 이용하고 운영자는 실행 환경의 상태를 관리합니다. 이 경계를 먼저 구분하면 나머지 그림의 화살표가 이해됩니다.

#### 그림의 구성과 흐름

Customer는 쇼핑몰에 HTTPS 요청을 보냅니다. Operator는 Kubernetes API에 배포 및 조회 요청을 보냅니다. Kubernetes에서 쇼핑몰로 향하는 선은 컨테이너의 배치와 상태 관리 관계를 나타내며 고객의 주문 요청 경로가 아닙니다. Registry에서 이미지를 받는 주체는 실제로 노드의 런타임입니다. Storage backend는 CSI 등으로 연결하며, Identity provider는 선택적인 사용자 인증 인프라입니다. Monitoring은 API와 메트릭을 관측합니다.

#### 실제 동작과 사례

운영자가 API Deployment의 복제 수를 3으로 변경해도 주문 처리 코드는 변하지 않습니다. 기존 고객 요청은 웹 서버와 API 서버를 거치고, 제어 시스템은 별도로 목표 실행 수를 맞춥니다. 플랫폼이 이미지 공급·저장소·인증 인프라까지 자체 제공한다고 가정하지 않습니다.

#### 문제가 발생하면

고객 접속이 실패하면 외부 URL과 앱 로그를 확인하고, 관리 요청이 실패하면 kubectl get --raw=/readyz 및 인증 상태를 확인합니다. 한쪽이 정상이라고 다른 쪽도 정상인 것은 아닙니다.

#### 생각해 보기

고객의 주문 요청이 kube-apiserver를 거치나요? 일반적인 쇼핑몰 요청은 거치지 않습니다. 관리 API와 업무 API는 서로 다른 인터페이스입니다.

참고: [R01](https://c4model.com/diagrams), [R02](https://kubernetes.io/docs/concepts/architecture/)

#### 두 종류의 요청

고객 요청: Browser → Web / API → PostgreSQL

관리 요청: Operator → API Server → etcd

### C1-02 쇼핑몰 서비스의 시스템 경계

![쇼핑몰 서비스의 시스템 경계](diagrams/C1-02.svg)

원본 지도책 5쪽

앞 그림이 플랫폼을 중심으로 봤다면 이 그림은 쇼핑몰의 업무 책임을 중심으로 봅니다. CI/CD는 소스 변경을 빌드하고 검증한 결과를 배포하는 자동화 시스템입니다.

#### 그림의 구성과 흐름

Customer는 External DNS에서 shop.example.test의 주소를 찾은 뒤 쇼핑몰에 접속합니다. Operator는 앱의 업무 설정과 운영을 관리하고 Kubernetes는 실행 상태를 조정합니다. CI/CD는 Registry에 이미지를 게시하고 Kubernetes에 매니페스트를 제출합니다. 두 요청은 별개입니다. External PostgreSQL은 클러스터 내 DB를 대신하는 선택 구성으로, API가 SQL을 전달합니다.

#### 실제 동작과 사례

이미지 태그 v2를 Registry에 올렸다고 현재 Pod가 자동으로 v2로 바뀌는 것은 아닙니다. 배포 설정에서 이미지 참조가 변경되어야 새 Pod가 만들어집니다. 외부 DB를 쓰면 앱 실행 위치를 바꾸더라도 DB 접근 주소와 자격 증명, 스키마 계약은 유지되어야 합니다.

#### 문제가 발생하면

DNS 조회, CI 빌드 결과, Registry의 이미지 digest, kubectl rollout status를 각각 확인합니다. 앱의 주문 성공 여부는 실제 HTTP 요청과 DB 결과로 검증합니다.

#### 생각해 보기

이미지 게시와 배포 요청을 구분하는 이유는? 이미지 저장소의 변경과 실행 중 워크로드의 목표 상태 변경이 서로 다른 작업이기 때문입니다.

참고: [R01](https://c4model.com/diagrams), [R02](https://kubernetes.io/docs/concepts/architecture/)

### SL-01 기업 인프라의 시스템 지도

![기업 인프라의 시스템 지도](diagrams/SL-01.svg)

원본 지도책 6쪽

기업 서비스는 클러스터만으로 구성되지 않습니다. 외부 접속, 운영자 접근, 이미지 배포와 백업에 서로 다른 경로가 필요합니다. 이 그림은 여러 시스템을 같은 높이에서 배치한 시스템 지도입니다.

#### 그림의 구성과 흐름

Customer는 DNS를 조회하고 Service LB의 443 포트로 연결합니다. LB는 쇼핑몰의 실제 진입점에 트래픽을 전달합니다. Operator의 6443 요청은 API LB를 지나 Kubernetes API에 도달합니다. CI/CD는 Registry에 이미지를 저장하고 API에 배포를 선언합니다. 런타임이 이미지를 가져오고 앱의 영속 I/O는 스토리지에 도달합니다. Monitoring의 관측과 Backup repository로의 백업은 고객 요청과 다른 작업입니다.

#### 실제 동작과 사례

인터넷에 공개할 서비스 LB와 내부 관리 API LB를 나누면 고객에게 관리 포트를 노출할 이유가 없습니다. 스토리지 복제와 백업도 다릅니다. 실수로 삭제한 데이터가 복제되더라도 독립적인 복구 사본이 있으면 복원할 수 있습니다.

#### 문제가 발생하면

서비스 LB의 헬스체크, API LB의 readyz, Registry 접근, DB 백업의 복원 결과를 따로 점검합니다. DNS는 주소를 알려줄 뿐 이후 패킷의 중계 장치가 아닙니다.

#### 생각해 보기

API LB가 중단되면 모든 주문이 즉시 중단되나요? 기존 앱과 데이터 경로가 살아 있다면 주문은 계속될 수 있지만 관리와 복구는 제한됩니다.

참고: [R01](https://c4model.com/diagrams), [R02](https://kubernetes.io/docs/concepts/architecture/)

### C2-06 쇼핑몰 애플리케이션 구조

![쇼핑몰 애플리케이션 구조](diagrams/C2-06.svg)

원본 지도책 12쪽

쇼핑몰은 Kubernetes 없이도 실행 가능한 업무 시스템입니다. 고객 화면, 요청 처리, 영속 저장을 담당하는 프로그램을 분리해 보겠습니다.

#### 그림의 구성과 흐름

Customer는 Browser를 이용합니다. Browser는 Nginx에 HTTP(S) 요청을 보내 정적 파일을 받거나 API를 요청합니다. Nginx는 /api 경로를 Java API의 8080 포트로 프록시합니다. Java API는 주문을 검증하고 PostgreSQL의 5432 포트에 SQL을 전송합니다. 선택적인 Redis는 6379 포트의 RESP를 사용하여 캐시 등을 제공합니다.

#### 실제 동작과 사례

API에서 주문 행을 저장한 뒤 성공 응답을 반환하는 구조라면 DB 커밋이 주문 성공의 기준입니다. Redis의 캐시가 비어 있다고 주문 데이터가 사라지는 것은 아닙니다. 캐시를 쓰더라도 무효화 및 장애 시 처리 정책은 앱의 책임입니다.

#### 문제가 발생하면

웹 페이지가 열리는데 주문만 실패하면 Nginx upstream 로그, API 로그, DB 연결 및 트랜잭션 결과를 차례로 확인합니다. 외부 HTTPS 성공만으로 DB 정상 여부를 판단하지 않습니다.

#### 생각해 보기

Nginx가 주문의 재고 검증까지 담당하나요? 아닙니다. 이 예시에서는 API가 업무 규칙을 수행합니다.

참고: [R02](https://kubernetes.io/docs/concepts/architecture/), [R06](https://kubernetes.io/docs/concepts/services-networking/)

### DEP-12 온프레미스 기업 인프라

![온프레미스 기업 인프라](diagrams/DEP-12.svg)

원본 지도책 40쪽

기업 인프라에서 같은 서비스라도 고객 접근, 관리자 접근, 노드 간 통신, 데이터 접근은 다른 신뢰 경계를 가집니다.

#### 그림의 구성과 흐름

DMZ/edge에는 서비스 LB와 방화벽이 있고 DNS는 외부 이름 조회를 제공합니다. Management network에서는 VPN 또는 bastion을 통해 10.10.10.10:6443의 API LB에 접근합니다. Node network는 10.10.20.0/24, Pod CIDR은 10.244.0.0/16, Service CIDR은 10.96.0.0/12의 예시입니다. DB network는 10.10.30.0/24이며 CSI backend 및 backup 경로가 별도로 존재할 수 있습니다.

#### 실제 동작과 사례

CIDR은 주소 범위이며 Service CIDR은 반드시 별도 VLAN을 뜻하지 않습니다. 192.0.2.0/24는 문서용 주소이고 .test 이름은 실습 환경에서 별도로 해석해야 합니다. 방화벽 규칙은 각 통신 주체와 포트를 최소한으로 허용하도록 구성합니다.

#### 문제가 발생하면

관리 API 및 고객 URL을 각각 테스트하고 노드에서 ip route를 확인합니다. 노드 간 VXLAN, DNS, CSI 및 DB에 필요한 통신은 제품 설정을 기준으로 검증합니다.

#### 생각해 보기

쿠버네티스 NetworkPolicy가 외부 방화벽을 완전히 대신하나요? 아닙니다. 적용 대상과 신뢰 경계가 다릅니다.

참고: [R02](https://kubernetes.io/docs/concepts/architecture/), [R03](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/), [R20](https://kubernetes.io/docs/reference/setup-tools/kubeadm/implementation-details/)

## 2부. 클러스터의 물리적 구성

한 서버에서 세 프로세스를 실행하는 상황에서 출발합니다. 컨테이너를 도입하고 서버를 추가하면서 제어 프로그램과 업무 프로그램의 배치가 어떻게 달라지는지 살펴봅니다.

노드 수와 역할 수, API 객체의 논리적 범위를 혼동하지 않습니다.

### DEP-01 일반 Linux 서버 한 대

![일반 Linux 서버 한 대](diagrams/DEP-01.svg)

원본 지도책 29쪽

먼저 Kubernetes가 없는 일반 서버를 봅니다. 웹 서버, API, 데이터베이스는 서로 다른 프로세스이며 Linux가 CPU와 메모리, 파일과 소켓을 관리합니다.

#### 그림의 구성과 흐름

Linux server 01 내부의 Nginx는 80번, Java API는 8080번, PostgreSQL은 5432번 포트의 예시입니다. systemd는 각 서비스를 실행하고 재시작하도록 설정할 수 있습니다. DB 파일은 Local disk에 보관합니다. 고객은 DNS로 서버 주소를 찾아 웹에 접속하고 Nginx가 내부 API로 요청을 넘깁니다.

#### 실제 동작과 사례

모든 역할이 한 서버에 있어 구축은 간단합니다. 하지만 서버의 전원이나 디스크가 고장 나면 전체 서비스가 영향을 받습니다. systemd가 재시작할 수 있는 범위는 해당 서버의 프로세스입니다. 포트의 외부 노출 여부는 bind 주소와 방화벽에 따라 달라집니다.

#### 문제가 발생하면

systemctl status nginx, ss -lntp, df -h, curl로 서버 내부와 외부의 접근을 구분합니다. DB 포트를 인터넷에 직접 공개하지 않는 것을 기본으로 합니다.

#### 생각해 보기

서버가 꺼졌는데 systemd가 다른 서버에서 앱을 실행해 줄까요? 일반적으로 그렇지 않습니다.

참고: [R02](https://kubernetes.io/docs/concepts/architecture/), [R03](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/), [R20](https://kubernetes.io/docs/reference/setup-tools/kubeadm/implementation-details/)

### DEP-02 컨테이너 기반 서버 한 대

![컨테이너 기반 서버 한 대](diagrams/DEP-02.svg)

원본 지도책 30쪽

개발 PC에서 실행되던 프로그램이 운영 서버에서 실패하는 대표 원인은 런타임, 라이브러리, 설정, 권한이 서로 다른 경우입니다. 이미지는 사용자 공간의 실행 환경을 일정하게 만드는 방법입니다.

#### 그림의 구성과 흐름

한 서버에 Nginx, Java API, PostgreSQL 컨테이너를 배치합니다. Runtime은 이미지에서 실행 파일과 라이브러리를 준비하고 Linux kernel 위에서 격리된 프로세스를 시작합니다. 호스트 포트에서 Nginx 컨테이너에 접속하도록 설정하고 내부 네트워크를 통해 API와 DB를 연결합니다. DB의 Persistent volume은 컨테이너 쓰기 계층과 분리합니다.

#### 실제 동작과 사례

Java 21이 필요한 프로그램을 Java 17만 설치된 서버에 복사하면 실패할 수 있습니다. Java 21 기반 이미지를 사용하면 이 차이를 줄이지만 호스트 ISA·커널, 외부 DB, 네트워크와 실행 설정까지 자동으로 동일해지는 것은 아닙니다. 아직 다른 서버로의 재배치는 해결되지 않았습니다.

#### 문제가 발생하면

컨테이너 로그, 이미지 digest와 아키텍처, 포트 매핑, 볼륨 mount를 확인합니다. 이미지 빌드 성공과 앱 정상 응답을 따로 검증합니다.

#### 생각해 보기

컨테이너로 바꾸면 서버 한 대의 장애가 해결되나요? 아닙니다. 배치와 장애 영역을 별도로 확장해야 합니다.

참고: [R02](https://kubernetes.io/docs/concepts/architecture/), [R03](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/), [R20](https://kubernetes.io/docs/reference/setup-tools/kubeadm/implementation-details/)

### DEP-03 쿠버네티스 최소 1노드

![쿠버네티스 최소 1노드](diagrams/DEP-03.svg)

원본 지도책 31쪽

쿠버네티스에서 노드와 역할은 별개입니다. 한 컴퓨터에 제어 및 앱 실행 기능을 함께 둘 수 있습니다.

#### 그림의 구성과 흐름

Node 01에는 kubelet·containerd 호스트 프로세스와 kubeadm의 네 가지 제어 Static Pod가 실행됩니다. kube-proxy와 Calico node agent는 해당 구현을 설치했을 때 동작합니다. CoreDNS와 shop의 Web·API·DB Pod도 배치할 수 있습니다. 관리 API와 서비스 접점은 같은 호스트의 서로 다른 포트로 제공할 수 있습니다.

#### 실제 동작과 사례

kubeadm 기본 Control Plane NoSchedule taint는 일반 워크로드의 신규 배치를 제한합니다. 학습용 혼합 노드에서는 필요한 배치 조건을 구성해야 합니다. 하나의 etcd와 하나의 노드만 있으므로 장비 장애에 대한 HA는 없습니다.

#### 문제가 발생하면

kubectl get nodes, kubectl get pods -A -o wide, kubectl describe node로 배치와 taint를 확인합니다. CNI 설치 전 CoreDNS가 준비되지 않을 수도 있습니다.

#### 생각해 보기

전용 Worker가 없는 경우 Data Plane도 없나요? 아닙니다. 같은 노드에서 앱을 실행하고 패킷을 처리할 수 있습니다.

참고: [R02](https://kubernetes.io/docs/concepts/architecture/), [R03](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/), [R20](https://kubernetes.io/docs/reference/setup-tools/kubeadm/implementation-details/)

### DEP-04 제어 노드 1대와 Worker 1대

![제어 노드 1대와 Worker 1대](diagrams/DEP-04.svg)

원본 지도책 32쪽

두 대의 컴퓨터를 사용하면 제어용 자원과 업무용 자원을 물리적으로 구분할 수 있습니다. 다만 역할 분리와 이중화는 다릅니다.

#### 그림의 구성과 흐름

CP-01에는 API Server, etcd, Scheduler, Controller Manager와 노드 실행 환경이 있습니다. WK-01에는 kubelet, runtime, 네트워크 에이전트와 CoreDNS, 앱 Pod를 배치합니다. API 접점은 CP에, 서비스 접점은 Worker의 실제 진입점에 연결합니다. 별도 LB가 필수인 구성은 아닙니다.

#### 실제 동작과 사례

CP 장애에서는 기존 Worker의 앱이 계속 실행될 수 있으나 상태 변경과 재배치가 제한됩니다. Worker 장애에서는 제어 기능이 정상이어도 앱이 실행될 곳이 없을 수 있습니다. taint를 유지한 경우 CP에 자동으로 일반 Pod가 배치되지 않습니다.

#### 문제가 발생하면

두 노드에서 kubectl get nodes와 Pod의 NODE 열을 확인합니다. API 접근과 고객 서비스 헬스체크를 분리합니다.

#### 생각해 보기

두 대를 사용하면 자동으로 HA인가요? 두 역할 모두 단일 장애점일 수 있습니다.

참고: [R02](https://kubernetes.io/docs/concepts/architecture/), [R03](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/), [R20](https://kubernetes.io/docs/reference/setup-tools/kubeadm/implementation-details/)

### DEP-05 3노드: 제어와 실행 역할 분리

![3노드: 제어와 실행 역할 분리](diagrams/DEP-05.svg)

원본 지도책 33쪽

세 대의 노드를 확보했다면 한 대를 제어에, 두 대를 업무 실행에 사용할 수 있습니다. 이는 가장 단순한 전용 Worker 분리 구조 중 하나입니다.

#### 그림의 구성과 흐름

CP-01의 네 가지 핵심 Static Pod는 하나씩 실행됩니다. WK-01과 WK-02에는 Web·API 복제본과 CoreDNS를 분산 배치할 수 있습니다. DB는 예시에서 WK-02에 존재하는 선택 구성입니다. 각 노드는 kubelet/runtime과 필요한 CNI 및 Service 데이터 경로를 갖습니다.

#### 실제 동작과 사례

WK-01이 고장 나도 WK-02에 정상 복제본과 충분한 용량이 있으면 요청 일부를 계속 처리할 수 있습니다. 하지만 CP-01 고장은 제어 기능의 단일 장애점이며 WK-02의 단일 DB도 별도의 장애점입니다. 복제본 수만으로 분산 배치가 보장되지 않으므로 topology 정책을 고려합니다.

#### 문제가 발생하면

kubectl get pods -A -o wide와 각 Deployment의 readyReplicas를 확인합니다. LB가 정상 endpoint를 사용하며 DB가 응답하는지 검증합니다.

#### 생각해 보기

이 구성에서 etcd 장애를 한 대까지 허용할까요? 아닙니다. 투표 멤버가 하나뿐입니다.

참고: [R02](https://kubernetes.io/docs/concepts/architecture/), [R03](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/), [R20](https://kubernetes.io/docs/reference/setup-tools/kubeadm/implementation-details/)

### DEP-06 3노드: 역할 겸임 HA

![3노드: 역할 겸임 HA](diagrams/DEP-06.svg)

원본 지도책 34쪽

같은 세 대의 컴퓨터를 사용하더라도 모두 제어 역할과 실행 역할을 겸임시키면 제어 시스템의 장애 허용 구조를 만들 수 있습니다.

#### 그림의 구성과 흐름

각 Node에 API Server, etcd, Scheduler, Controller Manager와 kubelet·runtime이 있습니다. etcd는 3멤버, Scheduler와 Controller Manager는 일반적으로 각자의 리더 선출을 사용합니다. 일반 Pod 배치를 허용하면 Web·API 및 CoreDNS도 이 노드들에 분산됩니다. API LB는 정상 API Server로 연결합니다.

#### 실제 동작과 사례

한 노드가 고장 나도 두 etcd 멤버가 통신하고 API 접점이 정상이라면 제어를 계속할 수 있습니다. 앱이 제어 프로세스와 CPU·메모리를 경쟁할 수 있으므로 예약 자원과 request/limit이 중요합니다. 단일 DB가 실패한 노드에만 있으면 주문은 중단될 수 있습니다.

#### 문제가 발생하면

kubectl get lease -n kube-system, kubectl get nodes와 Pod 분포를 확인합니다. 자원 여유와 독립적인 DB 복구 조건도 확인합니다.

#### 생각해 보기

제어 HA가 있으면 서비스 HA도 성립하나요? 아닙니다. 고객 진입점, 앱, DB 및 저장소의 조건을 별도로 확인해야 합니다.

참고: [R02](https://kubernetes.io/docs/concepts/architecture/), [R03](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/), [R20](https://kubernetes.io/docs/reference/setup-tools/kubeadm/implementation-details/)

### DEP-07 4노드: 제어 HA와 실행 단일점

![4노드: 제어 HA와 실행 단일점](diagrams/DEP-07.svg)

원본 지도책 35쪽

세 대의 Control Plane을 유지하면서 앱 전용 서버를 한 대 추가할 수 있습니다. 이 구성은 제어 기능과 고객 기능의 가용성이 다르다는 사실을 잘 보여 줍니다.

#### 그림의 구성과 흐름

CP-01~03은 stacked etcd 및 제어 프로그램을 실행합니다. WK-01에 일반 앱과 CoreDNS를 배치합니다. 관리 API LB와 고객 서비스 LB는 각자의 backend를 사용합니다. 앱이 CP에 배치되지 않도록 구성했다고 가정합니다.

#### 실제 동작과 사례

CP 한 대가 실패해도 제어 과반이 남을 수 있습니다. 그러나 WK-01 전체가 실패하면 새 Pod를 배치할 Worker가 없고 기존 고객 연결도 실패할 수 있습니다. API Server가 정상이라고 주문 서비스가 정상인 것은 아닙니다.

#### 문제가 발생하면

kubectl get nodes와 Deployment의 Available 조건, 실제 외부 API 응답을 함께 확인합니다. Worker 용량 및 taint를 비교합니다.

#### 생각해 보기

제어 노드 세 대가 모두 정상인데도 앱을 복구하지 못할 수 있나요? 배치 가능한 Worker가 없으면 가능합니다.

참고: [R02](https://kubernetes.io/docs/concepts/architecture/), [R03](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/), [R20](https://kubernetes.io/docs/reference/setup-tools/kubeadm/implementation-details/)

### DEP-08 5노드: 전용 Worker 2대

![5노드: 전용 Worker 2대](diagrams/DEP-08.svg)

원본 지도책 36쪽

제어용 3대에 전용 Worker 2대를 추가하면 제어 장애 허용과 업무 복제본 분산을 함께 설계할 수 있습니다.

#### 그림의 구성과 흐름

CP는 각각 네 Static Pod를 실행하며 두 Worker는 Web·API 복제본과 CoreDNS 등을 분산할 수 있습니다. 각 노드에는 kubelet과 런타임, 선택한 CNI 및 Service 데이터 경로가 필요합니다. DB와 볼륨은 예시 배치에 맞춰 별도 운영해야 합니다.

#### 실제 동작과 사례

Worker 한 대를 잃어도 다른 Worker의 여유 자원, 복제본 배치, LB, DB가 정상일 때 서비스를 유지할 수 있습니다. 정상 시 총 용량을 거의 모두 사용했다면 장애 시 남은 노드로 대체 배치할 수 없습니다. 장애 후 용량을 먼저 계산합니다.

#### 문제가 발생하면

kubectl describe nodes의 Allocatable과 requests, topology spread 정책, PDB 및 LB 헬스체크를 대조합니다.

#### 생각해 보기

Worker가 두 대면 모든 앱이 자동으로 한 개씩 분산되나요? 보장되지 않습니다. 배치 제약을 선언하고 실제 결과를 확인해야 합니다.

참고: [R02](https://kubernetes.io/docs/concepts/architecture/), [R03](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/), [R20](https://kubernetes.io/docs/reference/setup-tools/kubeadm/implementation-details/)

### DEP-09 8노드 전체 참조 아키텍처

![8노드 전체 참조 아키텍처](diagrams/DEP-09.svg)

원본 지도책 37쪽

이 그림은 이후 모든 세부 도식의 기준입니다. CP 세 대와 WK 다섯 대를 같은 클러스터의 물리 배치로 표현했습니다. 상단의 관리 접점과 고객 접점을 먼저 나누고 각 노드의 내부 상자를 읽습니다.

#### 그림의 구성과 흐름

CP-01~03에는 각각 kube-system의 Static Pod로 관측되는 API Server, etcd, Scheduler, Controller Manager가 있습니다. 각 노드에는 호스트 서비스인 kubelet·containerd가 있고 kube-proxy와 calico-node는 예시 설치의 노드별 Pod입니다. WK-01·02는 Web과 CoreDNS, WK-02·03·04는 API 예시 배치입니다. WK-03의 CSI controller는 볼륨 공급을, WK-04의 Gateway controller/proxy는 외부 경로 설정과 실제 요청 전달을 담당합니다. WK-05는 PostgreSQL과 CSI node plugin 및 선택 GPU device plugin을 표시합니다. 실제 CSI node plugin은 저장소를 사용하는 대상 노드에 설치합니다.

#### 실제 동작과 사례

kube-system은 물리 영역이 아니라 Namespace입니다. calico-system, storage-system, gateway-system, gpu-system은 설치 방식에 따른 예시 이름입니다. 세 Scheduler 및 Controller Manager는 각자 리더를 선출하는 구조이고 API Server는 여러 인스턴스가 요청을 처리할 수 있습니다. etcd는 과반으로 상태를 합의합니다. WK-04의 단일 Gateway와 WK-05의 단일 DB는 예시이며 HA로 보장하지 않습니다.

#### 문제가 발생하면

kubectl get nodes -o wide, kubectl get pods -A -o wide, kubectl get ds -A, kubectl get lease -A를 대조합니다. CP에서는 /etc/kubernetes/manifests와 호스트 서비스 상태를 읽기 전용으로 확인합니다. 실제 Pod 분포는 그림과 달라질 수 있습니다.

#### 생각해 보기

Control Plane마다 kubelet이 필요한 이유는? API Server 등 자체 Static Pod도 해당 노드에서 실행해야 하기 때문입니다.

참고: [R02](https://kubernetes.io/docs/concepts/architecture/), [R03](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/), [R20](https://kubernetes.io/docs/reference/setup-tools/kubeadm/implementation-details/)

### C2-01 쿠버네티스의 실행 프로그램

![쿠버네티스의 실행 프로그램](diagrams/C2-01.svg)

원본 지도책 7쪽

C2에서는 시스템 내부에서 실제로 실행되는 프로그램을 찾습니다. C4의 Container는 실행 프로그램이나 데이터 저장소를 뜻하며 Kubernetes Container와 같은 개념은 아닙니다.

#### 그림의 구성과 흐름

Control Plane의 API Server는 etcd에 API 객체를 저장합니다. Controller Manager는 목표 상태의 차이를 관측하고 Scheduler는 미배정 Pod를 선택해 바인딩합니다. kubelet은 자기 노드에 배정된 Pod를 관측하고 CRI로 containerd를 호출합니다. 런타임은 Registry에서 이미지가 필요할 때 가져옵니다. kube-proxy와 Felix는 API의 네트워크 상태를 관측해 전달 규칙을 반영하고 CoreDNS는 이름 해석에 필요한 객체를 관측합니다. Gateway controller는 Route를 읽고 proxy를 구성합니다. CSI controller는 저장소를 제어하고 kubelet은 CSI node driver를 호출합니다. Metrics Server는 kubelet의 메트릭을 수집합니다.

#### 실제 동작과 사례

그림의 프로그램 상자는 논리적으로 한 개씩 표시했지만 실제로는 API Server 3개, 노드별 kubelet 8개처럼 인스턴스가 다수일 수 있습니다. shim은 노드에 존재하는 런타임 실행 보조 프로세스이며 자세한 호출 관계는 C2-03에서 살펴봅니다. Add-on은 모든 클러스터에서 반드시 설치되는 것이 아닙니다.

#### 문제가 발생하면

kubectl get pods -A -o wide는 API에 나타나는 Pod를 보여 줍니다. systemctl status kubelet containerd는 노드의 호스트 서비스를 확인합니다. 이 두 관측 결과를 DEP-09의 배치와 대조합니다.

#### 생각해 보기

Service와 Deployment가 C2에서 독립 실행 프로그램으로 표시되지 않는 이유는? API에 저장되는 선언 객체이지 프로세스가 아니기 때문입니다.

참고: [R01](https://c4model.com/diagrams), [R02](https://kubernetes.io/docs/concepts/architecture/), [R03](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/)

## 3부. 쿠버네티스가 관리하는 상태

실행 프로그램과 관리 객체는 서로 다른 대상입니다. API에 저장된 목표 상태가 실제 실행으로 바뀌는 과정을 이해하려면 객체 구조와 소유 관계, 실행 상태를 먼저 알아야 합니다.

실행 중인 프로세스와 API의 선언 및 관측 기록을 구분합니다.

### AUX-01 API 객체의 구조

![API 객체의 구조](diagrams/AUX-01.svg)

원본 지도책 61쪽

쿠버네티스 API 객체는 프로그램이 읽고 변경할 수 있는 구조화된 데이터입니다. YAML은 객체를 표현하는 형식 중 하나일 뿐입니다.

#### 그림의 구성과 흐름

Deployment는 apiVersion과 kind로 유형을 식별하고 metadata에 이름, namespace, UID와 resourceVersion 등의 정보를 가집니다. spec은 사용자가 요구하는 상태, status는 시스템이 관측하여 기록하는 상태를 표현합니다. 모든 API 객체가 반드시 spec/status를 갖는 것은 아닙니다. resourceVersion은 서버가 관리하는 불투명한 값입니다.

#### 실제 동작과 사례

spec.replicas=3이어도 status.readyReplicas가 2일 수 있습니다. 이 차이가 컨트롤러의 조정 대상입니다. resourceVersion은 단순 숫자 카운터처럼 해석하거나 다른 객체 간 순서를 비교하는 데 사용하지 않습니다.

#### 문제가 발생하면

kubectl get deploy shop-api -n shop -o yaml에서 metadata, spec, status를 비교합니다. kubectl explain deployment.spec.replicas로 필드 의미를 확인합니다.

#### 생각해 보기

status에 readyReplicas=3을 쓰면 컨테이너가 세 개 실행되나요? 아닙니다. 실제 실행을 관측한 결과와 목표 상태는 구분됩니다.

참고: [R13](https://kubernetes.io/docs/reference/using-api/api-concepts/)

### AUX-02 Namespace와 클러스터 범위

![Namespace와 클러스터 범위](diagrams/AUX-02.svg)

원본 지도책 62쪽

한 클러스터에 여러 서비스를 운영하면 같은 이름의 Deployment나 Secret을 구분해야 합니다. Namespace는 이름과 관리 범위를 분리하는 논리적 API 객체입니다.

#### 그림의 구성과 흐름

kube-system에는 주요 시스템 리소스, kube-node-lease에는 노드 heartbeat Lease, kube-public에는 공개적으로 읽을 수 있는 용도의 데이터가 있을 수 있습니다. shop에는 앱 리소스를 둡니다. calico-system 및 storage/gateway/gpu-system은 설치 제품에 따른 예시입니다. Node, PV, StorageClass, ClusterRole은 클러스터 범위입니다.

#### 실제 동작과 사례

Namespace가 달라도 같은 서버에서 Pod가 함께 실행될 수 있습니다. 별도 네트워크 격리나 CPU 예약이 자동으로 생기지는 않습니다. RBAC·ResourceQuota·NetworkPolicy 등 정책을 별도로 설정해야 합니다.

#### 문제가 발생하면

kubectl get ns, kubectl api-resources --namespaced=true 및 --namespaced=false로 범위를 확인하고 kubectl get pods -A -o wide로 실제 배치를 확인합니다.

#### 생각해 보기

kube-system은 물리적인 Control Plane 서버인가요? 아닙니다. 여러 노드에 존재하는 API 객체의 관리 범위입니다.

참고: [R13](https://kubernetes.io/docs/reference/using-api/api-concepts/)

### AUX-03 Deployment, ReplicaSet, Pod의 소유 관계

![Deployment, ReplicaSet, Pod의 소유 관계](diagrams/AUX-03.svg)

원본 지도책 63쪽

Deployment, ReplicaSet, Pod는 서로 다른 객체입니다. 소유 관계를 알면 Pod를 삭제해도 다시 생성되는 이유와 업데이트 중 기존 버전이 남는 이유를 이해할 수 있습니다.

#### 그림의 구성과 흐름

Deployment shop-api가 ReplicaSet v2를 관리하고 RS v2가 Pod A/B/C를 관리합니다. 실제 소유 관계는 metadata.ownerReferences로 기록됩니다. Selector는 대상 식별 조건으로 소유 관계와 같지는 않습니다. Garbage collection은 삭제 정책에 따라 종속 객체를 정리할 수 있습니다.

#### 실제 동작과 사례

업데이트 시 v1 RS와 v2 RS가 동시에 존재할 수 있습니다. 각각 별도의 템플릿과 복제 수를 가지며 Deployment controller가 수를 조절합니다. 직접 RS를 수정하면 상위 Deployment의 조정과 충돌할 수 있습니다.

#### 문제가 발생하면

kubectl get deploy,rs,pods -n shop와 kubectl get pod 이름 -o yaml의 ownerReferences를 확인합니다.

#### 생각해 보기

Pod의 이름만 보고 어느 Deployment 소속인지 확정할 수 있나요? ownerReferences를 따라 확인하는 것이 정확합니다.

참고: [R15](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/)

### AUX-05 Pod 생명주기와 Phase

![Pod 생명주기와 Phase](diagrams/AUX-05.svg)

원본 지도책 65쪽

Pod 상태는 하나의 문자열로 모두 설명할 수 없습니다. Phase는 수명주기의 요약이며 실제 준비 상태는 Conditions와 각 컨테이너의 상태를 함께 확인해야 합니다.

#### 그림의 구성과 흐름

Pending은 수락되었지만 필요한 실행 준비가 완료되지 않은 상태입니다. Running은 노드에 배정되고 컨테이너가 생성되었으며 적어도 하나가 실행 중이거나 시작·재시작 과정에 있는 상태입니다. Succeeded와 Failed는 종료 결과를 나타냅니다. Unknown은 상태를 얻지 못한 경우이며 그림의 전이는 예시입니다.

#### 실제 동작과 사례

kubectl get pods의 STATUS 열에 표시되는 CrashLoopBackOff는 Pod Phase가 아닙니다. Running이면서 Ready=False일 수 있으며 Pod는 수명 동안 일반적으로 한 노드에 바인딩됩니다. 종료된 Pod를 다른 노드에서 그대로 재사용하지 않습니다.

#### 문제가 발생하면

kubectl get pod 이름 -o yaml에서 status.phase, conditions, containerStatuses, restartCount를 함께 읽습니다.

#### 생각해 보기

Running과 Ready는 같은가요? 아닙니다. 실행 상태와 서비스 준비 상태는 서로 다른 관측 결과입니다.

참고: [R17](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/)

### AUX-06 컨테이너 상태와 재시작

![컨테이너 상태와 재시작](diagrams/AUX-06.svg)

원본 지도책 66쪽

Pod 내부의 각 컨테이너도 독립적인 실행 상태를 갖습니다. 프로세스가 종료되면 kubelet은 적용되는 restart 정책에 따라 재실행할 수 있습니다.

#### 그림의 구성과 흐름

Waiting은 이미지나 설정 준비 등 실행 전 대기 상태, Running은 실행 중, Terminated는 프로세스 종료 상태입니다. Restart policy는 해당 컨테이너를 다시 시작할지 결정하는 조건에 관여합니다. 실패가 반복되면 재시작 대기 시간이 늘어날 수 있습니다.

#### 실제 동작과 사례

Java API가 잘못된 DB 환경 변수 때문에 시작하자마자 종료되면 restartCount가 증가하고 CrashLoopBackOff가 보일 수 있습니다. 단순히 Pod를 삭제하면 원래 설정이 동일해 장애가 반복될 수 있습니다.

#### 문제가 발생하면

kubectl describe pod와 kubectl logs 이름 --previous에서 종료 코드, reason, lastState 및 오류를 확인합니다.

#### 생각해 보기

CrashLoopBackOff의 원인은 반드시 Kubernetes 자체 오류인가요? 아닙니다. 앱 실행 오류나 Probe 실패 등이 원인일 수 있습니다.

참고: [R17](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/)

## 4부. 클러스터의 제어 메커니즘

API Server와 etcd를 중심으로 여러 제어 프로그램이 각자 담당하는 상태를 관측합니다. Controller와 Scheduler는 서로 직접 명령을 넘기는 것이 아니라 API 객체를 변경하면서 협력합니다.

API 등록, 객체 생성, 노드 배정은 서로 다른 결과입니다.

<!-- C2-02: 한글 보조도는 아래 원본 관계를 구분해 표시합니다. -->

### C2-02 제어 계층의 프로그램

![제어 계층의 프로그램](diagrams/C2-02.svg)

원본 지도책 8쪽

제어 프로그램끼리 직접 명령을 릴레이하면 어느 단계에서 실패했는지 추적하기 어렵고 각 프로그램이 다른 상태를 기억할 수 있습니다. 쿠버네티스는 API 객체를 협력의 기준으로 삼습니다.

#### 그림의 구성과 흐름

kubectl은 HTTPS로 API Server에 접근합니다. API Server는 etcd 클라이언트 포트 2379에 TLS를 사용해 상태를 저장·조회합니다. Controller Manager는 목록 조회와 watch로 목표 상태를 관측하고 필요한 객체를 생성하거나 변경합니다. Scheduler도 API에서 미배정 Pod를 보고 바인딩을 기록합니다. kubelet은 배정된 객체를 읽고 실행 결과를 status로 보고합니다.

#### 실제 동작과 사례

replicas=3을 적용하면 API Server가 객체를 저장한 뒤 응답합니다. Controller와 Scheduler, kubelet이 그 이후 별도로 동작하므로 적용 성공과 실제 서비스 준비 사이에는 시간 차이가 생깁니다. 일반적인 API 접근에서 다른 구성 요소가 etcd에 직접 쓰지 않습니다.

#### 문제가 발생하면

kubectl get deploy,rs,pods -n shop -o wide와 kubectl describe pod를 비교합니다. API가 정상인데 Pod가 Pending이면 저장과 스케줄링을 별도 단계로 봅니다.

#### 생각해 보기

Controller가 Scheduler를 직접 호출하나요? 아닙니다. API에 생성된 Pod 객체를 Scheduler가 관측합니다.

참고: [R02](https://kubernetes.io/docs/concepts/architecture/), [R04](https://etcd.io/docs/v3.7/learning/persistent-storage-files/)

#### API를 중심으로 나누어 보는 제어 흐름

객체 등록: kubectl → API Server → etcd

독립적인 관측: Controller / Scheduler → API Server → kubelet

<!-- C3-01: 한글 보조도는 아래 원본 관계를 구분해 표시합니다. -->

### C3-01 API Server 요청 처리

![API Server 요청 처리](diagrams/C3-01.svg)

원본 지도책 14쪽

API Server는 관리 요청을 받아 API 객체를 읽거나 변경하는 서버입니다. 아무 요청이나 etcd에 쓰게 하지 않으려면 신원 확인과 권한 검사, 변경 정책이 필요합니다.

#### 그림의 구성과 흐름

Authentication은 인증서나 토큰 등에서 요청자 신원을 확인합니다. Authorization은 이 신원이 해당 verb, resource, namespace에 권한이 있는지 판단합니다. REST handler는 API 경로의 요청을 처리하며 변경 요청은 admission 및 검증을 통과해야 합니다. Storage layer는 객체를 etcd에 저장하거나 조회합니다. Watch cache는 변화의 관측을 효율화하며 컨트롤러는 List/Watch로 정보를 얻습니다. 캐시와 저장소의 읽기 경로는 요청 조건에 따라 달라집니다.

#### 실제 동작과 사례

운영자가 shop에 Deployment를 생성할 때 인증이 실패하면 신원을 인정받지 못합니다. 권한이 없으면 보통 403을 받습니다. 권한이 있어도 admission 정책에 위반하면 변경이 거절될 수 있습니다. 그림의 저장 경로를 admission 우회로 읽으면 안 됩니다. 승인된 API 변경도 실제 Pod 준비를 보장하지 않습니다.

#### 문제가 발생하면

kubectl auth can-i create deployments -n shop, kubectl get --raw=/readyz를 사용합니다. 정책 거절 메시지와 API audit log(활성화 시), kube-apiserver 로그를 구분해 확인합니다.

#### 생각해 보기

인증이 성공하면 어떤 객체든 수정할 수 있나요? 아닙니다. 인가와 변경 정책을 별도로 만족해야 합니다.

참고: [R02](https://kubernetes.io/docs/concepts/architecture/), [R13](https://kubernetes.io/docs/reference/using-api/api-concepts/)

#### API 요청의 두 가지 처리 경로

변경 요청: 인증·인가 → Admission / 검증 → 저장 계층 → etcd

조회 요청: 인증·인가 → REST 처리 → 캐시 / 저장소

### C3-02 etcd의 상태 저장

![etcd의 상태 저장](diagrams/C3-02.svg)

원본 지도책 15쪽

API Server 여러 개가 같은 클러스터 상태를 다루려면 기준이 되는 저장소가 필요합니다. etcd는 키와 값으로 API 상태를 보관하며 분산 합의를 이용합니다.

#### 그림의 구성과 흐름

gRPC server는 KV·Watch·Lease 요청을 처리합니다. 일반적인 쓰기는 Raft를 통해 로그에 합의하고 WAL에 필요한 기록을 영속화합니다. 커밋된 로그가 적용되면 MVCC store의 리비전이 갱신되고 bbolt backend에 상태가 반영됩니다. Snapshot과 로그 압축은 저장 및 복구를 위한 상태 관리 기능입니다. 읽기와 watch의 경로는 쓰기와 다르며 선형화 가능 읽기는 별도 합의 확인 절차가 필요할 수 있습니다.

#### 실제 동작과 사례

Deployment의 replicas가 2에서 3으로 변경되면 클러스터 상태의 새 변경 기록이 생깁니다. 3멤버에서 한 멤버가 중단돼도 서로 통신하는 나머지 과반으로 합의를 진행할 수 있습니다. 2멤버가 중단되면 새로운 합의를 진행할 수 없습니다. etcd snapshot은 PostgreSQL 주문 데이터의 백업이 아닙니다.

#### 문제가 발생하면

권한 있는 관리 환경에서 etcdctl endpoint health 및 endpoint status를 인증 옵션과 함께 확인합니다. WAL·backend 저장 장치의 지연과 공간, 알람도 관찰합니다.

#### 생각해 보기

etcd는 API 서버가 관리하는 모든 애플리케이션 파일을 저장하나요? 아닙니다. API 객체 상태가 주 대상이며 업무 DB와 컨테이너 파일은 별도 저장소를 사용합니다.

참고: [R04](https://etcd.io/docs/v3.7/learning/persistent-storage-files/)

### C3-03 Controller Manager의 상태 조정

![Controller Manager의 상태 조정](diagrams/C3-03.svg)

원본 지도책 16쪽

모든 객체의 상태를 계속 전체 조회하면 비용이 큽니다. 컨트롤러는 캐시와 변경 알림, 작업 대기열을 이용해 필요한 객체를 반복적으로 확인합니다.

#### 그림의 구성과 흐름

Informer는 초기 List 및 Watch로 API 객체의 로컬 캐시를 유지하고 변경된 객체의 키를 큐에 넣습니다. 각 컨트롤러는 자기 책임에 해당하는 키를 처리합니다. Deployment controller는 ReplicaSet을, ReplicaSet controller는 Pod 수를, EndpointSlice controller는 서비스 대상 정보를, Node lifecycle controller는 노드 상태와 taint를 관리합니다. 결과를 API에 기록하고 다시 상태를 관측합니다. 그림의 큐는 공통 개념을 나타내며 실제로 각 컨트롤러가 별도 큐와 informer 등을 사용할 수 있습니다.

#### 실제 동작과 사례

API Pod 하나가 삭제되면 ReplicaSet controller가 부족한 개수를 계산합니다. 같은 변경 알림이 여러 번 도착하더라도 현재 상태를 다시 읽어 필요한 조정만 하는 것이 중요합니다. 재시도나 캐시 지연 때문에 모든 상태가 즉시 일치하지는 않습니다.

#### 문제가 발생하면

kubectl get rs,pods -n shop -w로 변화 관측, kubectl describe rs로 이벤트 확인, 필요 시 controller-manager 로그를 확인합니다.

#### 생각해 보기

Watch 이벤트 하나마다 정확히 하나의 Pod가 생성되나요? 아닙니다. 컨트롤러는 이벤트를 계기로 현재 상태와 목표를 비교합니다.

참고: [R02](https://kubernetes.io/docs/concepts/architecture/), [R14](https://kubernetes.io/docs/concepts/architecture/controller/)

### C3-04 Deployment Controller의 내부 판단

![Deployment Controller의 내부 판단](diagrams/C3-04.svg)

원본 지도책 17쪽

Deployment의 버전 변경은 모든 Pod를 한꺼번에 수정하는 작업이 아닙니다. 새 Pod 템플릿을 기준으로 새 ReplicaSet을 만들고 기존 그룹과 복제 수를 조정합니다.

#### 그림의 구성과 흐름

Observe Deployment/RS 기능은 현재 목표, 템플릿 및 ReplicaSet 상태를 읽습니다. Rollout calculation은 maxSurge와 maxUnavailable 등을 고려해 각 그룹의 목표 수를 결정합니다. RS management는 필요한 ReplicaSet을 생성하거나 scale을 변경합니다. Status calculation은 관측한 가용 복제 수 및 진행 상태를 Deployment status에 반영합니다.

#### 실제 동작과 사례

목표 3개, maxSurge=1, maxUnavailable=0이면 신규 Pod를 한 개 먼저 늘리는 방식으로 진행할 수 있습니다. 새 Pod가 가용해져야 기존 수를 줄일 수 있으므로 새 이미지가 잘못되면 업데이트가 멈출 수 있습니다. maxSurge는 종료 중인 Pod를 포함한 물리적 자원 사용의 절대 상한을 보장하지 않습니다.

#### 문제가 발생하면

kubectl rollout status deploy/shop-api -n shop, kubectl get rs -n shop 및 kubectl describe deploy를 확인합니다. 새 RS의 Pod 이벤트에서 이미지·probe·배치 오류를 찾아야 합니다.

#### 생각해 보기

Deployment controller가 직접 Java 프로세스를 실행하나요? 아닙니다. ReplicaSet의 목표를 변경하고 각 노드의 kubelet이 실제 실행을 관리합니다.

참고: [R14](https://kubernetes.io/docs/concepts/architecture/controller/), [R15](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/)

<!-- C3-05: 한글 보조도는 아래 원본 관계를 구분해 표시합니다. -->

### C3-05 Scheduler의 배치 판단

![Scheduler의 배치 판단](diagrams/C3-05.svg)

원본 지도책 18쪽

스케줄링은 컨테이너를 실행하는 일이 아니라 실행할 노드를 정하는 일입니다. 노드에 남은 CPU와 메모리뿐 아니라 저장소 위치, 배치 정책 등의 제약도 고려해야 합니다.

#### 그림의 구성과 흐름

Informer/cache는 API에서 Pod와 Node 정보를 관측합니다. Scheduling queue는 배치할 Pod를 관리하고 Filter plugins는 제약을 만족하지 못하는 노드를 제외합니다. Score plugins는 가능한 후보에 점수를 부여합니다. Reserve/Permit은 설정에 따라 예약 또는 대기·승인을 처리하고 PreBind/Bind가 필요한 준비와 API 바인딩을 진행합니다. 실패 시 재시도와 예약 해제가 발생할 수 있습니다.

#### 실제 동작과 사례

Allocatable CPU 4, 기존 request 3인 노드에는 CPU request 2인 Pod를 일반적으로 배치할 수 없습니다. 실제 CPU 사용률이 10%여도 마찬가지입니다. 선택 가능한 노드가 둘이면 점수 평가를 거치며 최종 배정 이후 런타임 실행은 kubelet이 맡습니다.

#### 문제가 발생하면

kubectl describe pod에서 FailedScheduling과 구체적인 사유를 확인합니다. kubectl describe node의 Allocatable 및 Allocated resources와 Pod의 requests를 대조합니다.

#### 생각해 보기

CPU 사용률이 가장 낮은 노드를 항상 선택하나요? 아닙니다. 요청량과 제약, 설정된 점수 정책을 기준으로 판단합니다.

참고: [R16](https://kubernetes.io/docs/reference/scheduling/config/)

#### 후보 선택과 실행은 서로 다른 단계

배치 결정: 대기 Pod → Filter → Score → Binding

실제 실행: kubelet → containerd → Linux 프로세스

### DYN-03 kubectl apply의 API 처리

![kubectl apply의 API 처리](diagrams/DYN-03.svg)

원본 지도책 43쪽

YAML 파일은 그 자체로 프로그램을 실행하지 않습니다. kubectl이 이를 API 요청으로 변환한 뒤 서버가 선언을 받아들여야 합니다.

#### 그림의 구성과 흐름

1. kubectl이 apply 변경 요청을 전송합니다. 2. API Server가 인증과 인가를 확인합니다. 3~4. 설정된 admission 및 검증에 따라 변경을 허용하거나 거부합니다. 5~6. 유효한 객체를 etcd에 저장하고 결과를 받습니다. 7. HTTP 응답을 반환합니다. 8. 컨트롤러는 List/Watch로 변경을 관측합니다. 마지막 단계는 별도의 비동기 관측입니다.

#### 실제 동작과 사례

예시로 shop-api Deployment의 replicas=3이 저장되면 API 객체가 생깁니다. 응답은 이 변경의 성공을 나타내지 이미지 pull이나 readiness까지 완료됐다는 의미는 아닙니다. apply 방식에 따라 PATCH의 구체적인 내용과 필드 소유권 처리가 달라집니다.

#### 문제가 발생하면

kubectl apply --dry-run=server -f 파일.yaml은 권한과 지원되는 admission을 포함한 서버 검증에 도움이 됩니다. 실제 배포 후 kubectl get deploy 및 events를 확인합니다.

#### 생각해 보기

API 응답이 성공했는데 Pod가 0개일 수 있나요? 컨트롤러가 아직 조정하지 않았거나 조정이 실패했다면 가능합니다.

참고: [R13](https://kubernetes.io/docs/reference/using-api/api-concepts/)

<!-- DYN-04: 한글 보조도는 아래 원본 관계를 구분해 표시합니다. -->

### DYN-04 Deployment와 ReplicaSet의 상태 조정

![Deployment와 ReplicaSet의 상태 조정](diagrams/DYN-04.svg)

원본 지도책 44쪽

Deployment와 ReplicaSet은 프로세스가 아니라 목표 상태를 가진 API 객체입니다. 두 객체의 컨트롤러가 역할을 나눠 Pod 객체를 생성합니다.

#### 그림의 구성과 흐름

1. 운영자가 Deployment를 적용합니다. 2. Deployment controller가 Deployment/RS를 관측합니다. 3. 필요한 RS를 생성하거나 scale을 변경합니다. 4. ReplicaSet controller가 RS와 소유 Pod를 확인합니다. 5. 부족한 Pod 객체를 생성합니다. 6. Scheduler는 미배정 Pod를 관측합니다. 7. 선택한 노드를 API에 바인딩합니다.

#### 실제 동작과 사례

replicas=3을 적용하면 RS가 3개의 Pod를 요청하지만 처음에는 모두 미배정일 수 있습니다. 각 Pod의 바인딩과 실행은 독립적으로 진행됩니다. kubelet이 실행하고 Ready 상태를 보고한 이후 서비스 대상에 반영될 수 있습니다.

#### 문제가 발생하면

kubectl get deploy,rs,pods -n shop -w로 변화 관측, kubectl get pod 이름 -o yaml에서 ownerReferences와 nodeName을 확인합니다.

#### 생각해 보기

Deployment가 Pod를 직접 소유하나요? 일반적인 Deployment의 Pod는 ReplicaSet이 소유합니다.

참고: [R14](https://kubernetes.io/docs/concepts/architecture/controller/), [R15](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/)

#### 상태 조정에 따라 생기는 API 객체

소유 관계: Deployment → ReplicaSet → Pod A / B / C

관측 경로: Deployment controller → API Server → ReplicaSet controller

### DYN-05 Scheduler의 노드 배정

![Scheduler의 노드 배정](diagrams/DYN-05.svg)

원본 지도책 45쪽

Pod가 생성된 후 아직 nodeName이 없다면 실행 장소를 정하는 스케줄링을 기다립니다. 자원과 정책 조건이 맞지 않으면 실행 전에 실패할 수 있습니다.

#### 그림의 구성과 흐름

1. Scheduler가 API에서 Pod·Node를 관측합니다. 2. Filter/Score 플러그인에 후보 평가를 수행합니다. 3. 적합 노드 및 점수를 얻습니다. 4. 설정된 Reserve, Permit, PreBind 등을 거칩니다. 5. 선택된 노드를 API에 바인딩합니다. 6. 해당 kubelet이 배정된 Pod를 관측합니다.

#### 실제 동작과 사례

스케줄링 cycle과 binding cycle은 구분됩니다. Filter에서 모든 후보가 탈락하면 즉시 바인딩하지 않고 조건 변화나 재시도 등을 기다립니다. Score는 필터를 통과한 노드 사이의 비교입니다. 저장소 topology도 배치 제약이 될 수 있습니다.

#### 문제가 발생하면

kubectl describe pod에서 PodScheduled 조건과 FailedScheduling 메시지를 확인하고 nodeName과 해당 노드의 자원·taint를 대조합니다.

#### 생각해 보기

Pending이면 항상 Scheduler 문제인가요? 아닙니다. 이미 배정됐지만 이미지·볼륨 등을 준비 중일 수도 있습니다.

참고: [R16](https://kubernetes.io/docs/reference/scheduling/config/)

### AUX-12 Scheduler의 자원 계산

![Scheduler의 자원 계산](diagrams/AUX-12.svg)

원본 지도책 72쪽

Scheduler는 현재 CPU 사용량 그래프만 보고 노드를 선택하지 않습니다. Node Allocatable과 기존 Pod의 요청량을 기준으로 새 Pod가 들어갈 수 있는지 판단합니다.

#### 그림의 구성과 흐름

그림의 새 Pod 요구량을 각 Worker의 남은 CPU와 메모리에 비교합니다. WK-01은 CPU 부족, WK-03은 메모리 부족으로 제외됩니다. WK-02는 자원 조건을 충족해 점수 평가 대상으로 남습니다. 그림은 자원 Filter만 보여 주며 추가 제약을 생략합니다.

#### 실제 동작과 사례

예를 들어 새 Pod가 2 CPU와 4Gi를 요청하고 남은 CPU/메모리가 WK-01=1/4Gi, WK-02=4/8Gi, WK-03=3/1Gi라면 WK-02만 이 조건에 통과합니다. init container, Pod overhead 등도 실제 요청량 계산에 반영될 수 있습니다.

#### 문제가 발생하면

kubectl describe nodes의 Allocatable/Allocated resources와 kubectl describe pod의 FailedScheduling을 비교합니다. kubectl top은 현재 사용량으로 요청량과는 다릅니다.

#### 생각해 보기

메모리가 실제로 남아 있으면 request를 초과해 새 Pod를 배치할 수 있나요? 기본 자원 Filter는 선언된 요청량을 기준으로 판단합니다.

참고: [R16](https://kubernetes.io/docs/reference/scheduling/config/)

## 5부. 노드에서 프로그램을 실행하는 과정

실행할 노드가 정해지면 kubelet이 런타임과 통신합니다. 이미지 파일을 확보하고 네트워크와 파일시스템을 준비하여 실제 Linux 프로세스를 실행하는 과정과 초기 부팅을 연결합니다.

실행 노드 선택과 프로세스 시작의 책임을 구분합니다.

### C2-03 노드 실행 환경

![노드 실행 환경](diagrams/C2-03.svg)

원본 지도책 9쪽

노드에 Java API 프로세스를 실행하려면 이미지 파일뿐 아니라 파일시스템, 네트워크, 프로세스의 격리 설정이 필요합니다. Kubernetes는 이 작업을 표준 인터페이스를 통해 런타임에 위임합니다.

#### 그림의 구성과 흐름

kubelet은 API에서 배정된 Pod를 읽고 Unix socket을 통한 CRI gRPC로 containerd를 호출합니다. containerd는 Registry에서 이미지 내용을 가져오고 CNI 실행 파일을 호출해 일반 Pod 네트워크를 구성합니다. Runtime v2의 shim은 컨테이너 작업의 생명주기를 지원하고 runc는 Linux의 namespace와 cgroup을 적용해 프로세스를 생성·시작합니다. runc는 장시간 실행되는 관리 데몬과는 다릅니다.

#### 실제 동작과 사례

Pod 한 개에 컨테이너 두 개가 있어도 네트워크 환경은 일반적으로 공유합니다. shim의 개수와 그룹화 방식은 런타임 구성에 따라 달라질 수 있습니다. kubelet이 정상이어도 런타임 socket 접근이 실패하면 새 컨테이너를 시작할 수 없습니다.

#### 문제가 발생하면

노드에서 systemctl status kubelet containerd, journalctl -u kubelet, crictl pods 및 crictl ps -a를 확인합니다. kubectl의 객체 상태와 런타임이 실제 보유한 작업을 구분합니다.

#### 생각해 보기

컨테이너의 실제 명령어를 실행하는 것은 Scheduler인가요? 아니요. 노드의 런타임이 커널을 통해 프로세스를 실행합니다.

참고: [R02](https://kubernetes.io/docs/concepts/architecture/), [R05](https://github.com/containerd/containerd/blob/main/docs/cri/architecture.md)

### C3-06 kubelet의 Pod 관리

![kubelet의 Pod 관리](diagrams/C3-06.svg)

원본 지도책 19쪽

API 객체에 기록된 목표와 실제 노드에서 실행되는 프로세스의 상태를 맞추는 주체가 kubelet입니다. 노드마다 한 개의 관리 에이전트가 동작하는 것이 일반적입니다.

#### 그림의 구성과 흐름

Pod sources/manager는 API에서 배정된 Pod와 로컬 static manifest를 관측합니다. Pod workers는 Pod별 동기화 작업을 수행하고 Runtime manager는 CRI를 호출합니다. Volume manager는 필요한 볼륨을 준비합니다. Probe manager는 HTTP/TCP/exec 등으로 상태를 검사하며 Status/Lease manager는 Pod 상태와 Node Lease 등 관측 결과를 API에 보고합니다. 이 기능들은 모두 독립적인 루프를 포함합니다.

#### 실제 동작과 사례

API Pod의 프로세스가 종료되면 kubelet은 restartPolicy에 따라 같은 Pod 안에서 컨테이너를 재시작할 수 있습니다. Pod 객체가 삭제되거나 노드를 잃으면 상위 컨트롤러가 새 Pod를 만들어야 합니다. 두 복구 방식은 UID와 네트워크 환경 관점에서 다릅니다.

#### 문제가 발생하면

kubectl describe pod, kubectl logs --previous, 노드의 journalctl -u kubelet 및 crictl ps -a를 비교합니다. Lease 갱신 중단과 앱 readiness 실패를 서로 다른 신호로 봅니다.

#### 생각해 보기

kubelet이 노드 장애 후 다른 서버의 Pod를 직접 실행하나요? 아닙니다. 자기 노드의 상태를 관리합니다.

참고: [R02](https://kubernetes.io/docs/concepts/architecture/), [R17](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/)

### C3-07 containerd의 실행 준비

![containerd의 실행 준비](diagrams/C3-07.svg)

원본 지도책 20쪽

이미지는 실행 중인 프로세스가 아닙니다. 런타임은 이미지의 파일 내용을 준비하고 Linux에서 실행할 수 있는 작업으로 바꿉니다.

#### 그림의 구성과 흐름

CRI plugin은 kubelet의 이미지·런타임 요청을 처리합니다. Image metadata는 이미지 참조를 관리하고 Registry에서 가져온 blob은 Content store에 저장됩니다. Snapshotter는 레이어를 풀어 root filesystem의 기반을 준비하고 컨테이너별 쓰기 영역을 구성합니다. Task/runtime service는 shim과 통신해 작업을 시작하고 Sandbox 네트워크는 CNI로 구성합니다.

#### 실제 동작과 사례

이미지 레이어가 이미 캐시되어 있다면 다운로드를 줄일 수 있습니다. 새 컨테이너를 시작해도 기존 이미지 레이어가 그대로 수정되는 것은 아닙니다. 같은 태그라도 Registry의 내용이 바뀔 수 있으므로 재현 가능한 배포에는 digest를 고려합니다.

#### 문제가 발생하면

crictl images, crictl inspectp, crictl ps -a, journalctl -u containerd로 이미지·Sandbox·실행 문제를 구분합니다. 런타임 내부 파일을 임의 삭제하지 않습니다.

#### 생각해 보기

이미지 pull 성공이 컨테이너 start 성공을 의미하나요? 아닙니다. 파일시스템 준비, 실행 명령, 권한 등 추가 조건이 필요합니다.

참고: [R05](https://github.com/containerd/containerd/blob/main/docs/cri/architecture.md)

### DYN-01 kubeadm init와 Static Pod 부팅

![kubeadm init와 Static Pod 부팅](diagrams/DYN-01.svg)

원본 지도책 41쪽

API Server를 Pod로 실행한다면 API Server가 없을 때 누가 그것을 시작하는지 의문이 생깁니다. kubeadm과 kubelet의 초기 부팅 과정을 보면 해결됩니다.

#### 그림의 구성과 흐름

1. kubeadm이 인증서·kubeconfig와 Static Pod 매니페스트를 작성합니다. 2. kubelet이 로컬 매니페스트를 읽습니다. 3. CRI를 통해 런타임을 호출합니다. 4. 런타임이 제어용 컨테이너를 시작합니다. 5. API Server는 etcd에 연결합니다. 6. kubeadm은 제어 기능이 준비되는지 기다립니다. 7. 준비 후 초기 리소스를 등록합니다.

#### 실제 동작과 사례

Static Pod는 Scheduler의 바인딩이 없어도 kubelet이 해당 노드에서 실행합니다. API가 가동되면 mirror Pod가 관측될 수 있습니다. kubeadm이 전체 부팅을 하나의 동기 호출로 처리하는 것은 아니며 CNI는 별도 설치가 필요한 경우가 많습니다.

#### 문제가 발생하면

CP에서 systemctl status kubelet containerd, crictl ps -a, journalctl -u kubelet과 Static Pod 로그를 확인합니다. API가 아직 없으면 kubectl보다 호스트 관측을 먼저 사용합니다.

#### 생각해 보기

API Server가 종료되면 kubelet은 이를 다시 시작할 수 있나요? 로컬 매니페스트와 런타임 등 조건이 정상이라면 가능합니다.

참고: [R03](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/), [R20](https://kubernetes.io/docs/reference/setup-tools/kubeadm/implementation-details/)

### DYN-02 Worker Node Join

![Worker Node Join](diagrams/DYN-02.svg)

원본 지도책 42쪽

Worker가 클러스터에 참가하려면 API Server의 주소와 신뢰할 인증서, 노드 자신의 자격 증명이 필요합니다.

#### 그림의 구성과 흐름

1. kubeadm join은 클러스터를 발견하고 CA를 검증합니다. 2. bootstrap 설정을 작성합니다. 3. kubelet이 CSR을 제출합니다. 4. 적절한 승인·서명 구성 요소가 이를 처리합니다. 5. kubelet이 서명된 인증서를 얻습니다. 6. Node 등록과 Lease 갱신을 시작합니다. 7. 런타임·네트워크 상태를 확인합니다. 8. Node 상태를 API에 보고합니다.

#### 실제 동작과 사례

join 명령 성공과 Ready는 같은 의미가 아닙니다. 노드가 등록되었지만 CNI가 초기화되지 않았거나 런타임이 비정상이면 NotReady일 수 있습니다. bootstrap token은 권한과 유효기간을 가진 민감 정보입니다.

#### 문제가 발생하면

kubectl get csr, kubectl get nodes, kubectl describe node와 노드의 kubelet 로그를 확인합니다. 미승인 CSR은 신원을 확인한 뒤 정책에 따라 처리합니다.

#### 생각해 보기

노드가 API에 등록된 것만으로 Pod 실행이 보장되나요? 런타임, 네트워크 및 배치 조건도 정상이어야 합니다.

참고: [R20](https://kubernetes.io/docs/reference/setup-tools/kubeadm/implementation-details/)

<!-- DYN-06: 한글 보조도는 아래 원본 관계를 구분해 표시합니다. -->

### DYN-06 Pod Sandbox와 컨테이너 실행

![Pod Sandbox와 컨테이너 실행](diagrams/DYN-06.svg)

원본 지도책 46쪽

Pod가 노드에 배정되면 kubelet은 그 노드에서 필요한 격리 환경과 컨테이너를 준비합니다. Pod Sandbox는 여러 컨테이너가 함께 사용할 실행 환경을 마련하는 데 관여합니다.

#### 그림의 구성과 흐름

1. kubelet이 RunPodSandbox를 요청합니다. 2~3. 일반 Pod라면 runtime이 CNI ADD를 호출하고 네트워크 준비 결과를 받습니다. 4~5. 필요 시 PullImage로 Registry에서 이미지 내용을 가져옵니다. 6. Create/StartContainer를 요청합니다. 7~8. containerd가 shim/runc를 이용해 작업을 시작하고 상태를 얻습니다. 9. kubelet이 API에 Pod 상태를 보고합니다.

#### 실제 동작과 사례

실제 구현에서는 이미지 확인, 볼륨 준비, init container 실행 등도 필요하며 작업 순서는 설정과 상태에 따라 달라집니다. hostNetwork Pod는 일반 Pod의 CNI 네트워크 구성과 다릅니다. 이미지가 캐시에 있으면 정책에 따라 다운로드를 생략할 수 있습니다.

#### 문제가 발생하면

FailedCreatePodSandBox와 ImagePullBackOff, CreateContainerConfigError를 구분합니다. kubectl describe pod 및 노드의 crictl pods/ps -a를 대조합니다.

#### 생각해 보기

Sandbox가 정상이라는 것은 API 프로세스도 준비되었다는 뜻인가요? 아닙니다. 컨테이너 시작과 readiness는 별도입니다.

참고: [R05](https://github.com/containerd/containerd/blob/main/docs/cri/architecture.md), [R17](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/), [R08](https://docs.tigera.io/calico/latest/reference/architecture/overview)

#### 노드에서 필요한 실행 준비

Sandbox 준비: kubelet → containerd → CNI

실행 요청: kubelet → containerd → shim / runc → Linux

## 6부. 네트워크의 구조와 실제 통신

Pod의 주소는 변경될 수 있습니다. 이름 해석, 대상 선택, 노드 간 패킷 전달을 담당하는 구성 요소가 각각 다르다는 점에서 출발합니다.

제어 프로그램의 API 관측과 실제 패킷 경로를 구분합니다.

### C2-04 네트워크 제어와 실제 전달

![네트워크 제어와 실제 전달](diagrams/C2-04.svg)

원본 지도책 10쪽

네트워크 연결에 필요한 규칙을 만드는 프로그램과 패킷을 전달하는 장치는 다를 수 있습니다. 이 그림에서 제어 화살표와 TCP 연결 화살표를 구분해 읽어야 합니다.

#### 그림의 구성과 흐름

kube-proxy는 Service와 EndpointSlice를 관측해 커널의 Service 규칙을 갱신합니다. Felix와 Calico controllers는 네트워크 상태와 정책, Calico 리소스를 관리합니다. containerd의 CNI ADD/DEL 호출은 IPAM과 veth 설정을 수행합니다. Nginx는 CoreDNS에 이름을 조회하고 API의 VIP로 TCP 연결합니다. 커널의 라우팅·iptables·conntrack이 backend를 선택하고 전달합니다. CoreDNS는 API에서 이름 해석 정보를 관측하며 외부 이름은 upstream resolver로 전달할 수 있습니다.

#### 실제 동작과 사례

API의 ClusterIP가 10.96.0.100이고 backend가 10.244.2.10:8080이라면 iptables 모드에서는 새 연결에 대한 목적지 변환이 발생할 수 있습니다. kube-proxy 프로세스 자체가 매 요청을 읽는 것은 아닙니다. Felix가 설정하는 Pod 경로와 정책은 Service 규칙과 별도의 기능입니다.

#### 문제가 발생하면

kubectl get svc,endpointslice -n shop, kubectl get pods -A -o wide를 확인하고 DNS 조회와 직접 Pod 연결을 분리해 검사합니다. 노드에서는 읽기 전용 ip route, iptables-save 등으로 구현을 확인할 수 있습니다.

#### 생각해 보기

CNI가 Service 부하 분산까지 반드시 수행하나요? 아닙니다. 참조 환경에서는 kube-proxy가 Service 규칙을 관리하며 CNI 구현에 따라 대체 구성이 가능합니다.

참고: [R06](https://kubernetes.io/docs/concepts/services-networking/), [R07](https://kubernetes.io/docs/reference/networking/virtual-ips/), [R08](https://docs.tigera.io/calico/latest/reference/architecture/overview)

### AUX-09 Node, Pod, Service의 주소 체계

![Node, Pod, Service의 주소 체계](diagrams/AUX-09.svg)

원본 지도책 69쪽

노드 주소, Pod 주소, Service 주소는 각각 다른 대상을 식별합니다. 특히 Service의 가상 IP는 별도의 물리 네트워크 카드에 붙어 있는 주소라는 뜻이 아닙니다.

#### 그림의 구성과 흐름

Node A는 Web Pod를, Node B는 API Pod를 실행합니다. 각 Node는 underlay에서 통신할 IP를 갖습니다. Web Pod가 API ClusterIP로 연결하면 구현된 Service 데이터 경로가 backend Pod를 선택합니다. Pod CIDR은 Pod 주소에 사용하는 범위입니다.

#### 실제 동작과 사례

노드 10.10.20.11과 10.10.20.12, Pod 10.244.1.10과 10.244.2.10, Service 10.96.0.100의 예시를 생각합니다. 노드망에서 Pod CIDR을 직접 라우팅할 수도 있고 VXLAN으로 캡슐화할 수도 있습니다. 주소 대역 충돌은 피해야 합니다.

#### 문제가 발생하면

kubectl get nodes -o wide, kubectl get pods -A -o wide, kubectl get svc -A 및 노드의 ip route로 서로 다른 주소를 확인합니다.

#### 생각해 보기

Service IP로 ping이 되지 않으면 Service가 실패한 것인가요? Service가 제공하는 TCP/UDP 등 지정 프로토콜과 포트로 검증해야 합니다.

참고: [R06](https://kubernetes.io/docs/concepts/services-networking/), [R07](https://kubernetes.io/docs/reference/networking/virtual-ips/)

### C3-09 Calico CNI의 네트워크 설정

![Calico CNI의 네트워크 설정](diagrams/C3-09.svg)

원본 지도책 22쪽

Pod에 IP가 있다는 사실과 실제 노드 간 통신이 가능하다는 사실은 다릅니다. CNI는 컨테이너 런타임의 네트워크 구성 요청에 대한 표준 인터페이스이며 Calico는 그 구현 예입니다.

#### 그림의 구성과 흐름

CNI config parsing은 ADD/DEL 요청의 설정을 읽습니다. IPAM은 주소 할당 상태를 관리하고 Pod IP를 반환합니다. Interface setup은 Linux network namespace에 veth 등 인터페이스를 연결하고 경로를 설정합니다. Endpoint registration은 Calico의 endpoint 정보를 저장합니다. Felix는 endpoint와 정책 변경을 관측해 노드의 전달 및 정책 규칙을 구성합니다.

#### 실제 동작과 사례

참조 환경은 Calico VXLAN입니다. Pod를 새로 만들 때 주소 할당이나 인터페이스 설정이 실패하면 Sandbox 생성이 완료되지 않을 수 있습니다. CNI가 시작하는 짧은 실행 파일과 계속 동작하는 calico-node 에이전트는 같은 역할이 아닙니다.

#### 문제가 발생하면

kubectl describe pod에서 FailedCreatePodSandBox를 확인하고 해당 노드의 CNI 설정, calico-node 로그, ip link 및 ip route를 검사합니다. 설치 방식에 따라 namespace와 datastore가 다를 수 있습니다.

#### 생각해 보기

Calico를 사용하면 모든 Pod 통신이 반드시 허용되나요? 네트워크 정책 및 실제 라우팅 상태에 따라 제한될 수 있습니다.

참고: [R08](https://docs.tigera.io/calico/latest/reference/architecture/overview)

### DYN-11 다른 노드의 Pod 통신

![다른 노드의 Pod 통신](diagrams/DYN-11.svg)

원본 지도책 51쪽

서로 다른 노드에 있는 Pod가 각자의 IP로 통신하려면 노드망을 통해 Pod 네트워크를 연결해야 합니다. VXLAN은 그 구현 방법 중 하나입니다.

#### 그림의 구성과 흐름

1. Pod A가 내부 IP 패킷을 veth로 보냅니다. 2. Node A에서 목적지 Pod가 원격 노드에 있음을 판단합니다. 3. VXLAN 장치가 내부 프레임을 UDP/IP로 캡슐화하여 Node B로 보냅니다. 4. Node B에서 외부 헤더를 제거하고 목적지 경로를 찾습니다. 5. veth를 통해 Pod B에 전달합니다. 6. 응답은 설정된 반환 경로로 돌아옵니다.

#### 실제 동작과 사례

참조 환경은 Calico VXLAN 예시로 일반적인 UDP 4789를 표시합니다. 원래 Pod IP를 내부 헤더에 유지하면서 외부 IP는 노드망에서 전달 가능한 주소입니다. MTU가 맞지 않거나 노드 간 방화벽이 캡슐화 트래픽을 막으면 원격 Pod만 실패할 수 있습니다.

#### 문제가 발생하면

동일 노드와 다른 노드의 Pod 연결을 비교하고 권한 있는 환경에서 ip route, ip -d link, tcpdump로 내부/외부 패킷을 관측합니다.

#### 생각해 보기

VXLAN이 모든 CNI의 필수 기능인가요? 아닙니다. Direct routing 등 다른 구현이 있습니다.

참고: [R08](https://docs.tigera.io/calico/latest/reference/architecture/overview)

### AUX-10 VXLAN 캡슐화

![VXLAN 캡슐화](diagrams/AUX-10.svg)

원본 지도책 70쪽

Overlay는 물리 노드망 위에서 별도의 논리적 통신망을 구성하는 방식입니다. VXLAN은 내부 Ethernet frame을 UDP/IP로 감싸 다른 노드로 보냅니다.

#### 그림의 구성과 흐름

그림을 바깥에서 안으로 읽으면 Outer Ethernet, Outer IP, Outer UDP, VXLAN, Inner frame이 중첩됩니다. 외부 IP는 일반적으로 터널 endpoint의 노드망 주소이고 내부 프레임에는 원래 Pod 간 통신 내용이 포함됩니다. VNI는 논리 네트워크를 식별하는 데 사용됩니다.

#### 실제 동작과 사례

일반 IPv4/UDP/VXLAN/Ethernet 예시에서는 내부 Ethernet payload를 운반하기 위한 헤더가 추가되어 물리 MTU보다 작게 Pod MTU를 설정할 필요가 있을 수 있습니다. VLAN·IPv6 등 환경에 따라 오버헤드는 달라집니다. VXLAN 자체가 암호화를 제공하지는 않습니다.

#### 문제가 발생하면

권한 있는 실습 노드에서 ip -d link show와 tcpdump -ni 인터페이스 udp port 4789를 확인합니다. 큰 패킷만 실패하면 MTU와 경로를 점검합니다.

#### 생각해 보기

캡슐화하면 원래 Pod IP가 사라지나요? 외부 헤더가 추가되며 내부 프레임의 주소는 캡슐 안에 남습니다.

참고: [R08](https://docs.tigera.io/calico/latest/reference/architecture/overview)

### AUX-04 Service, Selector, EndpointSlice

![Service, Selector, EndpointSlice](diagrams/AUX-04.svg)

원본 지도책 64쪽

Service가 Pod IP의 변화를 추적하는 데에는 이름이나 Pod의 개수보다 Label과 Selector가 중요합니다.

#### 그림의 구성과 흐름

Service api에는 대상 label 조건인 Selector가 있습니다. 조건에 맞는 Pod A/B를 EndpointSlice controller가 관측하고 EndpointSlice에 주소·포트·조건을 반영합니다. EndpointSlice는 kubernetes.io/service-name label 등으로 Service와 연결됩니다. Service는 Pod의 소유자가 아닙니다.

#### 실제 동작과 사례

예를 들어 Service selector가 app=shop-api인데 Pod의 label이 app=api이면 대상이 잡히지 않습니다. Pod가 Ready가 아니면 일반적인 전달 대상에서 제외될 수 있습니다. Selector가 없는 Service는 수동 또는 다른 controller가 endpoint를 관리하는 구성도 가능합니다.

#### 문제가 발생하면

kubectl get pods --show-labels -n shop, kubectl describe svc api -n shop, kubectl get endpointslice -n shop -l kubernetes.io/service-name=api -o yaml을 비교합니다.

#### 생각해 보기

Service를 삭제하면 소유 관계로 Pod도 자동 삭제되나요? 일반적인 Service는 Pod의 소유자가 아닙니다.

참고: [R06](https://kubernetes.io/docs/concepts/services-networking/)

### C3-08 kube-proxy 규칙 동기화

![kube-proxy 규칙 동기화](diagrams/C3-08.svg)

원본 지도책 21쪽

Service의 가상 IP는 일반적인 서버 프로세스가 bind한 주소가 아닐 수 있습니다. kube-proxy의 역할은 API의 목표 네트워크 상태를 실제 노드의 전달 규칙으로 바꾸는 것입니다.

#### 그림의 구성과 흐름

Service/EndpointSlice watch가 API에서 객체 변경을 읽고 Local state의 서비스·대상 매핑을 갱신합니다. Sync loop는 바뀐 상태에 맞는 규칙을 계산합니다. 이 예시의 iptables proxier는 커널 netfilter 규칙을 갱신합니다. 이후 고객 패킷은 커널에서 처리되며 kube-proxy의 API 요청을 매 패킷마다 기다리지 않습니다.

#### 실제 동작과 사례

API Pod의 IP가 10.244.2.10에서 10.244.3.20으로 바뀌면 EndpointSlice가 먼저 갱신되고 규칙 동기화가 이어집니다. 기존 연결은 conntrack의 기존 매핑에 영향을 받으므로 새 연결과 다르게 실패하거나 유지될 수 있습니다.

#### 문제가 발생하면

kubectl get endpointslice -n shop, kube-proxy Pod 로그, 노드의 iptables-save를 차례로 확인합니다. iptables 모드가 아닌 환경에서는 해당 구현의 관측 도구를 사용합니다.

#### 생각해 보기

kube-proxy가 잠시 정지하면 모든 기존 패킷이 즉시 중단되나요? 기존 커널 규칙은 남을 수 있지만 대상 갱신은 멈출 수 있습니다.

참고: [R06](https://kubernetes.io/docs/concepts/services-networking/), [R07](https://kubernetes.io/docs/reference/networking/virtual-ips/)

<!-- DYN-09: 한글 보조도는 아래 원본 관계를 구분해 표시합니다. -->

### DYN-09 ClusterIP를 통한 API 연결

![ClusterIP를 통한 API 연결](diagrams/DYN-09.svg)

원본 지도책 49쪽

Service VIP가 실제로 어디에 있는지 이해하려면 노드의 전달 규칙과 연결 상태를 확인해야 합니다. 이 예시는 kube-proxy iptables 모드입니다.

#### 그림의 구성과 흐름

1~2. kube-proxy가 Service/EndpointSlice를 관측하여 netfilter에 규칙을 반영합니다. 3. Web Pod가 10.96.0.100:8080으로 TCP 연결을 시작합니다. 4. 커널이 backend를 선택하고 DNAT합니다. 5. 실제 API Pod의 IP와 포트로 전달합니다. 6~7. 응답은 연결 추적에 의해 필요한 역변환을 거쳐 반환됩니다.

#### 실제 동작과 사례

예를 들어 backend가 10.244.2.10:8080이면 목적지가 VIP에서 Pod IP로 바뀝니다. conntrack은 연결의 매핑을 유지하며 기존 연결과 새 연결의 결과가 다를 수 있습니다. source NAT 여부나 경로는 설정과 통신 위치에 따라 다릅니다.

#### 문제가 발생하면

kubectl get svc api -n shop -o yaml과 endpointslice를 보고 대상 Pod IP에 직접 연결한 결과와 VIP 연결 결과를 비교합니다. 노드의 iptables-save는 읽기 전용으로 확인합니다.

#### 생각해 보기

HTTP 요청 하나하나를 kube-proxy 프로세스가 처리하나요? 이 모드에서는 커널이 패킷을 전달합니다.

참고: [R06](https://kubernetes.io/docs/concepts/services-networking/), [R07](https://kubernetes.io/docs/reference/networking/virtual-ips/)

#### Service VIP와 실제 대상 IP

연결 요청: Web Pod → 10.96.0.100:8080 → 10.244.2.10:8080

반환 경로: API Pod → 연결 추적 / 역변환 → Web Pod

### C3-10 CoreDNS의 질의 처리

![CoreDNS의 질의 처리](diagrams/C3-10.svg)

원본 지도책 23쪽

클러스터 내부에서 API Pod의 IP를 직접 기억하지 않고 이름으로 접근하려면 DNS가 필요합니다. CoreDNS는 DNS 프로토콜을 처리하는 실제 서버입니다.

#### 그림의 구성과 흐름

DNS listener는 보통 53번 UDP/TCP로 질의를 받습니다. Plugin chain은 Corefile에 따라 요청을 처리합니다. Cache plugin은 유효한 캐시 응답을 활용하고 Kubernetes plugin은 API에서 관측한 Service 등의 정보로 클러스터 도메인의 응답을 만듭니다. Forward plugin은 설정된 upstream resolver에 외부 질의를 전달할 수 있습니다. 그림은 플러그인의 기능 관계이며 고정된 호출 순서가 아닙니다.

#### 실제 동작과 사례

api.shop.svc.cluster.local의 일반 ClusterIP Service 질의는 Service IP를 반환합니다. Headless Service는 일반적으로 endpoint IP를 반환합니다. DNS 응답 후의 TCP 연결은 별도이므로 이름 해석이 성공해도 backend 장애가 있을 수 있습니다.

#### 문제가 발생하면

실습용 Pod에서 nslookup api.shop.svc.cluster.local, cat /etc/resolv.conf로 조회 경로를 확인합니다. CoreDNS Pod 상태와 Corefile, upstream 연결을 점검합니다.

#### 생각해 보기

CoreDNS는 API의 HTTP 요청을 중계하나요? 아닙니다. 이름 해석을 제공하고 실제 HTTP 연결은 Service 데이터 경로를 이용합니다.

참고: [R18](https://coredns.io/plugins/kubernetes/)

<!-- DYN-08: 한글 보조도는 아래 원본 관계를 구분해 표시합니다. -->

### DYN-08 클러스터 내부 DNS 조회

![클러스터 내부 DNS 조회](diagrams/DYN-08.svg)

원본 지도책 48쪽

Pod가 api라는 이름으로 연결하려면 먼저 IP를 알아야 합니다. CoreDNS는 클러스터의 이름 조회를 담당하며 Service 연결과는 별도입니다.

#### 그림의 구성과 흐름

1~2. Web Pod가 DNS Service의 53번 포트에 질의하고 노드 데이터 경로가 CoreDNS Pod에 전달합니다. 3. CoreDNS는 백그라운드에서 API 객체를 관측합니다. 4. 로컬 상태 또는 캐시로 이름을 해석합니다. 5. 클러스터 밖 이름은 필요 시 upstream에 질의합니다. 6~7. DNS 응답이 Web Pod에 돌아갑니다.

#### 실제 동작과 사례

같은 namespace의 api라는 짧은 이름은 검색 도메인에 의해 api.shop.svc.cluster.local 등으로 확장될 수 있습니다. CoreDNS는 일반적으로 질의할 때마다 API Server에 직접 조회하지 않습니다. 이후 API와 연결하는 TCP 요청은 별도입니다.

#### 문제가 발생하면

Pod의 /etc/resolv.conf, nslookup api.shop.svc.cluster.local, CoreDNS 로그 및 kube-dns Service endpoint를 확인합니다.

#### 생각해 보기

DNS가 반환한 주소로 연결이 실패한다면 DNS가 무조건 원인인가요? Service 대상, 포트, 정책 및 앱 상태도 조사해야 합니다.

참고: [R18](https://coredns.io/plugins/kubernetes/), [R06](https://kubernetes.io/docs/concepts/services-networking/)

#### 이름 조회와 실제 서비스 연결

DNS 질의: Web Pod → DNS Service 경로 → CoreDNS

실제 연결: Web Pod → API Service VIP → API Pod

### DYN-07 Readiness와 EndpointSlice 갱신

![Readiness와 EndpointSlice 갱신](diagrams/DYN-07.svg)

원본 지도책 47쪽

컨테이너가 실행 중이라고 해서 요청을 처리할 준비가 되었다는 뜻은 아닙니다. readiness 결과가 실제 Service 대상에 반영되는 과정이 필요합니다.

#### 그림의 구성과 흐름

1~2. kubelet이 API Pod의 readiness를 검사하고 결과를 얻습니다. 3. Ready condition을 API에 기록합니다. 4~5. EndpointSlice controller가 Pod·Service를 관측하고 endpoint 조건을 갱신합니다. 6~7. kube-proxy가 EndpointSlice를 관측하여 커널의 전달 규칙을 동기화합니다.

#### 실제 동작과 사례

DB 연결이 준비되지 않았을 때 readiness가 실패하도록 설정했다면 해당 Pod는 일반적인 Service의 정상 전달 대상에서 제외될 수 있습니다. readiness 실패는 보통 그 자체로 컨테이너 재시작을 유발하지 않습니다. publishNotReadyAddresses 등 예외와 상태 전파 지연도 고려합니다.

#### 문제가 발생하면

kubectl describe pod와 kubectl get endpointslice -n shop -o yaml을 대조하고 Service selector를 확인합니다. 새 요청을 보내 실제 전달 대상을 검사합니다.

#### 생각해 보기

Readiness 실패와 Liveness 실패의 효과는? 전자는 일반적인 서비스 대상 여부, 후자는 컨테이너 재시작과 관련됩니다.

참고: [R17](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/), [R06](https://kubernetes.io/docs/concepts/services-networking/)

### C3-13 Gateway Controller의 설정 변환

![Gateway Controller의 설정 변환](diagrams/C3-13.svg)

원본 지도책 26쪽

Gateway API는 외부 HTTP 경로를 선언하는 API이지 자체적으로 패킷을 처리하는 실행 파일이 아닙니다. 구현체는 선언을 실제 프록시 설정으로 바꿉니다.

#### 그림의 구성과 흐름

Watch 기능은 GatewayClass, Gateway, HTTPRoute 등 관련 객체를 관측합니다. Validation은 참조의 허용 여부와 지원 기능을 확인합니다. Translation은 허용된 listener와 route를 프록시 설정으로 변환합니다. Programming은 실제 Gateway proxy에 설정을 반영하고 Status 기능은 Accepted, ResolvedRefs, Programmed 등의 조건을 API에 기록합니다. 세부 구성 방식은 제품에 따라 다릅니다.

#### 실제 동작과 사례

/api를 shop의 API Service에 연결하는 HTTPRoute를 선언해도 controller가 설치되어 있지 않거나 잘못된 Gateway를 참조하면 동작하지 않습니다. TLS 종료 위치와 LB 구성은 별도로 설계해야 합니다.

#### 문제가 발생하면

kubectl get gateway,httproute -A 및 kubectl describe httproute로 조건을 확인합니다. 구현체의 로그와 실제 curl 요청을 대조합니다.

#### 생각해 보기

HTTPRoute 객체 자체가 HTTPS 연결을 받나요? 아닙니다. Gateway proxy 등 실제 데이터 경로가 연결을 처리합니다.

참고: [R19](https://gateway-api.sigs.k8s.io/docs/concepts/api-overview/)

### DYN-10 외부 HTTPS 요청의 실제 경로

![외부 HTTPS 요청의 실제 경로](diagrams/DYN-10.svg)

원본 지도책 50쪽

고객의 주문 요청은 관리 API의 배포 요청과 전혀 다른 경로를 사용합니다. 이 그림은 Gateway에서 TLS를 종료하는 예시입니다.

#### 그림의 구성과 흐름

1~2. Browser가 DNS에서 서비스 VIP를 얻습니다. 3~4. Service LB가 443 연결을 Gateway proxy로 전달합니다. 5. Gateway가 TLS를 종료하고 HTTP 경로에 따라 Nginx 또는 API로 라우팅합니다. 6~7. 실제 Java API가 PostgreSQL에 트랜잭션을 보내 커밋 결과를 받습니다. 8~10. HTTP 201이 Gateway 및 LB를 지나 Browser에 돌아갑니다.

#### 실제 동작과 사례

그림의 Nginx/API 상자는 두 역할을 합쳐 표시한 것입니다. Nginx가 직접 SQL을 실행한다는 뜻은 아닙니다. LB가 TLS를 종료하거나 Gateway가 다시 암호화하는 구성도 가능합니다. 응답을 잃어버린 경우 주문이 저장되지 않았다고 단정하지 말고 업무 멱등성을 고려해야 합니다.

#### 문제가 발생하면

DNS 조회, curl -v, Gateway/Ingress 로그, Nginx upstream 및 API 로그, DB 트랜잭션 결과를 차례로 확인합니다. 실제 .test 이름에는 실습 DNS 설정이 필요합니다.

#### 생각해 보기

고객 HTTP 201이 API Server의 응답인가요? 아닙니다. 쇼핑몰 API의 업무 응답입니다.

참고: [R06](https://kubernetes.io/docs/concepts/services-networking/), [R19](https://gateway-api.sigs.k8s.io/docs/concepts/api-overview/)

## 7부. 데이터 저장과 접근 제어

컨테이너를 교체해도 주문 기록을 유지하려면 실행 환경과 저장 장치의 수명을 분리해야 합니다. 저장 공간의 요청·할당과 실제 I/O를 나누고 API 접근 권한도 확인합니다.

객체의 Bound 상태와 노드에서의 실제 데이터 접근을 구분합니다.

### C2-05 스토리지 실행 프로그램

![스토리지 실행 프로그램](diagrams/C2-05.svg)

원본 지도책 11쪽

스토리지 API는 필요한 공간을 요청하는 관리 기능과 실제 데이터를 쓰는 기능을 분리합니다. DB가 SQL을 처리할 때마다 CSI controller를 호출하는 구조가 아닙니다.

#### 그림의 구성과 흐름

external-provisioner는 PVC를 관측하고 CSI controller의 CreateVolume을 호출한 뒤 PV를 생성합니다. external-attacher는 필요한 경우 VolumeAttachment를 관측하고 ControllerPublishVolume을 호출합니다. node-driver-registrar는 kubelet에 드라이버를 등록하고 kubelet은 CSI node driver에 NodeStage/NodePublish를 요청합니다. 실제 PostgreSQL의 파일 I/O는 커널을 거쳐 backend의 볼륨에 전달됩니다.

#### 실제 동작과 사례

PVC가 Bound여도 노드에서 mount에 실패하면 DB Pod는 준비되지 않습니다. 모든 저장소가 Attach나 Stage를 요구하는 것은 아닙니다. 스토리지 종류에 따라 네트워크 파일시스템, 블록 장치 등의 데이터 경로가 다릅니다.

#### 문제가 발생하면

kubectl get pvc,pv,storageclass와 kubectl get volumeattachment를 확인한 뒤 Pod 이벤트 및 CSI controller/node 로그를 비교합니다. 실제 파일 I/O 여부는 DB 로그로 검증합니다.

#### 생각해 보기

CSI controller 장애가 기존 DB의 모든 쓰기를 즉시 멈추게 하나요? 이미 연결된 데이터 경로가 정상이라면 기존 I/O는 계속될 수 있으며 새 볼륨 공급이나 연결은 실패할 수 있습니다.

참고: [R09](https://kubernetes.io/docs/concepts/storage/storage-classes/), [R10](https://kubernetes-csi.github.io/docs/deploying.html)

### AUX-07 PV, PVC, StorageClass의 관계

![PV, PVC, StorageClass의 관계](diagrams/AUX-07.svg)

원본 지도책 67쪽

Pod는 실제 디스크의 제품별 식별자를 직접 관리하지 않고 저장 공간의 요구 조건을 선언할 수 있습니다. PVC와 PV는 그 요구와 공급을 연결합니다.

#### 그림의 구성과 흐름

DB Pod는 claimName으로 PVC db-data를 참조합니다. PVC는 StorageClass와 용량·접근 조건을 요청합니다. PV는 실제 저장 자원을 나타내며 claimRef로 바인딩된 PVC를 식별합니다. StorageClass는 동적 공급의 provisioner와 정책을 지정합니다. 실제 저장소는 Storage backend에 있습니다.

#### 실제 동작과 사례

PV와 PVC의 바인딩은 일반적으로 일대일입니다. RWO는 한 노드의 읽기·쓰기를 뜻하며 반드시 한 Pod만 사용한다는 뜻이 아닙니다. 삭제 시 실제 볼륨이 삭제되는지는 ReclaimPolicy 등에 따라 달라집니다.

#### 문제가 발생하면

kubectl get pvc -n shop, kubectl get pv, kubectl get sc 및 kubectl describe pvc에서 class, capacity, access mode와 binding 상태를 확인합니다.

#### 생각해 보기

Pod를 삭제하면 PVC도 무조건 삭제되나요? 소유·보존 정책에 따라 다르며 단순 Pod 삭제로 PVC가 반드시 삭제되는 것은 아닙니다.

참고: [R09](https://kubernetes.io/docs/concepts/storage/storage-classes/), [R10](https://kubernetes-csi.github.io/docs/deploying.html)

### C3-11 CSI Controller 드라이버의 기능

![CSI Controller 드라이버의 기능](diagrams/C3-11.svg)

원본 지도책 24쪽

DB가 사용할 저장 공간의 생성과 노드 연결은 저장 장치 제품에 따라 구현이 다릅니다. CSI는 이를 표준 RPC로 요청할 수 있게 합니다.

#### 그림의 구성과 흐름

external-provisioner는 CreateVolume을, external-attacher는 필요한 경우 ControllerPublishVolume을 CSI gRPC endpoint에 호출합니다. 드라이버는 요청을 분배해 backend adapter로 실제 생성·삭제·연결·분리 작업을 수행합니다. backend는 제품 고유 API를 사용합니다. PV나 VolumeAttachment 등 API 객체를 조정하는 sidecar와 제품 기능을 수행하는 driver를 구분합니다.

#### 실제 동작과 사례

PVC가 10Gi의 공간을 요청하면 provisioner가 드라이버를 호출하고 성공 후 PV를 등록할 수 있습니다. storage backend의 용량이나 권한, topology가 맞지 않으면 생성에 실패할 수 있습니다. 모든 CSI driver가 Attach를 지원하는 것은 아닙니다.

#### 문제가 발생하면

kubectl describe pvc와 external-provisioner 및 driver 로그를 비교합니다. ProvisioningFailed이면 StorageClass와 backend 상태를 먼저 확인합니다.

#### 생각해 보기

CSI controller가 컨테이너 안의 /var/lib/postgresql 경로까지 직접 mount하나요? 아닙니다. 노드 쪽 드라이버가 실제 게시 경로를 준비합니다.

참고: [R09](https://kubernetes.io/docs/concepts/storage/storage-classes/), [R10](https://kubernetes-csi.github.io/docs/deploying.html)

### C3-12 CSI Node 드라이버의 기능

![CSI Node 드라이버의 기능](diagrams/C3-12.svg)

원본 지도책 25쪽

스토리지에 볼륨이 존재해도 Pod가 실행되는 서버에서 사용할 수 있도록 준비하지 않으면 파일을 읽을 수 없습니다.

#### 그림의 구성과 흐름

node-driver-registrar는 GetPluginInfo로 드라이버 정보를 얻고 kubelet의 플러그인 등록 경로를 이용합니다. kubelet의 CSI 요청은 node endpoint에서 처리됩니다. NodeStageVolume은 지원되는 드라이버에서 노드 공용 준비 경로를 만들고 NodePublishVolume은 Pod가 사용할 대상 경로를 준비합니다. Mount/device adapter는 실제 장치 연결이나 파일시스템 mount를 수행합니다.

#### 실제 동작과 사례

PostgreSQL Pod가 다른 노드에 재생성되면 그 노드에서도 볼륨 게시가 필요합니다. 기존 노드에 연결된 볼륨을 새 노드로 연결할 수 없는 경우 Multi-Attach 오류가 날 수 있습니다. 강제로 연결을 풀기 전 기존 쓰기가 중단됐는지 확인해야 합니다.

#### 문제가 발생하면

kubectl describe pod의 FailedMount 및 FailedAttachVolume 이벤트와 CSI node 로그, 권한 있는 노드의 findmnt를 확인합니다.

#### 생각해 보기

PVC Bound 상태는 DB가 데이터를 읽고 쓸 수 있음을 보장하나요? 아닙니다. 노드에서의 연결과 mount, 권한, 파일시스템 상태도 정상이어야 합니다.

참고: [R09](https://kubernetes.io/docs/concepts/storage/storage-classes/), [R10](https://kubernetes-csi.github.io/docs/deploying.html)

<!-- DYN-12: 한글 보조도는 아래 원본 관계를 구분해 표시합니다. -->

### DYN-12 PVC의 동적 공급과 마운트

![PVC의 동적 공급과 마운트](diagrams/DYN-12.svg)

원본 지도책 52쪽

PVC는 저장 공간을 요청하는 객체입니다. 실제 볼륨 생성과 Pod가 실행되는 노드에서의 사용 준비는 서로 다른 단계입니다.

#### 그림의 구성과 흐름

1~2. Provisioner가 PVC/StorageClass를 관측하고 CSI controller에 CreateVolume을 요청합니다. 3~4. volume handle을 받고 PV를 등록하면 바인딩이 진행됩니다. 5~7. 필요한 경우 Attacher가 VolumeAttachment를 관측해 ControllerPublishVolume과 결과 기록을 수행합니다. 8~10. kubelet은 배정된 Pod와 볼륨을 확인하고 지원 시 NodeStage, 이어 NodePublish를 요청합니다.

#### 실제 동작과 사례

WaitForFirstConsumer 정책에서는 노드 배치와 볼륨 공급이 함께 조정되므로 그림과 다른 순서로 진행될 수 있습니다. 모든 드라이버가 attach나 staging을 필요로 하지는 않습니다. Bound는 최종 mount 성공을 보장하지 않습니다.

#### 문제가 발생하면

kubectl describe pvc, kubectl get pv, kubectl get volumeattachment, kubectl describe pod를 순서대로 확인합니다. 이벤트에서 ProvisioningFailed, FailedAttachVolume, FailedMount를 구분합니다.

#### 생각해 보기

PV 생성에 성공했는데 DB가 시작되지 않는 이유는? 노드 연결·mount·파일 권한 또는 DB 자체 오류가 남아 있을 수 있습니다.

참고: [R09](https://kubernetes.io/docs/concepts/storage/storage-classes/), [R10](https://kubernetes-csi.github.io/docs/deploying.html)

#### 스토리지 제어와 데이터 접근

공급 제어: Provisioner → CSI controller → Storage backend

실제 데이터: PostgreSQL → Linux 파일 I/O → Storage backend

### DEP-11 외부 DB와 공유 저장소

![외부 DB와 공유 저장소](diagrams/DEP-11.svg)

원본 지도책 39쪽

업무 DB의 수명과 클러스터의 수명을 독립적으로 관리하고 싶다면 DB를 클러스터 밖에 배치할 수 있습니다. 앱의 파일 볼륨은 별도로 CSI를 이용할 수도 있습니다.

#### 그림의 구성과 흐름

WK-02·03의 API Pod는 DB network의 External PostgreSQL:5432에 연결합니다. DB는 자체 스토리지와 백업을 관리합니다. CSI node plugin은 Storage network의 backend에서 앱에 필요한 볼륨을 준비합니다. 이 두 경로는 서로 다른 서비스 의존성입니다.

#### 실제 동작과 사례

DB가 클러스터 밖에 있으면 앱을 재배치해도 DB 주소를 유지할 수 있지만 방화벽, DNS, 인증서, 연결 풀과 DB HA를 별도로 운영해야 합니다. 외부 DB라는 이유만으로 공유 스토리지나 복제의 장애가 사라지지 않습니다.

#### 문제가 발생하면

API Pod에서 허용된 DB 접속을 확인하고 DB 서버에서 connection과 로그를 관측합니다. PVC의 mount 문제는 DB 접속 문제와 별도로 조사합니다.

#### 생각해 보기

외부 PostgreSQL의 데이터는 etcd snapshot에 포함되나요? 포함되지 않습니다.

참고: [R02](https://kubernetes.io/docs/concepts/architecture/), [R03](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/), [R20](https://kubernetes.io/docs/reference/setup-tools/kubeadm/implementation-details/)

### AUX-08 RBAC과 ServiceAccount

![RBAC과 ServiceAccount](diagrams/AUX-08.svg)

원본 지도책 68쪽

앱이 Kubernetes API를 호출한다면 어떤 앱인지 확인하고 허용된 작업만 할 수 있게 해야 합니다. ServiceAccount는 워크로드의 API 신원으로 사용할 수 있습니다.

#### 그림의 구성과 흐름

API Pod는 serviceAccountName으로 api-sa를 사용합니다. RoleBinding의 subject는 ServiceAccount를 지정하고 roleRef로 Role 또는 ClusterRole을 참조합니다. RoleBinding은 해당 namespace 범위에서 권한을 부여합니다. ClusterRoleBinding은 ClusterRole을 참조해 클러스터 범위의 권한을 부여합니다.

#### 실제 동작과 사례

shop의 ConfigMap 조회만 필요한 API에 cluster-admin을 부여할 이유는 없습니다. 필요한 verb, resource와 범위로 제한합니다. 업무 서비스의 고객 인증과 Kubernetes API에 대한 ServiceAccount 인증은 별개입니다.

#### 문제가 발생하면

kubectl auth can-i get configmaps -n shop --as=system:serviceaccount:shop:api-sa는 적절한 impersonation 권한이 있을 때 사용할 수 있습니다. RoleBinding과 ClusterRoleBinding을 조사합니다.

#### 생각해 보기

ClusterRole을 RoleBinding으로 참조하면 항상 모든 namespace 권한을 얻나요? 아닙니다. RoleBinding이 부여하는 권한 범위는 해당 namespace입니다.

참고: [R13](https://kubernetes.io/docs/reference/using-api/api-concepts/)

## 8부. 서비스 확장과 업데이트

사용자가 늘어날 때 복제 수를 늘리고 새 버전을 배포할 때 기존 복제 수를 점진적으로 줄입니다. 메트릭과 목표 수를 변경하는 루프와 실제 실행 루프의 관계를 살펴봅니다.

목표 복제 수, 실제 실행 수, 고객 요청 가능 수는 서로 다릅니다.

### C2-07 선택적 확장 프로그램

![선택적 확장 프로그램](diagrams/C2-07.svg)

원본 지도책 13쪽

쿠버네티스 코어만으로 운영에 필요한 모든 지표, 외부 인프라, 인증 체계를 얻을 수 있는 것은 아닙니다. 필요한 기능을 추가하는 구조를 살펴봅니다.

#### 그림의 구성과 흐름

Metrics Server는 kubelet에서 자원 메트릭을 얻고 API Server의 aggregation 경로에 Resource Metrics API를 제공합니다. HPA controller는 해당 API를 조회하고 대상의 scale을 변경합니다. Cloud controller manager는 Node와 Service를 관측해 지원되는 클라우드 API를 호출합니다. API Server는 OIDC 설정 시 외부 발급자의 정보와 공개키를 이용합니다. 관측성 수집기는 로그·메트릭을 수집하여 외부 Monitoring에 보냅니다.

#### 실제 동작과 사례

온프레미스 환경에서는 클라우드 컨트롤러가 없을 수 있으며 LoadBalancer Service도 별도 구현이 필요합니다. Metrics Server는 장기 성능 이력 저장소가 아닙니다. 로그 수집기마다 수집 경로는 달라질 수 있습니다.

#### 문제가 발생하면

kubectl get apiservice 및 kubectl top pods -A로 메트릭 API를 확인하고 필요한 Add-on의 Deployment와 로그를 살펴봅니다.

#### 생각해 보기

HPA를 만든 것만으로 CPU 메트릭을 조회할 수 있나요? 지원되는 메트릭 API 및 대상의 적절한 설정이 필요합니다.

참고: [R02](https://kubernetes.io/docs/concepts/architecture/), [R11](https://kubernetes.io/docs/tasks/debug/debug-cluster/resource-metrics-pipeline/), [R12](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/)

### C3-14 Metrics Server의 리소스 메트릭

![Metrics Server의 리소스 메트릭](diagrams/C3-14.svg)

원본 지도책 27쪽

HPA가 CPU에 따라 복제 수를 조정하려면 누군가 실제 사용량을 수집해야 합니다. Metrics Server는 Kubernetes의 자원 메트릭 파이프라인에서 이 역할을 담당합니다.

#### 그림의 구성과 흐름

Node discovery는 API에서 수집 대상 노드를 찾습니다. Scraper는 kubelet의 HTTPS 메트릭 엔드포인트로 접근해 CPU·메모리 샘플을 수집합니다. Cache는 최근 샘플을 유지합니다. Aggregated API 요청은 API Server를 통해 Metrics Server의 API handler에 전달되며 handler가 캐시의 값을 반환합니다.

#### 실제 동작과 사례

메트릭 수집이 중단되면 kubectl top이나 CPU 기반 HPA가 값을 얻지 못할 수 있습니다. 그러나 현재 Pod 실행이 곧바로 중단되는 것은 아닙니다. 장기 저장, 로그 수집, 요청 지연 분석은 별도 관측성 도구의 영역입니다.

#### 문제가 발생하면

kubectl top nodes 및 kubectl get apiservice v1beta1.metrics.k8s.io를 확인하고 Metrics Server 로그의 kubelet TLS·네트워크 오류를 살펴봅니다.

#### 생각해 보기

Metrics Server가 직접 Pod를 늘리나요? 아닙니다. 메트릭을 제공하며 복제 수 계산과 변경은 HPA controller가 수행합니다.

참고: [R11](https://kubernetes.io/docs/tasks/debug/debug-cluster/resource-metrics-pipeline/)

### C3-15 HPA의 목표 복제 수 계산

![HPA의 목표 복제 수 계산](diagrams/C3-15.svg)

원본 지도책 28쪽

CPU 사용량이 일시적으로 늘었다고 무조건 Pod를 추가하면 과도한 확장과 축소가 반복될 수 있습니다. HPA는 목표 메트릭과 실제 관측 값을 비교하고 변경 정책을 적용합니다.

#### 그림의 구성과 흐름

Scale reader는 대상의 현재 복제 수를 읽고 Metrics client는 지정 메트릭을 조회합니다. Replica calculator는 관측값과 목표값의 비율을 사용해 목표 복제 수를 계산합니다. Stabilization/limits는 허용 범위와 변경 속도, 안정화 정책 등을 적용하고 Scale writer는 scale subresource를 변경합니다. Deployment controller가 이후 RS를 조정합니다.

#### 실제 동작과 사례

현재 3개, 평균 CPU utilization 80%, 목표 50%라면 단순 계산은 ceil(3×80/50)=5개입니다. 실제 결과에는 메트릭 누락, 준비 상태, 허용 오차, 최소·최대 수 및 behavior가 반영될 수 있습니다. CPU utilization은 설정된 request를 기준으로 계산됩니다.

#### 문제가 발생하면

kubectl describe hpa의 Current/Target, Conditions, Events와 대상 Deployment의 desired/ready 수를 비교합니다. CPU request나 메트릭 API가 없는지 확인합니다.

#### 생각해 보기

HPA가 5개로 늘려도 실제 Ready Pod가 3개일 수 있나요? 그렇습니다. 자원이 부족하거나 실행에 실패할 수 있습니다.

참고: [R12](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/)

<!-- DYN-17: 한글 보조도는 아래 원본 관계를 구분해 표시합니다. -->

### DYN-17 HPA의 메트릭 기반 확장

![HPA의 메트릭 기반 확장](diagrams/DYN-17.svg)

원본 지도책 57쪽

자동 확장은 요청이 많을 때 필요한 복제 수를 늘리고 줄이는 제어 루프입니다. 여기서는 CPU·메모리 자원 메트릭을 이용합니다.

#### 그림의 구성과 흐름

1~2. Metrics Server가 kubelet의 샘플을 수집하고 최근 값을 유지합니다. 3~5. HPA가 API를 통해 현재 scale과 메트릭을 읽고 Resource Metrics API가 결과를 제공합니다. 6. HPA가 목표 복제 수를 계산하고 정책을 적용합니다. 7. scale subresource를 변경합니다. 8. Deployment controller가 RS를 조정합니다.

#### 실제 동작과 사례

3개 Pod의 평균 CPU utilization이 80%, 목표가 50%이면 단순 비율 계산의 결과는 5개입니다. 실제 HPA는 누락된 메트릭·준비 상태·안정화 정책을 고려합니다. 새 Pod가 스케줄될 노드가 없다면 실제 실행 수는 목표에 미치지 못합니다.

#### 문제가 발생하면

kubectl top pods -n shop, kubectl describe hpa, kubectl get deploy,pods를 대조합니다. CPU request 설정과 metrics API 가용성을 확인합니다.

#### 생각해 보기

HPA는 물리 서버도 자동 추가하나요? 아닙니다. Node Autoscaler와 외부 인프라 연동이 별도 필요합니다.

참고: [R11](https://kubernetes.io/docs/tasks/debug/debug-cluster/resource-metrics-pipeline/), [R12](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/)

#### 복제 수의 계산과 반영

메트릭 제공: Metrics Server → API Server → HPA controller

목표 변경: HPA controller → API의 scale → Deployment controller

### DYN-13 Rolling Update의 복제 수 조정

![Rolling Update의 복제 수 조정](diagrams/DYN-13.svg)

원본 지도책 53쪽

서비스를 업데이트할 때 기존 복제본을 모두 종료한 뒤 새 버전을 실행하면 서비스가 중단될 수 있습니다. Rolling Update는 두 버전의 수를 조정하는 방식입니다.

#### 그림의 구성과 흐름

1. 운영자가 이미지 v1을 v2로 변경합니다. 2~3. Deployment controller가 템플릿 변경을 관측하고 새 RS를 생성/확장합니다. 4. RS controller가 새 Pod를 생성합니다. 5~6. Scheduler의 배정 이후 kubelet이 실행 상태와 readiness를 보고합니다. 7~8. Deployment controller가 가용 수를 관측하고 기존 RS를 축소합니다. 9. RS controller가 초과 Pod를 삭제합니다.

#### 실제 동작과 사례

목표 3, surge 1, unavailable 0이라면 정상 흐름에서 신규 한 개가 가용해진 다음 기존 한 개를 줄입니다. 준비되지 않는 신규 버전은 진행을 지연시킬 수 있습니다. DB 스키마 호환성이나 이미 처리 중인 연결의 안전한 종료는 별도 설계가 필요합니다.

#### 문제가 발생하면

kubectl rollout status, kubectl get rs -n shop -w, kubectl describe deploy로 진행 상태를 확인합니다. 문제가 확인되면 변경 범위와 데이터 호환성을 검토한 뒤 rollback을 결정합니다.

#### 생각해 보기

Rolling Update 설정만으로 무중단이 보장되나요? 아니요. 앱 readiness와 용량, 종료 및 데이터 호환성도 필요합니다.

참고: [R15](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/), [R17](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/)

### AUX-13 Rolling Update의 복제 수 변화

![Rolling Update의 복제 수 변화](diagrams/AUX-13.svg)

원본 지도책 73쪽

Rolling Update는 새 버전을 늘리고 기존 버전을 줄이는 조정입니다. 시간에 따라 복제 수를 표시하면 surge와 unavailable의 의미가 분명해집니다.

#### 그림의 구성과 흐름

t0의 기존 버전에서 시작해 t1에서 새 Pod를 추가하고 t2에서 가용 상태를 확인합니다. 이어 t3~t6에서도 신규 추가와 가용 확인, 기존 수 감소가 진행되는 예시입니다. 원본의 각 시점은 개념적 스냅샷이며 실시간으로 정확히 같은 단계가 보장되지는 않습니다.

#### 실제 동작과 사례

replicas=3, maxSurge=1, maxUnavailable=0이라면 신규 Pod 한 개를 추가해 총 4개 목표가 될 수 있고 가용해지면 기존 수를 줄입니다. 실제 종료 중인 Pod나 resource quota는 추가 영향을 줍니다. maxUnavailable은 업데이트에서 허용하는 가용 수의 감소를 뜻합니다.

#### 문제가 발생하면

kubectl get rs -n shop -w와 kubectl rollout status deploy/shop-api -n shop을 함께 관측합니다. 새 버전의 Pod 상태와 앱의 실제 성공률을 확인합니다.

#### 생각해 보기

새 Pod가 계속 NotReady라면 업데이트가 끝나나요? 가용 조건이 충족되지 않아 진행이 정체될 수 있습니다.

참고: [R15](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/)

### DYN-14 Pod 삭제 후 대체 Pod 생성

![Pod 삭제 후 대체 Pod 생성](diagrams/DYN-14.svg)

원본 지도책 54쪽

Pod를 삭제해도 그 Pod를 관리하는 ReplicaSet의 목표 복제 수는 바뀌지 않습니다. 이 차이가 자동 복구의 출발점입니다.

#### 그림의 구성과 흐름

1. 운영자가 관리 대상 Pod의 삭제를 요청합니다. 2. kubelet이 삭제를 관측하고 컨테이너 종료를 처리합니다. 3~4. RS controller가 복제본 부족을 관측하고 대체 Pod 객체를 생성합니다. 5. Scheduler가 새 Pod를 배정합니다. 6~7. 해당 kubelet이 실행하고 상태를 보고합니다. 종료와 대체 생성은 일부 겹칠 수 있습니다.

#### 실제 동작과 사례

기존 Pod가 다른 노드로 그대로 이동하는 것이 아니라 새 UID를 가진 객체가 생깁니다. IP나 이름도 바뀔 수 있습니다. 독립 Pod는 상위 controller가 없으면 자동 대체되지 않으며 PVC 등 데이터 연결은 별도의 조건을 충족해야 합니다.

#### 문제가 발생하면

폐기 가능한 실습에서 삭제 전후 kubectl get pods -o wide와 UID를 비교합니다. RS의 desired/current/ready와 EndpointSlice의 변경을 관찰합니다.

#### 생각해 보기

컨테이너 재시작과 Pod 대체는 동일한가요? 전자는 같은 Pod에서 실행 프로세스가 바뀌고 후자는 새 Pod 객체를 생성합니다.

참고: [R14](https://kubernetes.io/docs/concepts/architecture/controller/), [R17](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/)

## 9부. 장애 대응과 고가용성

노드나 제어 프로그램이 중단될 때 어떤 기능이 남고 무엇을 복구해야 하는지 파악합니다. 제어 가용성, 업무 가용성, 저장 데이터의 복구 가능성을 별도로 확인합니다.

복구는 새로운 실행 환경과 데이터의 정합성을 함께 검증하는 일입니다.

### DEP-10 External etcd 구성

![External etcd 구성](diagrams/DEP-10.svg)

원본 지도책 38쪽

stacked etcd는 Control Plane 노드 장애가 etcd 멤버의 장애와 함께 발생할 수 있습니다. 외부 etcd는 제어 서버와 상태 저장 서버를 다른 장애 영역으로 분리합니다.

#### 그림의 구성과 흐름

CP-01~03에는 API Server, Scheduler, Controller Manager 및 노드 실행 환경이 있습니다. ETCD-01~03은 별도 서버에서 WAL과 backend를 관리합니다. API Server는 etcd client 포트 2379로 접근하고 etcd 멤버끼리는 peer 포트 2380을 사용합니다. API LB는 CP로 연결하며 etcd를 고객에게 공개하지 않습니다.

#### 실제 동작과 사례

외부 etcd는 자원과 장애 영역의 분리를 가능하게 하지만 서버와 인증서, 네트워크, 백업 운영 부담을 늘립니다. 이 그림에는 앱 Worker가 생략되어 있으므로 6대가 완전한 서비스 클러스터의 최소 노드 수라는 뜻은 아닙니다.

#### 문제가 발생하면

API Server의 etcd endpoint 설정과 인증서, etcdctl endpoint status를 확인합니다. 별도 서버 사이의 네트워크와 과반 상태를 점검합니다.

#### 생각해 보기

외부 etcd로 바꾸면 앱 DB도 자동으로 이중화되나요? 아닙니다. etcd는 클러스터 API 상태를 관리합니다.

참고: [R02](https://kubernetes.io/docs/concepts/architecture/), [R03](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/), [R20](https://kubernetes.io/docs/reference/setup-tools/kubeadm/implementation-details/)

### AUX-11 etcd Raft와 과반수

![etcd Raft와 과반수](diagrams/AUX-11.svg)

원본 지도책 71쪽

분산 상태를 서로 다른 멤버가 임의로 변경하면 충돌할 수 있습니다. Raft는 과반수에 기반한 리더 선출과 로그 합의로 일관된 상태를 관리합니다.

#### 그림의 구성과 흐름

3멤버에서 A와 B가 정상 통신하고 C가 실패한 예시입니다. 리더가 로그를 복제하고 필요한 과반의 조건을 충족하면 커밋을 진행할 수 있습니다. B도 실패하면 1/3만 남아 새 합의를 진행할 수 없습니다. 그림의 vote는 과반을 설명하기 위한 축약이며 로그 ack와 리더 선출 투표는 별도입니다.

#### 실제 동작과 사례

과반수는 floor(n/2)+1입니다. 1멤버는 1, 2멤버는 2, 3멤버는 2, 5멤버는 3이 필요합니다. 2멤버가 1멤버보다 장애 허용 수를 늘리지 못하는 이유입니다. 네트워크 분할도 멤버 장애와 비슷한 영향을 줄 수 있습니다.

#### 문제가 발생하면

etcd endpoint health/status와 member list를 권한 있는 환경에서 확인합니다. 무리하게 멤버를 삭제하거나 새 클러스터를 강제 생성하지 않습니다.

#### 생각해 보기

3멤버에서 2개가 살아 있지만 서로 통신하지 못하면 과반인가요? 아닙니다. 실제 합의에 참여할 수 있어야 합니다.

참고: [R04](https://etcd.io/docs/v3.7/learning/persistent-storage-files/)

<!-- DYN-15: 한글 보조도는 아래 원본 관계를 구분해 표시합니다. -->

### DYN-15 Worker 장애 감지와 퇴거

![Worker 장애 감지와 퇴거](diagrams/DYN-15.svg)

원본 지도책 55쪽

노드가 완전히 중단되면 자신이 고장났다는 상태를 API에 보고할 수 없습니다. Control Plane은 관측된 마지막 heartbeat를 기준으로 장애를 판단합니다.

#### 그림의 구성과 흐름

1~2. kubelet이 Lease를 갱신하다 노드 장애로 중단됩니다. 3~4. Node lifecycle controller가 오래된 heartbeat를 관측하고 Node 상태 및 taint를 갱신합니다. 5~6. Taint eviction controller가 NoExecute와 toleration 조건에 따라 삭제를 요청합니다. 7~8. RS controller가 대체 Pod를 생성하고 Scheduler가 적합한 노드를 배정합니다.

#### 실제 동작과 사례

장애 감지와 퇴거에는 시간 및 정책이 적용됩니다. 네트워크 분할에서는 기존 노드가 실제로 계속 실행 중일 수도 있습니다. 상태 저장 앱은 중복 쓰기 방지를 위한 fencing과 볼륨 연결 안전성을 확인해야 합니다. 대체 배치에는 용량과 스토리지 조건이 필요합니다.

#### 문제가 발생하면

kubectl describe node, kubectl get lease -n kube-node-lease, kubectl get pods -A -o wide, events를 시간 순서로 대조합니다. 노드를 강제로 삭제하기 전 실제 상태를 확인합니다.

#### 생각해 보기

Node가 NotReady가 되면 즉시 모든 Pod가 다른 노드로 이동하나요? 아닙니다. 감지·toleration·삭제·대체 생성·배치가 별도로 진행됩니다.

참고: [R21](https://kubernetes.io/docs/concepts/architecture/leases/), [R17](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/)

#### 노드 장애가 복구로 이어지는 과정

장애 감지: Lease 갱신 중단 → Node condition / taint → 퇴거 요청

대체 실행: ReplicaSet controller → 새 Pod 객체 → Scheduler / kubelet

<!-- DYN-16: 한글 보조도는 아래 원본 관계를 구분해 표시합니다. -->

### DYN-16 Control Plane 노드 장애

![Control Plane 노드 장애](diagrams/DYN-16.svg)

원본 지도책 56쪽

Control Plane이 한 대 고장 나도 남은 제어 프로그램과 etcd 과반, 접근 접점이 정상이라면 상태 변경을 이어갈 수 있습니다.

#### 그림의 구성과 흐름

1. CP A가 중단됩니다. 2. API LB가 정상 B로 연결합니다. 3. B의 API Server가 etcd에 요청합니다. 4~5. 남은 etcd B/C가 필요 시 리더를 선출하고 로그를 복제하며 과반을 충족합니다. 6. 커밋 결과를 반환합니다. 7~8. 제어 프로그램의 해당 리더가 Lease를 획득하거나 갱신하고 상태 조정을 이어갑니다.

#### 실제 동작과 사례

etcd의 Raft 리더와 Scheduler/Controller Manager의 Lease 기반 리더는 서로 다른 메커니즘입니다. 이미 정상 리더가 있다면 선출이 불필요할 수 있습니다. LB의 장애 감지와 재시도 및 리더 전환 중 일시적인 API 실패가 있을 수 있습니다.

#### 문제가 발생하면

API LB의 backend 상태 및 /readyz, etcd endpoint status, kube-system의 Lease를 확인합니다. 고객 요청과 관리 API를 독립적으로 검사합니다.

#### 생각해 보기

두 etcd 멤버가 사라졌는데 나머지 API Server에 접속하면 상태 변경이 가능할까요? 3멤버 중 1개만으로는 새 합의를 진행할 수 없습니다.

참고: [R03](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/), [R04](https://etcd.io/docs/v3.7/learning/persistent-storage-files/), [R21](https://kubernetes.io/docs/concepts/architecture/leases/)

#### HA가 유지되기 위한 조건

API 연결: 운영자 → API LB → 정상 API Server

상태 저장: 정상 API Server → etcd B → etcd C

### DYN-18 Drain과 계획된 유지보수

![Drain과 계획된 유지보수](diagrams/DYN-18.svg)

원본 지도책 58쪽

정기 점검에서는 서버를 갑자기 끄지 않고 앱을 다른 노드에서 실행할 수 있도록 준비하는 것이 좋습니다. drain은 계획된 노드 유지보수에 사용하는 관리 작업입니다.

#### 그림의 구성과 흐름

1. 노드를 unschedulable로 표시합니다. 2. 일반적으로 Eviction API로 대상 Pod의 퇴거를 요청합니다. 3~4. PDB 등의 정책이 허용하는지 판단합니다. 5. 허용된 Pod는 삭제 절차를 시작합니다. 6~7. 상위 컨트롤러가 대체 Pod를 만들고 Scheduler가 적합 노드에 배정합니다.

#### 실제 동작과 사례

cordon은 이미 실행 중인 Pod를 자동 제거하지 않습니다. drain은 DaemonSet, mirror Pod, 로컬 데이터 등 예외를 다루어야 합니다. PDB는 자발적 퇴거에 대한 제약이지 갑작스러운 장애를 예방하는 장치는 아닙니다. 운영 노드 drain 전 용량과 데이터 위험을 점검합니다.

#### 문제가 발생하면

kubectl get pdb -A, kubectl get pods -A -o wide를 확인하고 폐기 가능한 실습 노드에서만 동작을 관측합니다. 작업 후 적절히 uncordon합니다.

#### 생각해 보기

PDB 때문에 drain이 진행되지 않으면 PDB를 삭제해도 되나요? 가용성 목표와 대체 용량을 확인하기 전 강제로 우회하면 안 됩니다.

참고: [R22](https://kubernetes.io/docs/concepts/workloads/pods/disruptions/)

### DYN-19 Pod 종료와 연결 정리

![Pod 종료와 연결 정리](diagrams/DYN-19.svg)

원본 지도책 59쪽

Pod를 종료할 때는 새 요청이 유입되지 않게 하면서 이미 처리 중인 요청을 마무리할 시간이 필요합니다. 상태 전파와 프로세스 종료는 독립적으로 진행됩니다.

#### 그림의 구성과 흐름

1. API가 deletionTimestamp와 종료 유예를 처리합니다. 2~3. EndpointSlice controller는 종료 중인 endpoint 상태를 갱신합니다. 4. kubelet도 삭제를 별도로 관측합니다. 5. 설정되어 있으면 preStop을 실행합니다. 6~8. 런타임에 종료를 요청하고 설정된 종료 신호 및 유예 후 필요 시 강제 종료를 수행합니다. 9. 종료 결과를 보고합니다.

#### 실제 동작과 사례

endpoint 갱신이 모든 네트워크 장비에 반영될 때까지 시간이 걸릴 수 있습니다. preStop은 일반적으로 유예 시간에 포함됩니다. 앱은 SIGTERM 등 실제 종료 신호를 처리하고 진행 중인 요청을 마무리해야 합니다. 강제 종료는 유예 시간 후 발생할 수 있습니다.

#### 문제가 발생하면

kubectl get pod -w, EndpointSlice 조건 및 앱 종료 로그를 대조합니다. 장시간 주문 요청은 DB 트랜잭션 상태를 별도로 확인합니다.

#### 생각해 보기

Endpoint가 terminating이면 기존 연결이 모두 즉시 끊어지나요? 아닙니다. 연결과 프록시의 처리 방식 및 앱 종료에 따라 달라집니다.

참고: [R17](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/), [R06](https://kubernetes.io/docs/concepts/services-networking/)

### DYN-20 etcd 스냅샷과 복구

![etcd 스냅샷과 복구](diagrams/DYN-20.svg)

원본 지도책 60쪽

etcd를 복구하면 쿠버네티스의 API 객체 상태를 되살릴 수 있습니다. 하지만 실제 서버, 볼륨, 업무 데이터와 API 객체의 상태가 같은 시점으로 돌아오는 것은 아닙니다.

#### 그림의 구성과 흐름

1~2. 권한 있는 운영자가 etcd snapshot을 요청해 받습니다. 3. 백업 저장소에 보관하고 무결성·복원 가능성을 검증합니다. 4~6. 복구 시 기존 클러스터의 접근을 격리하고 버전에 맞는 도구로 검증된 snapshot에서 새 data directory와 membership을 구성합니다. 7~8. API Server의 접근을 구성하고 복원한 etcd에 연결합니다.

#### 실제 동작과 사례

복원된 API 상태의 revision이 과거로 돌아가면 watch cache 등 클라이언트와 불일치가 생길 수 있습니다. Kubernetes 복구에서는 공식 etcd 문서의 revision bump와 mark-compacted 등 해당 버전 권장 절차를 검토합니다. PostgreSQL·PV의 별도 백업 및 정합성 검증도 필요합니다.

#### 문제가 발생하면

복구 전 snapshot status 및 백업 시점을 확인합니다. 운영 클러스터에 바로 복원하지 않고 격리된 환경에서 API 객체, workload와 업무 데이터의 복원을 검증합니다.

#### 생각해 보기

etcd 백업만으로 주문 DB까지 복구할 수 있나요? 아닙니다. 각각의 저장소를 복구하고 시점 정합성을 확인해야 합니다.

참고: [R04](https://etcd.io/docs/v3.7/learning/persistent-storage-files/), [R23](https://etcd.io/docs/v3.7/op-guide/recovery/)

### AUX-14 장애 영역과 서비스 가용성

![장애 영역과 서비스 가용성](diagrams/AUX-14.svg)

원본 지도책 74쪽

가용성은 한 구성 요소의 복제 수가 아니라 고객 업무가 성공하기 위한 전체 경로의 조건으로 판단해야 합니다.

#### 그림의 구성과 흐름

Control Plane은 Worker pool의 대체 배치를 제어합니다. Service entry는 고객 접속을 제공하고 Worker pool에는 정상 앱이 필요합니다. Database가 주문 트랜잭션을 처리해야 하며 DB가 사용하는 Storage도 정상이어야 합니다. 화살표는 가용성을 결정하는 의존성을 나타냅니다.

#### 실제 동작과 사례

제어 계층이 잠시 중단되어도 기존 앱 요청은 유지될 수 있습니다. 반대로 세 제어 노드가 모두 정상이어도 Gateway 하나 또는 DB 하나가 고장 나면 고객 업무가 중단될 수 있습니다. 복제본은 서로 다른 장애 영역에 배치하고 백업 복구까지 검증합니다.

#### 문제가 발생하면

관리 API readyz, 외부 HTTPS, 내부 API, 실제 DB 읽기·쓰기, 볼륨 및 백업 복원 결과를 분리해서 확인합니다. 장애 상황에서 무엇이 계속 실행되는지 명시적으로 검증합니다.

#### 생각해 보기

API Server가 정상이라면 서비스 가용률도 100%인가요? 아닙니다. 고객 관점의 성공률은 전체 의존성의 결과입니다.

참고: [R03](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/), [R21](https://kubernetes.io/docs/concepts/architecture/leases/), [R22](https://kubernetes.io/docs/concepts/workloads/pods/disruptions/)

## 10부. 전체 아키텍처 종합 해설

### 8노드에서 실제로 실행되는 프로그램

DEP-09의 노드별 목록을 다시 읽어 보겠습니다. 각 행의 배치는 학습용이며 실제 스케줄링이나 설치 정책을 고정하지 않습니다.

| 장소 | 실행 구성 | 역할과 확인 방법 |

|---|---|---|

| CP-01~03 | API Server, etcd, Scheduler, Controller Manager | 제어 Static Pod 4종씩. API 접점·etcd 과반·리더 Lease를 확인합니다. |

| 모든 8개 노드 | kubelet, containerd / calico-node, kube-proxy | 앞의 둘은 호스트 프로세스입니다. 뒤의 둘은 참조 구현의 노드별 Pod입니다. |

| WK-01 / WK-02 | Web 2개, CoreDNS 2개 / WK-02에 API 추가 | Nginx와 클러스터 DNS가 공존할 수 있습니다. CoreDNS는 업무 Web과 다른 Deployment입니다. |

| WK-03 / WK-04 | API 각 1개 / CSI controller / Gateway controller 및 proxy | 볼륨 공급 제어와 HTTP 데이터 경로는 별개입니다. |

| WK-05 | PostgreSQL / CSI node / 선택 GPU plugin | DB는 단일 인스턴스 예시입니다. CSI node는 필요한 다른 노드에도 배치합니다. |

kube-system은 Namespace이지 물리적인 제어 노드 그룹이 아닙니다. 실제 인스턴스는 kubectl get pods -A -o wide와 노드의 systemctl로 나누어 확인합니다.

### 노드 수와 고가용성 비교

같은 애플리케이션이 여러 규모의 클러스터에서 동작합니다. 차이는 논리적인 API 객체보다 실행 위치와 장애 영역에 있습니다.

| 구성 | 제어 장애 허용 | 워크로드 장애 허용 조건 |

|---|---|---|

| 1대 혼합 | 없음 | 노드 전체 장애 시 모두 중단 |

| 1 CP + 1 WK | 없음 | 두 역할 각각 단일 장애점 |

| 1 CP + 2 WK | 없음 | 분산 앱과 잔여 용량, DB/LB에 따라 가능 |

| 3대 혼합 | 1대, 과반 및 API 접점 조건 | 남은 두 노드의 자원과 서비스 의존성 필요 |

| 3 CP + 1 WK | 1 CP, 조건부 | Worker 단일 장애점 |

| 3 CP + 2 WK | 1 CP, 조건부 | 업무 복제본 분산 및 잔여 용량 필요 |

| 3 CP + 5 WK | 1 CP, 조건부 | 각 서비스의 실제 분산·DB·LB에 따라 결정 |

3멤버 etcd는 두 멤버가 통신할 수 있어야 합니다. 전용 Worker가 없어도 제어와 실행 역할을 함께 수행할 수 있습니다.

### 배포 요청과 고객 요청의 경로

동일한 클러스터에서 두 종류의 요청이 독립적으로 진행됩니다. 제어 요청이 성공하더라도 고객 요청이 성공하는지 확인해야 합니다.

| 구분 | 경로 | 변경되는 상태 |

|---|---|---|

| 관리 API | 운영자 → API LB:6443 → API Server → etcd | Deployment/Service 등의 선언 객체 |

| 제어 관측 | Controller/Scheduler → API Server | ReplicaSet, Pod, nodeName, status |

| 노드 실행 | kubelet → containerd → Linux | 컨테이너 프로세스, 네트워크, 파일시스템 |

| 이름 조회 | Browser → 외부 DNS / Web Pod → CoreDNS | DNS 캐시 및 반환 주소 |

| 고객 HTTPS | Browser → Service LB:443 → Gateway → Web/API | 업무 요청과 응답, 연결 상태 |

| 데이터 접근 | Java API → PostgreSQL → 영속 스토리지 | 주문 트랜잭션과 저장 데이터 |

API가 잠시 중단되어도 이미 실행 중인 앱과 커널 전달 규칙이 유지될 수 있습니다. 단 새 상태 조정과 데이터 경로 갱신은 제한되며 서비스 지속을 보장하지 않습니다.

### 한 번의 배포에서 바뀌는 객체

replicas=3인 Deployment와 Service를 등록하고 모든 Pod가 준비되는 이상적인 사례입니다. 이 표는 실제 시각을 고정한 로그가 아닌 가능한 상태 변화입니다.

| 관측 시점 | API에 나타나는 상태 | 어디서 확인할까요? |

|---|---|---|

| 선언 직후 | Deployment spec.replicas=3, Service 생성 | kubectl get deploy,svc -n shop |

| 컨트롤러 조정 | RS와 새 Pod 객체, 일부 nodeName 없음 | kubectl get rs,pods -n shop |

| 배치 후 | Pod spec.nodeName 설정 | kubectl get pods -n shop -o wide |

| 실행 준비 | Sandbox/IP 준비, 이미지·볼륨·컨테이너 시작 | kubectl describe pod, crictl pods |

| 실행 중 | Running이지만 Ready=False일 수 있음 | Pod conditions, containerStatuses |

| 서비스 준비 | Ready=True, EndpointSlice 반영 | kubectl get endpointslice -n shop -o yaml |

| 업무 검증 | 상품 조회 및 주문 SQL commit | 실제 HTTP 응답, API/DB 로그 |

모든 Pod가 동시에 이 상태를 통과하는 것은 아닙니다. 일부가 실패할 때도 나머지 상태는 계속 바뀔 수 있습니다.

### Scheduler의 자원 계산

Pod가 요청한 CPU 2 core, memory 4Gi를 배치한다고 가정합니다. Allocatable은 전체 물리 자원에서 운영에 예약된 자원 등을 고려한 값입니다.

| 노드 | Allocatable - 기존 request = 잔여 | 결과 |

|---|---|---|

| WK-01 | 4 - 3 = 1 core / 8 - 4 = 4Gi | CPU 부족 |

| WK-02 | 8 - 4 = 4 core / 16 - 8 = 8Gi | 자원 Filter 통과 |

| WK-03 | 4 - 1 = 3 core / 8 - 7 = 1Gi | 메모리 부족 |

| WK-04 (추가 예) | 8 - 1 = 7 core / 16 - 2 = 14Gi | Taint를 허용하지 않으면 제외 |

WK-02만 자원과 배치 제약을 충족한다면 후보는 하나입니다. CPU 사용률이 낮다는 이유로 요청량을 무시할 수 없습니다. Score는 가능한 후보들을 비교하는 단계입니다.

### 이름 해석부터 API Pod에 도달하기까지

다음은 kube-proxy iptables와 Calico VXLAN 참조 환경의 TCP 연결 예시입니다. 실제 헤더와 전달 경로는 구현 및 설정에 따라 달라집니다.

| 단계 | 전달 대상 | 주요 정보 |

|---|---|---|

| DNS | Web Pod → kube-dns Service → CoreDNS | api.shop.svc.cluster.local → 10.96.0.100 |

| TCP 연결 | Web Pod → Service VIP | 10.244.1.10:임시포트 → 10.96.0.100:8080 |

| Service 규칙 | 노드 커널 / conntrack | 목적지 DNAT → 10.244.2.10:8080 |

| 원격 Pod 경로 | Node A → Node B VXLAN (예시) | 외부 Node IP 10.10.20.11 → 10.10.20.12, UDP 4789 |

| 역캡슐화 | Node B → API Pod | 내부 IP 패킷을 Pod로 전달 |

| 응답 | API Pod → Web Pod | 연결 추적 및 필요한 역변환 |

CoreDNS는 연결의 목적지를 알려주고 kube-proxy는 전달 규칙을 관리하며 Calico는 Pod 네트워크를 구성합니다. 매 요청이 이 세 프로그램을 직접 통과한다는 뜻은 아닙니다.

### Service 연결이 실패하는 경우

Web Pod에서 API 호출에 실패하면 주소 해석, 대상 선택, 포트, 정책, 실제 프로세스의 순서로 원인을 좁힙니다.

| 관측 | 가능한 원인 | 다음 확인 |

|---|---|---|

| 이름 해석 실패 | CoreDNS·검색 도메인·DNS Service | nslookup, /etc/resolv.conf, kube-dns endpoint |

| VIP는 존재, endpoint 없음 | Label/Selector 불일치 | kubectl get pods --show-labels, describe svc |

| endpoint 있지만 ready=false | Probe 실패, 앱 초기화 지연 | kubectl describe pod, 앱 로그 |

| Pod IP 직접 연결도 실패 | listen/targetPort, NetworkPolicy, Pod 경로 | curl, ss, 정책 및 CNI 상태 |

| 직접 연결만 성공 | Service 전달 규칙 동기화 문제 | kube-proxy 로그, 노드 전달 규칙 |

| 동일 노드는 성공, 원격 노드 실패 | Underlay, VXLAN, MTU, 방화벽 | ip route, ip -d link, tcpdump |

한 가지 증상은 여러 원인에서 발생할 수 있습니다. 각 관측 결과는 원인 가설을 좁히는 증거이지 즉시 결론을 내릴 근거는 아닙니다.

### PVC가 만들어져도 DB가 실행되지 않는 이유

스토리지와 실행의 상태를 서로 다른 관측 지점으로 확인합니다.

| 상태 | 의미 | 확인 |

|---|---|---|

| PVC Pending | 볼륨 공급/바인딩 대기 | StorageClass, provisioner, topology, events |

| PVC Bound | PV와 PVC 연결 | PV claimRef, access mode, volume handle |

| Pod Pending | 노드 배치 또는 실행 준비 | PodScheduled, nodeName, events |

| FailedAttachVolume | 필요한 장치 연결 실패 | VolumeAttachment, CSI controller 로그 |

| FailedMount | 노드에서 준비 또는 게시 실패 | CSI node 로그, mount, 권한 |

| DB Running/Ready | 프로세스 실행 및 Probe 결과 | DB 로그, 실제 읽기·쓰기 |

| 복구 검증 | 재배치 이후 데이터 유지 여부 | 검증된 백업 및 DB 데이터 확인 |

WaitForFirstConsumer는 노드 선택과 볼륨 공급을 연계합니다. 볼륨이 존재하는지와 주문 트랜잭션을 정상 처리하는지는 별개입니다.

### 새 버전의 배포와 기존 버전의 종료

목표 3개, maxSurge=1, maxUnavailable=0의 정상 배포 예시를 수치로 살펴봅니다.

| 시점 | v1 / v2 목표 수 | 가용 상태와 의미 |

|---|---|---|

| t0 | 3 / 0 | 기존 3개 가용 |

| t1 | 3 / 1 | 신규 Pod 생성·준비 중, 기존 3개 유지 |

| t2 | 2 / 1 | 신규 가용 확인 후 기존 1개 축소 |

| t3 | 2 / 2 | 두 번째 신규 생성 |

| t4 | 1 / 2 | 두 번째 신규 가용 후 기존 축소 |

| t5 | 1 / 3 | 세 번째 신규 생성 |

| t6 | 0 / 3 | 신규 3개 가용, 기존 축소 |

실제 종료 중인 컨테이너는 일시적으로 추가 자원을 소비합니다. 신규 이미지가 실패하거나 DB 스키마가 호환되지 않으면 단순히 롤링 정책만으로 무중단이 성립하지 않습니다.

### HPA의 계산과 노드 용량

현재 복제 수가 3개이고 목표 CPU utilization이 50%라고 가정합니다. 아래 숫자는 단순 비율 계산의 예이며 실제 정책은 추가 조건을 반영합니다.

| 현재 평균 | 단순 계산 | 관측해야 하는 결과 |

|---|---|---|

| 25% | ceil(3 × 25/50) = 2 | 축소 안정화 및 minReplicas 확인 |

| 50% | ceil(3 × 50/50) = 3 | 변경이 필요하지 않을 수 있음 |

| 80% | ceil(3 × 80/50) = 5 | scale 변경 후 RS와 Pod 생성 확인 |

| 120% | ceil(3 × 120/50) = 8 | maxReplicas 및 scale-up 정책 확인 |

| 메트릭 누락 | 단순 계산 불가 | HPA conditions 및 Metrics API 확인 |

5개를 요청해도 노드의 여유가 없다면 Ready는 3개에 머물 수 있습니다. HPA의 scale, Scheduler의 배치, kubelet의 실행을 별도 상태로 확인합니다.

### 제어 노드와 Worker 장애의 영향

3 CP + 5 WK 구조에서 한 요소가 실패한 경우입니다. 다른 의존성이 정상이라고 가정하지만 실제 장애의 영향은 복합적일 수 있습니다.

| 장애 | 제한되는 기능 | 유지 가능 조건 |

|---|---|---|

| API Server 1개 | 해당 인스턴스의 요청 처리 | 정상 API LB/backend 및 etcd |

| etcd 2멤버 | 새 합의와 일반적인 API 변경 | 기존 Pod/네트워크는 조건부 유지 |

| Scheduler 리더 | 새 Pod 배정 지연 | 기존 바인딩과 실행 유지, 리더 전환 |

| Worker 1대 | 해당 노드의 실행/연결 | 다른 복제본과 여유 용량, DB/LB 정상 |

| CoreDNS 모두 | 신규 이름 해석 | 기존 연결/캐시 유효 시 일부 유지 |

| Gateway 단일 인스턴스 | 외부 HTTPS 진입 | 다른 gateway/경로가 없다면 외부 중단 |

| PostgreSQL 단일 인스턴스 | 주문 읽기/쓰기 | DB의 별도 복구/복제 구성 필요 |

장애를 일으킨 구성 요소뿐 아니라 사용자 요청 경로의 필수 의존성을 확인합니다. 상태 복구와 데이터 복구는 서로 다른 작업입니다.

### 8노드 서비스를 직접 설명해 보기

이제 8노드 구성도를 다시 보며 고객의 주문 요청과 운영자의 배포 요청을 서로 다른 색으로 그려 보세요. 다음 항목을 설명할 수 있다면 전체 그림을 읽을 수 있습니다.

| 질문 | 확인할 그림 | 설명에 들어갈 내용 |

|---|---|---|

| 왜 CP에도 kubelet이 필요한가요? | DEP-09 / DYN-01 | 로컬 Static Pod 실행, mirror Pod |

| 새 Pod는 누가 만드는가요? | C3-03 / DYN-04 | Controller, API 객체, RS 소유 관계 |

| 실행 장소와 실제 실행은 누가 결정하나요? | DYN-05 / DYN-06 | Scheduler 바인딩과 kubelet/CRI 실행 |

| API IP가 변경되면 어떻게 연결하나요? | AUX-04 / DYN-08~09 | DNS, Service, EndpointSlice, 커널 전달 |

| DB 데이터는 어디에 남나요? | AUX-07 / DYN-12 | PVC/PV, mount, 실제 backend |

| Worker가 중단되면 어떻게 복구하나요? | DYN-15 / AUX-14 | Lease, taint, 대체 Pod, 가용성 조건 |

마지막으로 C1-01을 다시 보면 Kubernetes가 업무 로직과 고객 요청을 직접 실행하는 주체가 아니라 실행 상태를 관리하는 시스템이라는 점이 분명해집니다.

## 참고 문헌

- R01: [C4 model: diagrams and notation](https://c4model.com/diagrams)

- R02: [Kubernetes cluster architecture](https://kubernetes.io/docs/concepts/architecture/)

- R03: [Highly available kubeadm clusters](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/)

- R04: [etcd persistent storage](https://etcd.io/docs/v3.7/learning/persistent-storage-files/)

- R05: [containerd CRI architecture](https://github.com/containerd/containerd/blob/main/docs/cri/architecture.md)

- R06: [Services, load balancing, networking](https://kubernetes.io/docs/concepts/services-networking/)

- R07: [Virtual IPs and Service Proxies](https://kubernetes.io/docs/reference/networking/virtual-ips/)

- R08: [Calico component architecture](https://docs.tigera.io/calico/latest/reference/architecture/overview)

- R09: [Storage Classes](https://kubernetes.io/docs/concepts/storage/storage-classes/)

- R10: [Deploying a CSI driver](https://kubernetes-csi.github.io/docs/deploying.html)

- R11: [Resource metrics pipeline](https://kubernetes.io/docs/tasks/debug/debug-cluster/resource-metrics-pipeline/)

- R12: [Horizontal Pod Autoscaling](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/)

- R13: [Kubernetes API concepts](https://kubernetes.io/docs/reference/using-api/api-concepts/)

- R14: [Controllers](https://kubernetes.io/docs/concepts/architecture/controller/)

- R15: [Deployments](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/)

- R16: [Scheduling framework / configuration](https://kubernetes.io/docs/reference/scheduling/config/)

- R17: [Pod lifecycle](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/)

- R18: [CoreDNS Kubernetes plugin](https://coredns.io/plugins/kubernetes/)

- R19: [Gateway API overview](https://gateway-api.sigs.k8s.io/docs/concepts/api-overview/)

- R20: [kubeadm implementation details](https://kubernetes.io/docs/reference/setup-tools/kubeadm/implementation-details/)

- R21: [Node status and Leases](https://kubernetes.io/docs/concepts/architecture/leases/)

- R22: [Pod disruptions](https://kubernetes.io/docs/concepts/workloads/pods/disruptions/)

- R24: [Kubernetes releases / v1.37](https://kubernetes.io/releases/)

- R23: [etcd disaster recovery](https://etcd.io/docs/v3.7/op-guide/recovery/)

- R25: [Scheduling Framework](https://kubernetes.io/docs/concepts/scheduling-eviction/scheduling-framework/)

- R26: [Persistent Volumes](https://kubernetes.io/docs/concepts/storage/persistent-volumes/)

- R27: [Gateway API status](https://gateway-api.sigs.k8s.io/docs/concepts/troubleshooting/)

- R28: [Calico overlay networking](https://docs.tigera.io/calico/latest/networking/configuring/vxlan-ipip)

- R29: [etcd recovery / revision bump](https://etcd.io/docs/v3.5/op-guide/recovery/)

- R30: [Kubernetes Pods](https://kubernetes.io/docs/concepts/workloads/pods/)
