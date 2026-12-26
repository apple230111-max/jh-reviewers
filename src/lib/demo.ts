/**
 * 웹 미리보기(아티팩트)용 가짜 서버. EXPO_PUBLIC_DEMO=1 로 빌드할 때만 쓰입니다.
 * 실제 서버에 연결하지 않고, 브라우저 메모리 안의 예시 데이터로 앱을 움직입니다.
 */
import { localDate } from './data';

type Row = Record<string, any>;
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const now = () => new Date().toISOString();
const day = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return localDate(d); };
const ago = (h: number) => new Date(Date.now() - h * 36e5).toISOString();

export const DEMO_USERS = {
  reviewer: { id: 'demo-reviewer', name: '김리뷰', phone: '010-1234-5678', blog: 'https://blog.naver.com/sample', insta: '', addr: '경기도 하남시 예시로 1', is_admin: false, biz_status: '', biz_name: '' },
  business: { id: 'demo-business', name: '예시카페 사장님', phone: '010-2222-3333', blog: '', insta: '', addr: '', is_admin: false, biz_status: '승인', biz_name: '예시카페', biz_no: '123-45-67890', free_review: '완료' },
  newbiz: { id: 'demo-newbiz', name: '새 업체 회원', phone: '', blog: '', insta: '', addr: '', is_admin: false, biz_status: '', biz_name: '' },
  admin: { id: 'demo-admin', name: '관리자', phone: '010-0000-0000', blog: '', insta: '', addr: '', is_admin: true, biz_status: '', biz_name: '' },
} as const;
export type DemoRole = keyof typeof DEMO_USERS;

const C = (o: Partial<Row>): Row => ({
  id: uid(), kind: '방문형', brand: '', category: '맛집', area: '경기', region: '하남시', channels: ['블로그'], slots: 5, value: 50000,
  deadline: day(5), announce: day(7), use_until: day(21), review_due: day(24), reward: '', mission: '방문 후 사진 15장 이상, 1,000자 이상 후기',
  keywords: ['하남맛집'], image_url: null, created_at: ago(30), owner_id: null, review_status: '공개', review_note: '', fee_status: '', fee_amount: 0, reward_points: 0, ...o,
});
const campaigns = [
  C({ id: 'c1', title: '미사 브런치 카페 2인 체험', brand: '예시카페', category: '카페', reward: '브런치 세트 2인', value: 42000, deadline: day(2), created_at: ago(10), owner_id: 'demo-business', fee_status: '무료', reward_points: 10000 }),
  C({ id: 'c2', title: '수제 돈가스 정식 2인', brand: '예시식당', reward: '돈가스 정식 2인', value: 30000, area: '서울', region: '송파구', deadline: day(6) }),
  C({ id: 'c3', title: '저자극 수분크림 체험단', brand: '예시코스메틱', kind: '배송형', category: '뷰티', area: '전국', region: '', channels: ['블로그', '인스타그램'], reward: '수분크림 50ml', value: 38000, slots: 10, deadline: day(9) }),
  C({ id: 'c4', title: '인테리어 시공 후기 기자단', brand: '제이에이치산업', kind: '기자단', category: '인테리어', reward: '원고료 5만원', value: 50000, slots: 3, deadline: day(12) }),
  C({ id: 'c7', title: '예시카페 겨울 음료 체험', brand: '예시카페', category: '카페', reward: '음료 2잔', value: 14000, deadline: day(8), owner_id: 'demo-business', review_status: '반려', review_note: '제공 내역을 더 자세히 적어 주세요.', created_at: ago(20), reward_points: 5000 }),
  C({ id: 'c6', title: '예시카페 디저트 세트 체험', brand: '예시카페', category: '카페', reward: '디저트 세트 2인', value: 28000, deadline: day(10), owner_id: 'demo-business', review_status: '검토중', created_at: ago(1), reward_points: 8000, slots: 2 }),
  C({ id: 'c5', title: '반려견 수제 간식 세트', brand: '예시펫', kind: '배송형', category: '반려동물', area: '전국', region: '', reward: '간식 3종', value: 25000, deadline: day(-1), created_at: ago(200) }),
];
const db: Record<string, Row[]> = {
  campaigns,
  notices: [
    { id: 'n1', title: '제이에이치 리뷰어스 미리보기에 오신 걸 환영해요', body: '이 화면은 예시 데이터로 움직이는 미리보기예요. 실제 회원 정보와는 연결되어 있지 않아요.', banner: true, created_at: ago(2) },
  ],
  profiles: Object.values(DEMO_USERS).map((u) => ({ ...u })),
  applications: [
    { id: 'a1', campaign_id: 'c2', user_id: 'demo-reviewer', name: '김리뷰', phone: '010-1234-5678', blog: 'https://blog.naver.com/sample', insta: '', addr: '', visitors: 2, message: '송파에 살아서 자주 가요.', status: '접수', review_url: null, review_at: null, created_at: ago(20) },
    { id: 'a2', campaign_id: 'c5', user_id: 'demo-reviewer', name: '김리뷰', phone: '010-1234-5678', blog: 'https://blog.naver.com/sample', insta: '', addr: '경기도 하남시 예시로 1', visitors: null, message: '', status: '선정', review_url: null, review_at: null, created_at: ago(150) },
    { id: 'a3', campaign_id: 'c1', user_id: 'demo-other', name: '이체험', phone: '010-9999-8888', blog: 'https://blog.naver.com/sample2', insta: '', addr: '', visitors: 350, message: '브런치 좋아해요. 사진 꼼꼼히 찍을게요.', status: '접수', review_url: null, review_at: null, created_at: ago(5), biz_consent: true },
    { id: 'a4', campaign_id: 'c1', user_id: 'demo-third', name: '박후기', phone: '010-7777-6666', blog: '', insta: 'https://instagram.com/sample3', addr: '', visitors: 1200, message: '미사동 주민이에요.', status: '선정', review_url: 'https://blog.naver.com/sample3/1', review_at: ago(2), created_at: ago(9), biz_consent: true, reward_amount: 10000, rewarded_at: ago(6) },
  ],
  likes: [{ user_id: 'demo-reviewer', campaign_id: 'c3' }],
  inquiries: [
    { id: 'i1', user_id: 'demo-business', company: '예시카페', person: '홍길동', phone: '010-2222-3333', category: '카페', kind: '방문형', message: '첫 무료 1건으로 시작해 보고 싶어요.', created_at: ago(3) },
  ],
  points_ledger: [
    { id: 'l1', user_id: 'demo-reviewer', amount: 30000, kind: '리뷰 보상', memo: '예시식당 체험단 리뷰 보상', request_id: null, created_at: ago(100) },
    { id: 'l2', user_id: 'demo-business', amount: 150000, kind: '충전', memo: '', request_id: null, created_at: ago(48) },
    { id: 'l4', user_id: 'demo-business', amount: -10000, kind: '모집 사용', memo: '미사 브런치 카페 2인 체험 · 박후기님 선정', request_id: null, created_at: ago(6) },
    { id: 'l5', user_id: 'demo-third', amount: 10000, kind: '리뷰 보상', memo: '미사 브런치 카페 2인 체험 선정 적립금', request_id: null, created_at: ago(6) },
    { id: 'l3', user_id: 'demo-business', amount: -50000, kind: '모집 사용', memo: '예시카페 가을 메뉴 체험', request_id: null, created_at: ago(30) },
  ],
  app_settings: [{ key: 'campaign_fee', value: '' }],
  ads: [{ id: 'ad1', title: '예시카페 겨울 신메뉴 오픈', image_url: "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20width%3D%271200%27%20height%3D%27400%27%3E%3Cdefs%3E%3ClinearGradient%20id%3D%27g%27%20x1%3D%270%27%20x2%3D%271%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%23e9c25a%27/%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%23d98b3a%27/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20width%3D%271200%27%20height%3D%27400%27%20fill%3D%27url%28%23g%29%27/%3E%3Ctext%20x%3D%2770%27%20y%3D%27175%27%20font-family%3D%27sans-serif%27%20font-size%3D%2770%27%20font-weight%3D%27800%27%20fill%3D%27%231a1408%27%3E%EC%98%88%EC%8B%9C%EC%B9%B4%ED%8E%98%20%EA%B2%A8%EC%9A%B8%20%EC%8B%A0%EB%A9%94%EB%89%B4%20%EC%98%A4%ED%94%88%3C/text%3E%3Ctext%20x%3D%2770%27%20y%3D%27265%27%20font-family%3D%27sans-serif%27%20font-size%3D%2744%27%20fill%3D%27%231a1408%27%3E%EB%B0%B0%EB%84%88%20%EA%B4%91%EA%B3%A0%20%EC%98%88%EC%8B%9C%20%C2%B7%201200%C3%97400%3C/text%3E%3C/svg%3E", link_url: 'https://example.com', active: true, sort: 0, created_at: ago(1) }],
  point_requests: [
    { id: 'r1', user_id: 'demo-business', type: '충전', amount: 200000, depositor: '예시카페', bank: '', account: '', holder: '', status: '대기', admin_memo: '', created_at: ago(1), done_at: null },
  ],
};
db.profiles.push({ id: 'demo-other', name: '이체험', phone: '010-9999-8888', blog: '', insta: '', addr: '', is_admin: false, biz_status: '', biz_name: '' });
db.profiles.push({ id: 'demo-shop', name: '박사장', phone: '010-5555-6666', blog: '', insta: '', addr: '', is_admin: false, biz_status: '신청', biz_name: '예시 꽃집', biz_no: '220-81-12345', free_review: '신청' });
db.profiles.push({ id: 'demo-third', name: '박후기', phone: '010-7777-6666', blog: '', insta: '', addr: '', is_admin: false, biz_status: '', biz_name: '' });

// ---------- 로그인 상태 ----------
let session: any = null;
const authListeners = new Set<(e: string, s: any) => void>();
export function demoSignIn(role: DemoRole) {
  const u = DEMO_USERS[role];
  session = { user: { id: u.id, email: `${role}@example.com` }, access_token: 'demo' };
  authListeners.forEach((f) => f('SIGNED_IN', session));
}
export function demoSignOut() { session = null; authListeners.forEach((f) => f('SIGNED_OUT', null)); }
export const demoRole = (): DemoRole | null => (session ? (Object.keys(DEMO_USERS) as DemoRole[]).find((k) => DEMO_USERS[k].id === session.user.id) ?? null : null);
const me = () => session?.user.id as string | undefined;
const isAdmin = () => db.profiles.find((p) => p.id === me())?.is_admin === true;
const isBiz = () => db.profiles.find((p) => p.id === me())?.biz_status === '승인';
const err = (message: string) => ({ data: null, error: { message, code: 'demo' } });

// ---------- 테이블별 간단한 규칙 (실제 서버 규칙을 흉내) ----------
const ownsCampaign = (cid: string) => isBiz() && db.campaigns.some((c) => c.id === cid && c.owner_id === me());
const today = () => localDate(new Date());
const plusDays = (d: string, n: number) => { const x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() + n); return localDate(x); };
/** 탈퇴가 막히는 이유 (서버 my_leave_block 과 같은 규칙) */
function leaveBlock(id?: string | null): string | null {
  const today = new Date().toISOString().slice(0, 10);
  const plus7 = (d?: string | null) => { if (!d) return ''; const x = new Date(d); x.setDate(x.getDate() + 7); return x.toISOString().slice(0, 10); };
  if (db.point_requests.some((p) => p.user_id === id && p.status === '대기')) return '처리 중인 출금·충전 신청이 있어요. 처리가 끝난 뒤 탈퇴해 주세요.';
  const mine = db.campaigns.filter((c) => c.owner_id === id);
  if (mine.some((c) => ['검토중', '공개'].includes(c.review_status) && plus7(c.review_due ?? c.announce ?? c.deadline) >= today))
    return '진행 중인 공고가 있어요. 공고를 내리거나 리뷰 기간이 끝난 뒤 탈퇴해 주세요.';
  if (db.applications.some((a) => mine.some((c) => c.id === a.campaign_id) && a.status === '선정' && !a.review_url))
    return '리뷰를 기다리는 선정자가 있어요. 리뷰가 등록된 뒤 탈퇴해 주세요.';
  if (db.applications.some((a) => a.user_id === id && a.status === '선정' && !a.review_url))
    return '선정된 공고의 리뷰를 아직 등록하지 않았어요. 리뷰를 등록하거나 고객센터에 문의한 뒤 탈퇴해 주세요.';
  return null;
}

const pendOut = (id: string) => db.point_requests.filter((p) => p.user_id === id && p.type === '출금' && p.status === '대기').reduce((s, p) => s + p.amount, 0);
const given = (cid: string) => db.applications.filter((a) => a.campaign_id === cid && a.rewarded_at).reduce((s, a) => s + (a.reward_amount ?? 0), 0);
// 공고에 묶인 적립금 (서버의 campaign_hold / reserved_points 와 같은 규칙)
const hold = (c: Row) => (['검토중', '공개'].includes(c.review_status) && plusDays(c.announce || c.deadline, 7) >= today() ? Math.max((c.reward_points ?? 0) * c.slots - given(c.id), 0) : 0);
const reserved = (uid: string, except?: string) => db.campaigns.filter((c) => c.owner_id === uid && c.id !== except).reduce((s, c) => s + hold(c), 0);
const lockedOf = (uid: string) => db.applications.filter((a) => a.user_id === uid && a.status === '선정' && a.rewarded_at && !a.review_url).reduce((s, a) => s + (a.reward_amount ?? 0), 0);
function needCheck(c: Row, isNew: boolean): string | null {
  if (isAdmin() || !(c.reward_points > 0)) return null;
  const can = balanceOf(c.owner_id) - pendOut(c.owner_id) - reserved(c.owner_id, c.id);
  const need = Math.max(c.reward_points * c.slots - (isNew ? 0 : given(c.id)), 0);
  return can < need ? `적립금이 부족해요. 이 공고에 ${need}원(1명 ${c.reward_points}원 × ${c.slots}명)이 필요하고, 쓸 수 있는 잔액은 ${Math.max(can, 0)}원이에요. 먼저 충전해 주세요.` : null;
}
const balanceOf = (id: string) => db.points_ledger.filter((l) => l.user_id === id).reduce((s, l) => s + l.amount, 0);
function visible(table: string, r: Row) {
  if (table === 'applications') return r.user_id === me() || isAdmin() || (r.biz_consent && ownsCampaign(r.campaign_id));
  if (['points_ledger', 'point_requests'].includes(table)) return r.user_id === me() || isAdmin();
  if (table === 'likes') return r.user_id === me();
  if (table === 'profiles') return r.id === me() || isAdmin();
  if (table === 'inquiries') return isAdmin();
  if (table === 'ads') return r.active || isAdmin();
  if (table === 'campaigns') return r.review_status === '공개' || r.owner_id === me() || isAdmin();
  return true;
}
function beforeInsert(table: string, r: Row): string | null {
  if (!me() && table !== 'campaigns') return '로그인이 필요해요.';
  if (table === 'campaigns') {
    if (!isAdmin() && !isBiz()) return '관리자나 승인된 업체만 공고를 올릴 수 있어요.';
    if (!isAdmin()) { r.review_status = '검토중'; r.owner_id = me(); r.fee_status = ''; r.fee_amount = 0; r.review_note = ''; const e = needCheck(r, true); if (e) return e; } else r.review_status ??= '공개';
  }
  if (table === 'notices' || table === 'points_ledger' || table === 'app_settings' || table === 'ads') { if (!isAdmin()) return '관리자만 할 수 있어요.'; }
  if (table === 'applications' && db.campaigns.find((c) => c.id === r.campaign_id)?.review_status !== '공개') return '신청할 수 없는 공고예요.';
  if (table === 'applications') {
    r.status = '접수'; r.review_url = null; r.review_at = null; r.reward_amount = 0; r.rewarded_at = null; r.biz_consent = !!r.biz_consent;
    if (db.applications.some((a) => a.user_id === r.user_id && a.campaign_id === r.campaign_id)) return 'dup';
  }
  if (table === 'point_requests') {
    r.status = '대기'; r.done_at = null; r.admin_memo = r.admin_memo ?? '';
    if (r.type === '충전' && !isBiz() && !isAdmin()) return '충전은 승인된 업체 회원만 할 수 있어요.';
    if (r.type === '출금') {
      if (r.amount < 10000) return '출금은 1만 원 이상부터 신청할 수 있어요.';
      const bal = db.points_ledger.filter((l) => l.user_id === r.user_id).reduce((s, l) => s + l.amount, 0);
      const pend = db.point_requests.filter((p) => p.user_id === r.user_id && p.type === '출금' && p.status === '대기').reduce((s, p) => s + p.amount, 0);
      const locked = lockedOf(r.user_id); const held = reserved(r.user_id);
      if (r.amount > bal - pend - locked - held) return held ? `모집 중인 공고에 묶인 적립금 ${held}원은 출금할 수 없어요. 지금 출금할 수 있는 금액은 ${Math.max(bal - pend - locked - held, 0)}원이에요.` : locked ? `리뷰를 등록하기 전인 적립금 ${locked}원은 출금할 수 없어요. 지금 출금할 수 있는 금액은 ${Math.max(bal - pend - locked, 0)}원이에요.` : '출금할 수 있는 적립금보다 많아요.';
    }
  }
  return null;
}
function afterUpdate(table: string, old: Row, r: Row) {
  if (table === 'point_requests' && old.status === '대기' && r.status !== '대기') {
    r.done_at = now();
    if (r.status === '완료') db.points_ledger.push({ id: uid(), user_id: r.user_id, amount: r.type === '충전' ? r.amount : -r.amount, kind: r.type, memo: r.admin_memo ?? '', request_id: r.id, created_at: now() });
  }
  if (table === 'profiles' && !isAdmin()) {
    r.is_admin = old.is_admin;
    if (r.biz_status !== old.biz_status && !(r.biz_status === '신청' && ['', '거절'].includes(old.biz_status))) r.biz_status = old.biz_status;
    if ((r.free_review ?? '') !== (old.free_review ?? '') && !(r.free_review === '신청' && !old.free_review)) r.free_review = old.free_review;
  }
  if (table === 'campaigns' && !isAdmin()) { r.review_status = '검토중'; r.owner_id = old.owner_id; r.review_note = ''; r.fee_status = old.fee_status; r.fee_amount = old.fee_amount; if (db.applications.some((a) => a.campaign_id === old.id && a.rewarded_at)) r.reward_points = old.reward_points; }
  if (table === 'applications' && !isAdmin()) {
    if (old.user_id !== me() && ownsCampaign(old.campaign_id)) { const st = r.status; Object.assign(r, old); r.status = st; return; }
    r.status = old.status; r.biz_consent = old.biz_consent; r.reward_amount = old.reward_amount; r.rewarded_at = old.rewarded_at;
    if (r.review_url && old.status === '선정') r.review_at = now();
  }
}

// 선정하면 업체 적립금 → 리뷰어 (서버의 transfer_review_reward 와 같은 규칙)
function transferReward(old: Row, r: Row): string | null {
  const c = db.campaigns.find((x) => x.id === r.campaign_id);
  if (!c) return null;
  const pend = (id: string) => db.point_requests.filter((p) => p.user_id === id && p.type === '출금' && p.status === '대기').reduce((s, p) => s + p.amount, 0);
  const owner = db.profiles.find((p) => p.id === c.owner_id);
  if (r.status === '선정' && old.status !== '선정' && !r.rewarded_at) {
    if (!owner || owner.biz_status !== '승인' || owner.is_admin || !(c.reward_points > 0)) return null;
    const amt = c.reward_points; const can = balanceOf(c.owner_id) - pend(c.owner_id) - reserved(c.owner_id, c.id);
    if (can < amt) return `업체 적립금이 부족해요. 리뷰어 1명에 ${amt}원이 필요하고, 쓸 수 있는 잔액은 ${can}원이에요. 충전 후 다시 선정해 주세요.`;
    db.points_ledger.push({ id: uid(), user_id: c.owner_id, amount: -amt, kind: '모집 사용', memo: `${c.title} · ${r.name}님 선정`, request_id: null, created_at: now() });
    db.points_ledger.push({ id: uid(), user_id: r.user_id, amount: amt, kind: '리뷰 보상', memo: `${c.title} 선정 적립금`, request_id: null, created_at: now() });
    r.reward_amount = amt; r.rewarded_at = now();
    return null;
  }
  if (old.status === '선정' && r.status !== '선정' && old.rewarded_at && db.points_ledger.some((l) => l.user_id === c.owner_id && l.kind === '모집 사용' && l.memo === `${c.title} · ${old.name}님 선정`)) {
    if (old.review_url) return '리뷰를 등록한 리뷰어는 선정을 취소할 수 없어요. 관리자에게 문의해 주세요.';
    if (balanceOf(r.user_id) - pend(r.user_id) < old.reward_amount) return '리뷰어가 이미 적립금을 출금해서 선정을 취소할 수 없어요. 관리자에게 문의해 주세요.';
    db.points_ledger.push({ id: uid(), user_id: r.user_id, amount: -old.reward_amount, kind: '조정', memo: `${c.title} 선정 취소`, request_id: null, created_at: now() });
    db.points_ledger.push({ id: uid(), user_id: c.owner_id, amount: old.reward_amount, kind: '조정', memo: `${c.title} · ${old.name}님 선정 취소 환급`, request_id: null, created_at: now() });
    r.reward_amount = 0; r.rewarded_at = null;
  }
  return null;
}

class Q implements PromiseLike<any> {
  private filters: [string, any][] = [];
  private sort: [string, boolean] | null = null;
  private max = 0;
  private op: 'select' | 'insert' | 'update' | 'delete' | 'upsert' = 'select';
  private payload: any;
  private one: 'single' | 'maybe' | null = null;
  constructor(private table: string) { db[table] ??= []; }
  select() { return this; }
  insert(v: any) { this.op = 'insert'; this.payload = v; return this; }
  upsert(v: any) { this.op = 'upsert'; this.payload = v; return this; }
  update(v: any) { this.op = 'update'; this.payload = v; return this; }
  delete() { this.op = 'delete'; return this; }
  eq(k: string, v: any) { this.filters.push([k, v]); return this; }
  order(k: string, o?: { ascending?: boolean }) { this.sort = [k, o?.ascending !== false]; return this; }
  limit(n: number) { this.max = n; return this; }
  single() { this.one = 'single'; return this; }
  maybeSingle() { this.one = 'maybe'; return this; }
  private match(r: Row) { return this.filters.every(([k, v]) => r[k] === v); }
  private run(): { data: any; error: any } {
    const T = db[this.table];
    if (this.op === 'insert' || this.op === 'upsert') {
      const rows = (Array.isArray(this.payload) ? this.payload : [this.payload]).map((x: Row): Row => ({ id: uid(), created_at: now(), ...x }));
      const out: Row[] = [];
      for (const r of rows) {
        if (this.op === 'upsert') {
          const ex = this.table === 'app_settings' ? T.find((x) => x.key === r.key) : T.find((x) => x.id === r.id);
          if (ex) { if (this.table === 'app_settings' && !isAdmin()) return err('관리자만 할 수 있어요.'); Object.assign(ex, r); out.push(ex); continue; }
        }
        const e = beforeInsert(this.table, r);
        if (e === 'dup') return { data: null, error: { message: '이미 신청한 공고예요.', code: '23505' } };
        if (e) return err(e);
        T.push(r); out.push(r);
      }
      return this.finish(out);
    }
    let rows = T.filter((r) => visible(this.table, r) && this.match(r));
    if (this.op === 'update') {
      if (this.table === 'point_requests' && !isAdmin()) return { data: [], error: null };
      if (this.table === 'profiles' && !isAdmin()) rows = rows.filter((r) => r.id === me());
      if (this.table === 'campaigns' && !isAdmin()) rows = rows.filter((r) => r.owner_id === me() && isBiz());
      if (['app_settings', 'ads'].includes(this.table) && !isAdmin()) return { data: [], error: null };
      let fail: string | null = null;
      rows.forEach((r) => {
        const old = { ...r }; Object.assign(r, this.payload); afterUpdate(this.table, old, r);
        if (this.table === 'applications') { const e = transferReward(old, r); if (e) { Object.assign(r, old); fail = e; } }
        if (this.table === 'campaigns' && !isAdmin()) { const e = needCheck(r, false); if (e) { Object.assign(r, old); fail = e; } }
      });
      if (fail) return err(fail);
      return this.finish(rows);
    }
    if (this.op === 'delete') {
      if (this.table === 'applications' && !isAdmin()) rows = rows.filter((r) => r.user_id === me() && r.status === '접수');
      else if (this.table === 'campaigns' && !isAdmin()) rows = rows.filter((r) => r.owner_id === me() && isBiz() && !db.applications.some((a) => a.campaign_id === r.id));
      else if (['notices', 'inquiries', 'ads'].includes(this.table) && !isAdmin()) rows = [];
      db[this.table] = T.filter((r) => !rows.includes(r));
      return this.finish(rows);
    }
    if (this.sort) { const [k, asc] = this.sort; rows = [...rows].sort((a, b) => (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0) * (asc ? 1 : -1)); }
    if (this.max) rows = rows.slice(0, this.max);
    return this.finish(rows);
  }
  private finish(rows: Row[]) {
    const copy = rows.map((r) => ({ ...r }));
    if (this.one) return { data: copy[0] ?? null, error: this.one === 'single' && !copy.length ? { message: '없음' } : null };
    return { data: copy, error: null };
  }
  then<A, B>(ok?: (v: any) => A | PromiseLike<A>, no?: (e: any) => B | PromiseLike<B>) {
    return new Promise((r) => setTimeout(r, 120)).then(() => this.run()).then(ok, no);
  }
}

export const demoClient: any = {
  from: (t: string) => new Q(t),
  rpc: async (name: string, args?: any) => {
    if (name === 'pay_review_reward') {
      if (!isAdmin()) return err('관리자만 할 수 있어요.');
      const a = db.applications.find((x) => x.id === args?.app);
      const amt = Number(args?.amt) || 0;
      if (!a) return err('신청서를 찾을 수 없어요.');
      if (amt <= 0) return err('지급할 금액을 적어 주세요.');
      if (a.status !== '선정' || !a.review_url) return err('리뷰가 등록된 선정 신청만 지급할 수 있어요.');
      if (a.rewarded_at) return err('이미 보상을 지급했어요.');
      const c = db.campaigns.find((x) => x.id === a.campaign_id);
      db.points_ledger.push({ id: uid(), user_id: a.user_id, amount: amt, kind: '리뷰 보상', memo: `${c?.title ?? ''} 리뷰 보상`, request_id: null, created_at: now() });
      a.reward_amount = amt; a.rewarded_at = now();
      return { data: null, error: null };
    }
    if (name === 'campaign_counts') {
      const m: Record<string, number> = {};
      db.applications.forEach((a) => { m[a.campaign_id] = (m[a.campaign_id] ?? 0) + 1; });
      return { data: Object.entries(m).map(([campaign_id, n]) => ({ campaign_id, n })), error: null };
    }
    if (name === 'reviewer_review_counts') {
      const ids: string[] = args?.uids ?? [];
      return { data: ids.map((id) => ({ user_id: id, n: db.applications.filter((a) => a.user_id === id && a.review_url).length })), error: null };
    }
    if (name === 'my_leave_block') return { data: leaveBlock(me()), error: null };
    if (name === 'delete_my_account') {
      const id = me();
      const why = leaveBlock(id);
      if (why) return err(why);
      for (const t of ['applications', 'likes', 'points_ledger', 'point_requests']) db[t] = db[t].filter((r) => r.user_id !== id);
      return { data: null, error: null };
    }
    if (name === 'my_reserved') return { data: me() ? reserved(me()!) : 0, error: null };
    if (name === 'my_withdrawable') { const id = me()!; return { data: balanceOf(id) - pendOut(id) - lockedOf(id) - reserved(id), error: null }; }
    if (name === 'my_balance') return { data: db.points_ledger.filter((l) => l.user_id === me()).reduce((s, l) => s + l.amount, 0), error: null };
    return err('미리보기에서는 지원하지 않아요.');
  },
  auth: {
    getSession: async () => ({ data: { session } }),
    getUser: async () => ({ data: { user: session?.user ?? null } }),
    onAuthStateChange: (f: any) => { authListeners.add(f); return { data: { subscription: { unsubscribe: () => authListeners.delete(f) } } }; },
    signOut: async () => { demoSignOut(); return { error: null }; },
    startAutoRefresh() {}, stopAutoRefresh() {},
  },
  storage: {
    from: () => ({
      upload: async () => ({ data: null, error: null }),
      getPublicUrl: () => ({ data: { publicUrl: '' } }),
    }),
  },
};
