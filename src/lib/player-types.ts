/**
 * 선수 유형 (정현님 12/15): 사이트 홈에만 보이는 공개 카드. 전술의 기본처럼 단계만 넘겨 보는 장면 하나.
 * 카드 = 유형 이름 · 한 줄 · 대표 선수 · 장면 · 우리 팀에서 따라 할 것 · 맞는 풋살 자리.
 * 판은 basics.ts와 같음: 우리는 위로 공격(↑), 자리 [GK, 픽소, 아라(왼), 아라(오른), 피보], 상대 ✕ [GK, 1~4].
 * 자리 숫자는 장면을 보여 주려고 고른 것 = [판단]. 풋살 자리 연결은 역할의 닮은 점으로 고른 [판단] (출처: 풋살 자리 설명).
 *
 * 출처
 * - 역할 정의(딥라잉 플레이메이커·박스 투 박스·앵커): FourFourTwo "Every player role explained" https://www.fourfourtwo.com/features/football-manager-2024-every-player-role-in-fm24-explained
 * - 6번(수비형 미드필더): Premier League "The No 6 position explained" https://www.premierleague.com/news/4244293
 * - 마켈렐레 롤: UEFA "The Makelele role" https://uefa.com/news-media/news/0201-0e7f0ba39772-7b840469c736-1000--the-makelele-role
 * - 인사이드 포워드(강한 발 반대쪽 측면에서 안으로): Coaches' Voice https://learning.coachesvoice.com/?p=47122
 * - 스위퍼 키퍼(노이어, 2014 월드컵 뒤 굳어진 말): Bundesliga https://bundesliga.com/en/bundesliga/news/manuel-neuer-still-world-s-best-sweeper-keeper-bayern-munich-germany-contract-10918
 * - 풋살 자리(피보 = 등지고 버티며 동료에게, 픽소 = 뒤를 지키며 공을 돌림, 아라 = 측면에서 오가는 엔진): UEFA 풋살 입문 https://www.uefa.com/futsalworldcup/news/0262-1083b0377aa6-a225624d90ad-1000--what-is-futsal-a-beginner-s-guide/
 *   Futsal All 자리 설명 https://futsalall.com/futsal-positions
 * - 메짤라(박스 투 박스의 측면 쪽 8번): Coaches' Voice https://learning.coachesvoice.com/?p=45777
 * - 가짜 9번(메시 2009 클라시코 6-2): Coaches' Voice https://learning.coachesvoice.com/?p=46448 , UEFA https://www.uefa.com/news/026d-135a261f0c56-3487bcf3a37c-1000--false-nines-and-real-nines/
 * - 인버티드 풀백(람, 과르디올라 바이에른): FourFourTwo https://www.fourfourtwo.com/features/the-inverted-full-back-football-tactics-explained , Coaches' Voice https://learning.coachesvoice.com/cv/inverted-full-backs-guardiola-cancelo-trent-alexander-arnold-lahm-football-tactics/
 * - 10번·트레콰르티스타: FourFourTwo https://www.fourfourtwo.com/us/features/football-tactics-no10 , https://www.fourfourtwo.com/features/the-trequartista-football-tactics-explained
 * - 윙백: Premier League 3-4-3 https://www.premierleague.com/news/4244194 / 포메이션·포처: FourFourTwo https://www.fourfourtwo.com/features/formations-in-football , Coaches' Voice https://learning.coachesvoice.com/cv/formations-football-tactics-explained-best-most-used/
 * - 전통 유형(슛 스토퍼·스토퍼 센터백·수비형 풀백)도 넣고 현대 유형과 섞음: Breaking The Lines 슛 스토퍼 https://breakingthelines.com/opinion/shot-stopper-and-sweeper-keeper-two-goalie-styles-that-define-football ,
 *   The Mastermind 스토퍼·볼 플레잉 센터백 https://themastermindsite.com/2022/07/09/explaining-the-stopper-player-role-analysis/ , The FA 풋살 수비 기본기(안쪽 막고 바깥으로)
 * - 비슷한 유형은 합침 = [판단]: 레지스타·딥라잉 → 플레이메이커, 메짤라 → 박스 투 박스, 트레콰르티스타 → 10번, 풀백·윙백 → 하나
 * - 대표 선수는 널리 알려진 예
 */
import { board, type Scene, type XY } from "@/lib/basics";
import { EXTRA_SCENES, TRANSITION_SOURCES } from "@/lib/player-type-scenes";

export type PlayerType = {
  id: string;
  /** 자리 묶음 (홈에서 골라 보기) */
  group: "gk" | "def" | "mid" | "wide" | "att";
  name: string;
  one: string;
  players: string;
  /** 맞는 풋살 자리 */
  futsal: string;
  scene: Scene;
  /** 공격·수비·공격 전환·수비 전환 칩 (정현님 12/15). 원래 장면 + player-type-scenes.ts */
  scenes: Scene[];
  /** 우리 팀에서 따라 할 것 한 줄 */
  follow: string;
  sources: { label: string; url: string }[];
};

const GK: XY = [50, 92];
const OGK: XY = [50, 5];

const S = {
  ffRoles: { label: "FourFourTwo · 선수 역할 설명", url: "https://www.fourfourtwo.com/features/football-manager-2024-every-player-role-in-fm24-explained" },
  pl6: { label: "Premier League · 6번 자리 설명", url: "https://www.premierleague.com/news/4244293" },
  uefaMak: { label: "UEFA · 마켈렐레 롤", url: "https://uefa.com/news-media/news/0201-0e7f0ba39772-7b840469c736-1000--the-makelele-role" },
  cvIF: { label: "Coaches' Voice · 인사이드 포워드", url: "https://learning.coachesvoice.com/?p=47122" },
  btlGK: { label: "Breaking The Lines · 슛 스토퍼와 스위퍼 키퍼", url: "https://breakingthelines.com/opinion/shot-stopper-and-sweeper-keeper-two-goalie-styles-that-define-football" },
  mmStop: { label: "The Mastermind · 스토퍼 센터백", url: "https://themastermindsite.com/2022/07/09/explaining-the-stopper-player-role-analysis/" },
  mmBpcb: { label: "The Mastermind · 볼 플레잉 센터백", url: "https://themastermindsite.com/2022/06/25/explaining-the-ball-playing-centre-half-player-role-analysis/" },
  faDef: { label: "The FA · 풋살 수비 기본기", url: "https://community.thefa.com/coaching/futsal/b/resources/posts/futsals-core-skills-defending-" },
  bundesNeuer: { label: "Bundesliga · 노이어와 스위퍼 키퍼", url: "https://bundesliga.com/en/bundesliga/news/manuel-neuer-still-world-s-best-sweeper-keeper-bayern-munich-germany-contract-10918" },
  cvMez: { label: "Coaches' Voice · 메짤라", url: "https://learning.coachesvoice.com/?p=45777" },
  cvF9: { label: "Coaches' Voice · 가짜 9번", url: "https://learning.coachesvoice.com/?p=46448" },
  uefaF9: { label: "UEFA · 가짜 9번과 진짜 9번", url: "https://www.uefa.com/news/026d-135a261f0c56-3487bcf3a37c-1000--false-nines-and-real-nines/" },
  ffInv: { label: "FourFourTwo · 인버티드 풀백", url: "https://www.fourfourtwo.com/features/the-inverted-full-back-football-tactics-explained" },
  cvInv: { label: "Coaches' Voice · 인버티드 풀백 (람·칸셀루)", url: "https://learning.coachesvoice.com/cv/inverted-full-backs-guardiola-cancelo-trent-alexander-arnold-lahm-football-tactics/" },
  ffTreq: { label: "FourFourTwo · 트레콰르티스타", url: "https://www.fourfourtwo.com/features/the-trequartista-football-tactics-explained" },
  ff10: { label: "FourFourTwo · 10번", url: "https://www.fourfourtwo.com/us/features/football-tactics-no10" },
  pl343: { label: "Premier League · 3-4-3 (윙백)", url: "https://www.premierleague.com/news/4244194" },
  ffForm: { label: "FourFourTwo · 포메이션 (포처)", url: "https://www.fourfourtwo.com/features/formations-in-football" },
  cvForm: { label: "Coaches' Voice · 포메이션 설명", url: "https://learning.coachesvoice.com/cv/formations-football-tactics-explained-best-most-used/" },
  uefaFutsal: { label: "UEFA · 풋살 입문 (자리)", url: "https://www.uefa.com/futsalworldcup/news/0262-1083b0377aa6-a225624d90ad-1000--what-is-futsal-a-beginner-s-guide/" },
};

const ALL: Omit<PlayerType, "scenes">[] = [
  {
    id: "playmaker",
    group: "mid",
    name: "플레이메이커 (레지스타)",
    one: "수비 앞 깊은 자리에서 공을 받아 긴 패스 한 번으로 공격을 연다.",
    players: "안드레아 피를로",
    futsal: "픽소",
    scene: {
      tag: "공격",
      title: "뒤에서 한 번에 뒷공간으로",
      steps: ["픽소가 압박 없는 자리로 내려와 GK에게 받는다", "오른쪽 아라가 수비 뒤로 뛰는 순간을 본다", "수비 사이로 한 번에 길게", "아라가 받아 슛"],
      board: board([50, 86], [GK, [50, 62], [20, 54], [80, 52], [50, 30]], [OGK, [40, 46], [62, 46], [32, 30], [64, 34]], [
        { s: { 1: [50, 70] }, b: [50, 70] },
        { s: { 3: [86, 26] } },
        { b: [86, 26], o: { 4: [74, 24] } },
        { b: [58, 3], s: { 3: [76, 16] } },
      ]),
    },
    follow: "뒤에서 공을 받으면 옆으로 돌리기 전에 먼저 앞을 본다.",
    sources: [S.ffRoles, S.uefaFutsal],
  },
  {
    id: "box-to-box",
    group: "mid",
    name: "박스 투 박스 (메짤라)",
    one: "우리 골문 앞에서 뺏고, 상대 골문 앞까지 같이 올라간다. 측면 쪽에서 앞으로 뛰어드는 메짤라도 같은 무리.",
    players: "스티븐 제라드 · 니콜로 바렐라",
    futsal: "아라",
    scene: {
      tag: "공격 전환",
      title: "뺏은 순간 — 뺏고, 몰고, 박스까지",
      steps: ["왼쪽 아라가 우리 진영에서 공을 뺏는다", "그대로 몰고 하프라인을 넘는다", "피보에게 준다", "멈추지 않고 골문 앞으로 뛴다", "피보가 돌려준다", "골문 앞에서 슛"],
      board: board([30, 66], [GK, [52, 76], [34, 70], [76, 60], [52, 40]], [OGK, [30, 66], [56, 58], [70, 44], [30, 24]], [
        { s: { 2: [30, 66] }, o: { 1: [26, 74] } },
        { s: { 2: [26, 46] }, b: [26, 46] },
        { b: [52, 40] },
        { s: { 2: [36, 18] } },
        { b: [36, 18] },
        { b: [46, 3] },
      ]),
    },
    follow: "뺏은 사람이 공만 주고 서 있지 말고, 같이 뛰어 한 명을 더한다.",
    sources: [S.ffRoles, S.cvMez],
  },
  {
    id: "stopper-cb",
    group: "def",
    name: "스토퍼 센터백",
    one: "상대 공격수에게 바짝 붙어 뺏고, 위험하면 멀리 걷어 낸다.",
    players: "파비오 칸나바로 · 존 테리",
    futsal: "픽소",
    scene: {
      tag: "수비",
      title: "등 뒤에 붙어 있다가 앞으로 끊는다",
      steps: ["상대 피보가 우리 골문 앞에서 등지고 받으려 한다 — 픽소는 바짝 붙는다", "패스가 오는 순간 앞으로 나가 끊는다", "위험하면 멀리 바깥으로 걷어 낸다"],
      board: board([40, 40], [GK, [50, 76], [26, 58], [74, 58], [50, 40]], [OGK, [40, 40], [64, 42], [30, 26], [52, 64]], [
        { s: { 1: [52, 71] } },
        { s: { 1: [50, 58] }, b: [50, 58] },
        { b: [96, 46] },
      ]),
    },
    follow: "골문 앞에서는 멋 부리지 말고, 상대보다 먼저 공에 닿아 끊거나 걷어 낸다.",
    sources: [S.mmStop, S.faDef],
  },
  {
    id: "defensive-fb",
    group: "def",
    name: "수비형 풀백",
    one: "측면에서 올라가기보다 상대 윙어를 막고 수비 줄을 지킨다.",
    players: "개리 네빌 · 파올로 말디니",
    futsal: "아라",
    scene: {
      tag: "수비",
      title: "측면 윙어를 바깥으로 몰아 뺏는다",
      steps: ["상대가 측면 윙어에게 준다", "아라는 상대와 골문 사이에 서서 바깥으로 몬다", "줄 가까이 몰린 순간 공을 뺏는다"],
      board: board([28, 46], [GK, [50, 72], [22, 66], [74, 60], [50, 42]], [OGK, [28, 46], [60, 48], [12, 52], [50, 30]], [
        { b: [12, 52] },
        { o: { 3: [8, 60] }, b: [8, 60], s: { 2: [18, 70] } },
        { s: { 2: [12, 66] }, b: [12, 66], o: { 3: [6, 56] } },
      ]),
    },
    follow: "측면 수비는 먼저 뺏으러 뛰어들지 말고, 안쪽을 막고 바깥 줄로 몬 뒤에 뺏는다.",
    sources: [S.faDef, S.cvForm],
  },
  {
    id: "wing-back",
    group: "def",
    name: "공격형 풀백 · 윙백",
    one: "뒤에서 시작해 측면 끝까지 뛰어 올라가 크로스한다.",
    players: "카푸 · 앤드루 로버트슨",
    futsal: "아라",
    scene: {
      tag: "공격",
      title: "측면 끝까지 올라가 크로스",
      steps: ["오른쪽 아라가 뒤에서 측면 줄을 따라 끝까지 뛴다", "앞이 빈 측면에서 받는다", "골문 앞으로 낮게 크로스", "피보가 슛"],
      board: board([52, 56], [GK, [52, 56], [24, 44], [80, 64], [50, 28]], [OGK, [40, 40], [62, 42], [76, 20], [44, 22]], [
        { s: { 3: [88, 36] } },
        { b: [88, 36] },
        { b: [52, 14], s: { 4: [52, 14] } },
        { b: [50, 3] },
      ]),
    },
    follow: "측면 선수가 안으로 들어가면 그 바깥 빈 줄을 따라 끝까지 뛰어 준다.",
    sources: [S.pl343, S.cvForm],
  },
  {
    id: "anchor",
    group: "mid",
    name: "수비형 미드필더",
    one: "수비 앞에 서서 상대 패스를 끊고, 쉽게 동료에게 준다.",
    players: "클로드 마켈렐레",
    futsal: "픽소",
    scene: {
      tag: "수비",
      title: "자리를 지키다 사이로 오는 패스를 끊는다",
      steps: ["상대 공격수가 우리 수비 사이로 내려온다", "픽소는 따라 나가지 않고 가운데 길을 막는다", "사이로 온 패스를 끊는다", "쉽게, 가까운 아라에게 바로"],
      board: board([50, 40], [GK, [50, 68], [26, 60], [74, 60], [50, 46]], [OGK, [50, 40], [24, 44], [76, 44], [56, 68]], [
        { o: { 4: [54, 70] } },
        { s: { 1: [52, 64] } },
        { b: [52, 64] },
        { b: [74, 60] },
      ]),
    },
    follow: "공을 따라 뛰지 말고, 내 자리에서 상대가 줄 곳을 먼저 막는다.",
    sources: [S.uefaMak, S.pl6, S.ffRoles],
  },
  {
    id: "attacking-10",
    group: "mid",
    name: "공격형 미드필더 (10번)",
    one: "상대 수비와 미드필더 사이에서 받아 돌아서고, 마지막 패스를 넣는다. 자유롭게 움직이는 트레콰르티스타도 같은 무리.",
    players: "지네딘 지단 · 메수트 외질",
    futsal: "아라",
    scene: {
      tag: "공격",
      title: "사이에서 받아 돌아서 마지막 패스",
      steps: ["왼쪽 아라가 상대 두 줄 사이로 들어간다", "픽소가 사이의 아라에게", "피보가 수비 뒤로 뛴다", "돌아선 아라가 뒷공간으로 마지막 패스", "피보가 슛"],
      board: board([50, 66], [GK, [50, 66], [20, 50], [78, 52], [56, 26]], [OGK, [32, 50], [62, 48], [36, 24], [66, 22]], [
        { s: { 2: [38, 36] } },
        { b: [38, 36] },
        { s: { 4: [62, 12] } },
        { b: [62, 12] },
        { b: [54, 3] },
      ]),
    },
    follow: "공 쪽으로 내려가지 말고, 상대 두 줄 사이에서 서서 받을 자리를 찾는다.",
    sources: [S.ff10, S.ffTreq],
  },
  {
    id: "winger",
    group: "wide",
    name: "윙어",
    one: "측면 끝에 넓게 서서 1대1로 바깥을 뚫고 크로스한다.",
    players: "라이언 긱스 · 비니시우스 주니오르",
    futsal: "아라",
    scene: {
      tag: "공격",
      title: "바깥으로 뚫고 골문 앞으로",
      steps: ["오른쪽 아라가 측면 끝에 넓게 서서 받는다", "바깥으로 치고 나가 수비를 제친다 — 피보는 가까운 골대로", "골문 앞으로 크로스", "피보가 슛"],
      board: board([50, 62], [GK, [50, 62], [20, 48], [86, 44], [50, 26]], [OGK, [40, 44], [58, 44], [78, 36], [46, 18]], [
        { b: [86, 44] },
        { s: { 3: [90, 20], 4: [56, 12] }, b: [90, 20], o: { 2: [80, 28] } },
        { b: [56, 12] },
        { b: [52, 3] },
      ]),
    },
    follow: "측면에서 받기 전에 줄 가까이 넓게 서서, 상대 수비 사이를 벌려 둔다.",
    sources: [S.cvForm, S.uefaFutsal],
  },
  {
    id: "inside-forward",
    group: "wide",
    name: "인사이드 포워드",
    one: "측면에서 시작해 강한 발 쪽 안으로 파고들어 슛한다.",
    players: "모하메드 살라 · 아르연 로번",
    futsal: "아라",
    scene: {
      tag: "공격",
      title: "오른쪽에서 안으로 꺾어 먼 골대로",
      steps: ["오른쪽 아라(왼발잡이)가 측면에서 공을 받는다", "수비가 바깥을 막는다", "막힌 바깥 대신 안으로 꺾어 몬다", "강한 발로 먼 골대 쪽 슛"],
      board: board([56, 60], [GK, [56, 60], [20, 46], [86, 42], [48, 24]], [OGK, [44, 40], [60, 46], [78, 34], [60, 10]], [
        { b: [86, 42] },
        { o: { 3: [86, 34] } },
        { s: { 3: [66, 30] }, b: [66, 30] },
        { b: [40, 3] },
      ]),
    },
    follow: "측면에서 받으면 바깥으로만 가지 말고, 내 강한 발 쪽 안으로 꺾는 길도 본다.",
    sources: [S.cvIF],
  },
  {
    id: "target",
    group: "att",
    name: "타깃형 스트라이커",
    one: "앞에서 등지고 공을 지키며 동료가 올라올 시간을 번다.",
    players: "즐라탄 이브라히모비치",
    futsal: "피보",
    scene: {
      tag: "공격",
      title: "등지고 버티다 올라온 동료에게",
      steps: ["픽소가 앞의 피보에게 바로 넣는다", "피보는 등진 채 버티고, 그 사이 아라가 올라온다", "올라온 아라에게 내준다", "아라가 슛"],
      board: board([50, 64], [GK, [50, 64], [24, 52], [76, 52], [50, 28]], [OGK, [36, 44], [64, 44], [50, 22], [30, 30]], [
        { b: [50, 28] },
        { o: { 3: [50, 22] }, s: { 2: [36, 34] } },
        { b: [36, 34] },
        { b: [44, 3] },
      ]),
    },
    follow: "앞으로 공이 오면 돌아서려 하지 말고, 먼저 지키고 올라온 동료를 본다.",
    sources: [S.uefaFutsal, S.ffRoles],
  },
  {
    id: "poacher",
    group: "att",
    name: "포처 (전통 9번)",
    one: "골문 앞에 머물다 수비 앞으로 한 발 먼저 들어가 한 번에 넣는다.",
    players: "필리포 인자기 · 엘링 홀란",
    futsal: "피보",
    scene: {
      tag: "공격",
      title: "수비 앞으로 한 발 먼저",
      steps: ["오른쪽 아라에게 공이 간다", "아라가 몰고 들어가는 사이 피보가 수비 앞으로 파고든다", "골문 앞으로 낮게", "피보가 한 번에 슛"],
      board: board([50, 60], [GK, [50, 60], [22, 40], [78, 40], [50, 20]], [OGK, [40, 30], [62, 34], [44, 14], [30, 50]], [
        { b: [78, 40] },
        { s: { 3: [80, 22], 4: [58, 10] }, b: [80, 22] },
        { b: [58, 10] },
        { b: [52, 3] },
      ]),
    },
    follow: "공이 측면에 있을 때 골문 앞에서 멈춰 있지 말고, 수비 앞쪽으로 한 발 먼저 들어간다.",
    sources: [S.ffForm, S.uefaF9],
  },
  {
    id: "false-9",
    group: "att",
    name: "가짜 9번",
    one: "맨 앞에서 내려와 받아, 수비를 끌어내고 그 뒤를 동료가 쓴다.",
    players: "리오넬 메시 (2009 바르사)",
    futsal: "피보",
    scene: {
      tag: "공격",
      title: "내려와 받고, 비운 자리로 동료가",
      steps: ["피보가 맨 앞에서 내려온다 — 수비가 따라 나온다", "내려온 피보에게", "수비가 비운 뒤로 왼쪽 아라가 뛴다", "피보가 아라에게", "아라가 슛"],
      board: board([50, 66], [GK, [50, 66], [22, 46], [78, 46], [50, 24]], [OGK, [40, 48], [60, 48], [50, 16], [30, 30]], [
        { s: { 4: [50, 40] }, o: { 3: [54, 34] } },
        { b: [50, 40] },
        { s: { 2: [36, 14] } },
        { b: [36, 14] },
        { b: [46, 3] },
      ]),
    },
    follow: "맨 앞 선수가 내려오면, 옆 선수는 그 빈자리 뒤로 뛰어 들어간다.",
    sources: [S.cvF9, S.uefaF9],
  },
  {
    id: "shot-stopper",
    group: "gk",
    name: "슛 스토퍼",
    one: "골문 가까이에서 자리를 잡고, 슛을 막고 크로스를 잡는 데 집중한다.",
    players: "이케르 카시야스 · 잔루이지 부폰",
    futsal: "GK",
    scene: {
      tag: "수비",
      title: "나가지 않고, 공과 골문 가운데 사이에 선다",
      steps: ["상대가 슛 거리까지 몰고 들어온다", "GK는 뛰어나가지 않고 공과 골문 가운데를 잇는 선 위로 한 걸음", "슛을 막고 그대로 잡는다"],
      board: board([36, 58], [GK, [50, 74], [26, 66], [72, 62], [52, 48]], [OGK, [36, 58], [60, 52], [70, 40], [50, 30]], [
        { o: { 1: [38, 68] }, b: [38, 68] },
        { s: { 0: [46, 88] } },
        { b: [46, 88] },
      ]),
    },
    follow: "슛 순간엔 멈춰 서서, 공과 골문 가운데를 잇는 선 위에 있는지 먼저 확인한다.",
    sources: [S.btlGK],
  },
  {
    id: "sweeper-keeper",
    group: "gk",
    name: "스위퍼 키퍼",
    one: "골문을 비워서라도 뒷공간을 먼저 막고, 공을 잡으면 공격을 시작한다.",
    players: "마누엘 노이어",
    futsal: "GK",
    scene: {
      tag: "수비 전환",
      title: "뺏긴 순간 — 뒤로 온 긴 공을 먼저 나가 잡는다",
      steps: ["상대가 우리 수비 뒤 빈 곳으로 길게 찬다", "GK가 뛰어나와 공격수보다 먼저 잡는다", "잡자마자 비어 있는 아라에게 던져 공격"],
      board: board([50, 34], [GK, [44, 58], [24, 48], [76, 50], [50, 30]], [OGK, [50, 34], [30, 40], [70, 40], [62, 56]], [
        { b: [52, 74], o: { 4: [60, 66] } },
        { s: { 0: [52, 74] } },
        { b: [24, 48] },
      ]),
    },
    follow: "GK도 수비 뒤 공간까지 내 자리라고 생각하고, 잡으면 바로 던진다.",
    sources: [S.bundesNeuer, S.btlGK],
  },
];

/** 자리마다 전통·현대 유형을 섞은 순서 (정현님 12/15). 비슷한 유형은 뺌: 인버티드 풀백·볼 플레잉 센터백(가운데서 공 돌리고 앞으로 넣는 일 = 플레이메이커와 겹침) */
const ORDER = ["shot-stopper", "sweeper-keeper", "stopper-cb", "wing-back", "defensive-fb", "anchor", "playmaker", "box-to-box", "attacking-10", "winger", "inside-forward", "target", "false-9", "poacher"];
const TAGS = ["공격", "수비", "공격 전환", "수비 전환"];
export const PLAYER_TYPES: PlayerType[] = ORDER.map((id) => {
  const t = ALL.find((x) => x.id === id)!;
  const scenes = [t.scene, ...(EXTRA_SCENES[id] ?? [])].sort((a, b) => TAGS.indexOf(a.tag) - TAGS.indexOf(b.tag));
  return { ...t, scenes, sources: [...t.sources, ...TRANSITION_SOURCES] };
});

export const playerType = (id: string) => PLAYER_TYPES.find((t) => t.id === id);

/** 홈에서 자리별로 골라 보는 순서 (정현님 12/15) */
export const TYPE_GROUPS: { id: PlayerType["group"]; label: string }[] = [
  { id: "gk", label: "GK" },
  { id: "def", label: "수비" },
  { id: "mid", label: "미드" },
  { id: "wide", label: "측면" },
  { id: "att", label: "공격" },
];
