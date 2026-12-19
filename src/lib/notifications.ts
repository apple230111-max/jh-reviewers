import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { dday, ddText } from './data';
import { useStore } from './store';

export interface Noti { key: string; title: string; body: string; campaignId?: string }
const KEY = 'jh-seen-notis';
let seenCache: string[] | null = null;
const listeners = new Set<(s: string[]) => void>();

export function useNotifications() {
  const { myApps, campaigns, notices, session } = useStore();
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
      const n = dday(c?.review_due);
      if (a.status === '선정' && !a.review_url && n != null && n >= 0 && n <= 3) L.push({ key: `due-${a.id}-${n}`, title: `리뷰 마감 ${ddText(n)}`, body: `${title} 리뷰 마감이 다가왔어요. 글 주소를 등록해 주세요.`, campaignId: a.campaign_id });
    }
    for (const c of campaigns) {
      const age = (Date.now() - Date.parse(c.created_at)) / 864e5;
      if (age <= 3 && (dday(c.deadline) ?? -1) >= 0) L.push({ key: 'new-' + c.id, title: '새 공고', body: c.title, campaignId: c.id });
    }
    for (const n of notices.slice(0, 3)) L.push({ key: 'not-' + n.id, title: '공지', body: n.title });
    return L;
  }, [myApps, campaigns, notices, session]);

  const markAll = useCallback(() => {
    const next = [...new Set([...(seenCache ?? []), ...list.map((x) => x.key)])].slice(-500);
    seenCache = next;
    listeners.forEach((f) => f(next));
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  }, [list]);

  return { list, seen, unseen: list.filter((x) => !seen.includes(x.key)).length, markAll };
}
