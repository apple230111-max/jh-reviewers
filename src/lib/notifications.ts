import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { dday, ddText } from './data';
import { useStore } from './store';

export interface Noti { key: string; title: string; body: string; campaignId?: string }
const KEY = 'jh-seen-notis';
let seenCache: string[] | null = null;
const listeners = new Set<(s: string[]) => void>();

export function useNotifications() {
  const { myApps, campaigns, notices, session, profile, ownCampaigns, bizApps } = useStore();
  const [seen, setSeen] = useState<string[]>(seenCache ?? []);
  useEffect(() => {
    if (seenCache == null) AsyncStorage.getItem(KEY).then((v) => { seenCache = v ? JSON.parse(v) : []; listeners.forEach((f) => f(seenCache!)); }).catch(() => {});
    listeners.add(setSeen);
    return () => { listeners.delete(setSeen); };
  }, []);

  const list = useMemo<Noti[]>(() => {
    if (!session) return [];
    const L: Noti[] = [];
    for (const a of myApps) {
      const c = campaigns.find((x) => x.id === a.campaign_id);
      const title = c?.title ?? '공고';
      if (a.status === '선정') L.push({ key: 'sel-' + a.id, title: '선정되었어요', body: `${title} 리뷰어로 선정되었어요. 일정을 확인해 주세요.`, campaignId: a.campaign_id });
      if (a.status === '미선정') L.push({ key: 'no-' + a.id, title: '아쉽게도 선정되지 않았어요', body: `${title}에 신청해 주셔서 감사해요. 다른 공고도 둘러보세요.`, campaignId: a.campaign_id });
      if (a.rewarded_at) L.push({ key: 'rw-' + a.id, title: '적립금이 들어왔어요', body: `${title} 선정 적립금 ${(a.reward_amount ?? 0).toLocaleString('ko-KR')}원`, campaignId: a.campaign_id });
      const n = dday(c?.review_due);
      if (a.status === '선정' && !a.review_url && n != null && n >= 0 && n <= 3) L.push({ key: `due-${a.id}-${n}`, title: `리뷰 마감 ${ddText(n)}`, body: `${title} 리뷰 마감이 다가왔어요. 글 주소를 등록해 주세요.`, campaignId: a.campaign_id });
    }
    for (const c of campaigns) {
      const age = (Date.now() - Date.parse(c.created_at)) / 864e5;
      if (age <= 3 && (dday(c.deadline) ?? -1) >= 0) L.push({ key: 'new-' + c.id, title: '새 공고', body: c.title, campaignId: c.id });
    }
    // 업체 회원 알림: 가입 승인, 공고 공개·반려
    if (profile?.biz_status === '승인') L.push({ key: 'biz-ok', title: '업체 회원으로 승인되었어요', body: '내 활동 탭에서 모집 공고를 올릴 수 있어요.' });
    if (profile?.biz_status === '거절') L.push({ key: 'biz-no', title: '업체 가입이 승인되지 않았어요', body: '더보기 > 업체 가입·입점 문의에서 다시 신청할 수 있어요.' });
    if (profile?.free_review === '완료') L.push({ key: 'free-done', title: '무료 리뷰 1건 진행 완료', body: '리뷰어스가 무료 1건을 진행했어요.' });
    for (const c of ownCampaigns) {
      const as = bizApps.filter((a) => a.campaign_id === c.id);
      if (as.length) L.push({ key: `apps-${c.id}-${as.length}`, title: `새 신청자 · 모두 ${as.length}명`, body: `${c.title} · 신청자 보기에서 선정해 주세요`, campaignId: c.id });
      for (const a of as) {
        if (a.review_url) L.push({ key: 'rv-' + a.id, title: '리뷰가 올라왔어요', body: `${c.title} · ${a.name}님`, campaignId: c.id });
        else if (a.status === '선정' && (dday(c.review_due) ?? 0) < 0) L.push({ key: 'late-' + a.id, title: '리뷰 마감이 지났어요', body: `${c.title} · ${a.name}님이 아직 리뷰를 올리지 않았어요. 선정을 취소하면 적립금이 돌아와요.`, campaignId: c.id });
      }
      if (c.review_status === '공개') L.push({ key: 'pub-' + c.id, title: '공고가 공개되었어요', body: c.title, campaignId: c.id });
      if (c.review_status === '반려') L.push({ key: `rej-${c.id}-${c.review_note ?? ''}`, title: '공고가 반려되었어요', body: c.review_note ? `${c.title} · 사유: ${c.review_note}` : c.title });
    }
    for (const n of notices.slice(0, 3)) L.push({ key: 'not-' + n.id, title: '공지', body: n.title });
    return L;
  }, [myApps, campaigns, notices, session, profile, ownCampaigns, bizApps]);

  const markAll = useCallback(() => {
    const next = [...new Set([...(seenCache ?? []), ...list.map((x) => x.key)])].slice(-500);
    seenCache = next;
    listeners.forEach((f) => f(next));
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  }, [list]);

  return { list, seen, unseen: list.filter((x) => !seen.includes(x.key)).length, markAll };
}
