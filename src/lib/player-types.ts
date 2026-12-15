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
 * - 대표 선수는 널리 알려진 예 (피를로·제라드·마켈렐레·살라·즐라탄·노이어)
 */
import { board, type Scene, type XY } from "@/lib/basics";

export type PlayerType = {
  id: string;
  name: string;
  one: string;
  players: string;
  /** 맞는 풋살 자리 */
  futsal: string;
  scene: Scene;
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
  bundesNeuer: { label: "Bundesliga · 노이어와 스위퍼 키퍼", url: "https://bundesliga.com/en/bundesliga/news/manuel-neuer-still-world-s-best-sweeper-keeper-bayern-munich-germany-contract-10918" },
  uefaFutsal: { label: "UEFA · 풋살 입문 (자리)", url: "https://www.uefa.com/futsalworldcup/news/0262-1083b0377aa6-a225624d90ad-1000--what-is-futsal-a-beginner-s-guide/" },
};

export const PLAYER_TYPES: PlayerType[] = [
  {
    id: "playmaker",
    name: "플레이메이커",
    one: "뒤에서 공을 받아 긴 패스 한 번으로 공격을 연다.",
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
    name: "박스 투 박스",
    one: "우리 골문 앞에서 뺏고, 상대 골문 앞까지 같이 올라간다.",
    players: "스티븐 제라드",
    futsal: "아라",
    scene: {
      tag: "전환",
      title: "뺏고, 몰고, 박스까지",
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
    sources: [S.ffRoles],
  },
  {
    id: "anchor",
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
    id: "inside-forward",
    name: "인사이드 포워드",
    one: "측면에서 시작해 강한 발 쪽 안으로 파고들어 슛한다.",
    players: "모하메드 살라",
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
    id: "sweeper-keeper",
    name: "스위퍼 키퍼",
    one: "골문을 비워서라도 뒷공간을 먼저 막고, 공을 잡으면 공격을 시작한다.",
    players: "마누엘 노이어",
    futsal: "GK",
    scene: {
      tag: "수비 · 공격",
      title: "뒤로 온 긴 공을 먼저 나가 잡는다",
      steps: ["상대가 우리 수비 뒤 빈 곳으로 길게 찬다", "GK가 뛰어나와 공격수보다 먼저 잡는다", "잡자마자 비어 있는 아라에게 던져 공격"],
      board: board([50, 34], [GK, [44, 58], [24, 48], [76, 50], [50, 30]], [OGK, [50, 34], [30, 40], [70, 40], [62, 56]], [
        { b: [52, 74], o: { 4: [60, 66] } },
        { s: { 0: [52, 74] } },
        { b: [24, 48] },
      ]),
    },
    follow: "GK도 수비 뒤 공간까지 내 자리라고 생각하고, 잡으면 바로 던진다.",
    sources: [S.bundesNeuer],
  },
];

export const playerType = (id: string) => PLAYER_TYPES.find((t) => t.id === id);
