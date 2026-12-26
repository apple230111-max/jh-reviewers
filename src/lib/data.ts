export type Kind = '방문형' | '배송형' | '기자단';
export type Status = '접수' | '선정' | '미선정';

export interface Campaign {
  id: string; kind: Kind; title: string; brand: string; category: string; area: string; region: string;
  channels: string[]; slots: number; value: number; deadline: string; announce: string | null;
  use_until: string | null; review_due: string | null; reward: string; mission: string; keywords: string[];
  image_url: string | null; created_at: string; owner_id?: string | null; review_status?: '검토중' | '공개' | '반려'; review_note?: string;
  fee_status?: '' | '무료' | '차감' | '미정'; fee_amount?: number; reward_points?: number;
}
export interface Application {
  id: string; campaign_id: string; user_id: string; name: string; phone: string; blog: string; insta: string;
  addr: string; visitors: number | null; message: string; status: Status; review_url: string | null;
  review_at: string | null; created_at: string; biz_consent?: boolean; reward_amount?: number; rewarded_at?: string | null;
}
export interface Profile { id: string; name: string; phone: string; blog: string; insta: string; addr: string; is_admin: boolean; biz_status?: '' | '신청' | '승인' | '거절'; biz_name?: string; biz_no?: string; free_review?: '' | '신청' | '완료'; free_review_at?: string | null; bank?: string; account_no?: string; holder?: string }
export interface Ad { id: string; title: string; image_url: string; link_url: string; active: boolean; sort: number; created_at: string }
export interface Notice { id: string; title: string; body: string; banner: boolean; created_at: string }
export interface Inquiry { id: string; company: string; person: string; phone: string; category: string; kind: string; message: string; created_at: string }

export const CATEGORIES: Record<string, string> = {
  맛집: '#e8833a', 카페: '#a8743f', 뷰티: '#d9578f', 패션: '#b04f6b', 식품: '#c9771f', 생활: '#3a9a73',
  디지털: '#4a6fa5', 육아: '#e09a3a', 반려동물: '#8c6b4f', 문화: '#7a5fc0', 인테리어: '#6a7f99', '여행·숙박': '#2f97b5', 기타: '#8a6fc7',
};
export const CATEGORY_ICON: Record<string, string> = {
  맛집: 'restaurant-outline', 카페: 'cafe-outline', 뷰티: 'color-palette-outline', 패션: 'shirt-outline', 식품: 'nutrition-outline',
  생활: 'basket-outline', 디지털: 'laptop-outline', 육아: 'happy-outline', 반려동물: 'paw-outline', 문화: 'film-outline',
  인테리어: 'home-outline', '여행·숙박': 'airplane-outline', 기타: 'star-outline',
};
export const AREAS = ['서울', '경기', '인천', '부산', '대구', '대전', '광주', '울산', '세종', '강원', '충청', '전라', '경상', '제주', '전국'];
export const KINDS: Kind[] = ['방문형', '배송형', '기자단'];
export const CHANNELS = ['블로그', '인스타그램', '유튜브', '클립'];

export const GRADES: [string, number, string][] = [
  ['새싹', 0, '#7fbf7f'], ['브론즈', 30, '#b07a4a'], ['실버', 100, '#9aa3ad'], ['골드', 300, '#e2b54a'], ['다이아', 500, '#6fb7d6'],
];
export function grade(done: number) {
  let g = GRADES[0];
  for (const x of GRADES) if (done >= x[1]) g = x;
  const next = GRADES[GRADES.indexOf(g) + 1];
  return { name: g[0], min: g[1], color: g[2], next };
}

export function today() { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
export function parseDate(s?: string | null) { if (!s) return null; const [a, b, c] = s.split('-').map(Number); return a ? new Date(a, b - 1, c) : null; }
export function dday(s?: string | null) { const d = parseDate(s); return d ? Math.round((+d - +today()) / 864e5) : null; }
export function ddText(n: number | null) { return n == null ? '' : n < 0 ? '마감' : n === 0 ? '오늘 마감' : `D-${n}`; }
export function md(s?: string | null) { const d = parseDate(s); return d ? `${d.getMonth() + 1}.${d.getDate()}` : '-'; }
export function won(n?: number | null) { return n ? `${n.toLocaleString('ko-KR')}원 상당` : ''; }
export function localDate(d = new Date()) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }

export const FAQ: [string, string][] = [
  ['누가 신청할 수 있나요?', '블로그나 인스타그램을 운영하는 분이면 누구나 신청할 수 있어요. 방문자 수나 팔로워 수가 적어도 괜찮아요.'],
  ['선정 결과는 어떻게 알 수 있나요?', '선정 발표일에 내 활동 탭과 알림에서 결과를 확인할 수 있어요. 선정되면 담당자가 연락처로도 안내드려요.'],
  ['배송형은 배송비가 있나요?', '배송비는 업체가 부담해요. 내 활동 탭에서 배송 받을 주소를 미리 저장해 주세요.'],
  ['리뷰 마감일을 넘기면 어떻게 되나요?', '기한 안에 리뷰를 등록하지 않으면 다음 신청 때 선정에서 불이익이 있을 수 있어요. 사정이 생기면 미리 연락 주세요.'],
  ['신청을 취소하고 싶어요.', '선정 발표 전이라면 내 활동 탭의 신청 내역이나 공고 화면에서 신청 취소를 누르면 돼요. 선정된 뒤에는 앱에서 취소할 수 없어요.'],
  ['업체도 이용할 수 있나요?', '네. 더보기 > 업체 가입·입점 문의에서 업체 가입을 신청해 주세요. 승인되면 내 활동 탭에서 직접 공고를 올릴 수 있고, 처음 가입한 업체에는 블로그 체험단 1건을 무료로 한 번 진행해 드려요.'],
  ['기자단과 체험단은 무엇이 다른가요?', '체험단은 한 번 방문하거나 제품을 써 보고 리뷰 1편을 쓰는 방식이고, 기자단은 몇 달 동안 정해진 주제로 꾸준히 글을 쓰는 활동이에요.'],
  ['회원 탈퇴는 어떻게 하나요?', '내 활동 탭 맨 아래의 회원 탈퇴를 누르면 바로 탈퇴되고, 신청 내역과 내 정보가 모두 지워져요.'],
];
export const GUIDE = [
  '선정 안내를 확인하고 방문 예약 또는 배송 주소 확인',
  '체험하며 공고에 적힌 수만큼 사진 촬영',
  '글 첫머리에 제품·적립금을 받았다는 문구를 넣고, 필수 키워드를 넣어 글 작성',
  '리뷰 마감일 전까지 블로그나 인스타그램에 발행',
  '내 활동 탭에서 글 주소 등록',
];
