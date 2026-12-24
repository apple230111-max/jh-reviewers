import type { Application, Campaign } from './data';

export interface Ev { date: string; label: string; title: string; campaignId: string; color: 'gold' | 'red' | 'mute' }

/** 내 신청에서 달력 일정을 만듭니다. 선정되면 체험 마감·리뷰 마감이 자동으로 들어가요. */
export function scheduleFrom(myApps: Application[], campaigns: Campaign[]): Ev[] {
  const L: Ev[] = [];
  for (const a of myApps) {
    const c = campaigns.find((x) => x.id === a.campaign_id);
    if (!c) continue;
    if (a.status === '접수' && c.announce) L.push({ date: c.announce, label: '선정 발표', title: c.title, campaignId: c.id, color: 'mute' });
    if (a.status === '선정') {
      if (c.use_until) L.push({ date: c.use_until, label: c.kind === '배송형' ? '사용 마감' : c.kind === '기자단' ? '활동 마감' : '방문 마감', title: c.title, campaignId: c.id, color: 'gold' });
      if (c.review_due && !a.review_url) L.push({ date: c.review_due, label: '리뷰 마감', title: c.title, campaignId: c.id, color: 'red' });
      if (a.review_url && a.review_at) L.push({ date: a.review_at.slice(0, 10), label: '리뷰 등록 완료', title: c.title, campaignId: c.id, color: 'mute' });
    }
  }
  return L.sort((x, y) => x.date.localeCompare(y.date));
}
