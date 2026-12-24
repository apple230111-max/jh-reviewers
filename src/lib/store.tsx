import type { Session } from '@supabase/supabase-js';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Ad, Application, Campaign, Notice, Profile } from './data';
import { supabase } from './supabase';

interface Store {
  ready: boolean;
  session: Session | null;
  profile: Profile | null;
  isAdmin: boolean;
  /** 관리자가 승인한 업체 회원 */
  isBusiness: boolean;
  /** 내가 올린 공고 (업체), 검토 중인 공고 (관리자) */
  ownCampaigns: Campaign[];
  /** 업체: 내 공고에 들어온 신청 (정보 제공 동의한 것만) */
  bizApps: Application[];
  pendingCampaigns: Campaign[];
  campaigns: Campaign[];
  counts: Record<string, number>;
  myApps: Application[];
  likes: Set<string>;
  notices: Notice[];
  /** 홈 배너 광고 (관리자에게는 숨긴 광고도 옴) */
  ads: Ad[];
  error: string | null;
  refresh: () => Promise<void>;
  toggleLike: (id: string) => Promise<void>;
  saveProfile: (p: Partial<Profile>) => Promise<void>;
}

const Ctx = createContext<Store | null>(null);
export const useStore = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider missing');
  return s;
};

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [allCampaigns, setCampaigns] = useState<Campaign[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [allApps, setAllApps] = useState<Application[]>([]);
  const [myApps, setMyApps] = useState<Application[]>([]);
  const [likes, setLikes] = useState<Set<string>>(new Set());
  const [notices, setNotices] = useState<Notice[]>([]);
  const [ads, setAds] = useState<Ad[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const uid = session?.user.id;
  // 홈에는 공개된 공고만. 업체는 자기 공고를, 관리자는 검토 중인 공고를 따로 봅니다.
  const campaigns = useMemo(() => allCampaigns.filter((c) => (c.review_status ?? '공개') === '공개'), [allCampaigns]);
  const ownCampaigns = useMemo(() => allCampaigns.filter((c) => uid && c.owner_id === uid), [allCampaigns, uid]);
  const bizApps = useMemo(() => allApps.filter((a) => ownCampaigns.some((c) => c.id === a.campaign_id)), [allApps, ownCampaigns]);
  const pendingCampaigns = useMemo(() => allCampaigns.filter((c) => c.review_status === '검토중'), [allCampaigns]);

  const refresh = useCallback(async () => {
    try {
      const [c, n, k, ad] = await Promise.all([
        supabase.from('campaigns').select('*').order('deadline'),
        supabase.from('notices').select('*').order('created_at', { ascending: false }),
        supabase.rpc('campaign_counts'),
        supabase.from('ads').select('*').order('created_at', { ascending: false }),
      ]);
      setAds((ad.data as Ad[]) ?? []);
      if (c.error) throw c.error;
      setCampaigns((c.data as Campaign[]) ?? []);
      setNotices((n.data as Notice[]) ?? []);
      setCounts(Object.fromEntries(((k.data as { campaign_id: string; n: number }[]) ?? []).map((r) => [r.campaign_id, Number(r.n)])));
      if (uid) {
        const [p, a, l] = await Promise.all([
          supabase.from('profiles').select('*').eq('id', uid).maybeSingle(),
          supabase.from('applications').select('*').order('created_at', { ascending: false }),
          supabase.from('likes').select('campaign_id').eq('user_id', uid),
        ]);
        setProfile((p.data as Profile) ?? null);
        const all = (a.data as Application[]) ?? [];
        setMyApps(all.filter((x) => x.user_id === uid));
        setAllApps(all.filter((x) => x.user_id !== uid));
        setLikes(new Set(((l.data as { campaign_id: string }[]) ?? []).map((r) => r.campaign_id)));
      } else {
        setProfile(null);
        setMyApps([]);
        setAllApps([]);
        setLikes(new Set());
      }
      setError(null);
    } catch (e: any) {
      setError(e?.message ?? '불러오지 못했어요.');
    } finally {
      setReady(true);
    }
  }, [uid]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const toggleLike = useCallback(
    async (id: string) => {
      if (!uid) throw new Error('로그인이 필요해요.');
      const has = likes.has(id);
      const next = new Set(likes);
      has ? next.delete(id) : next.add(id);
      setLikes(next);
      const r = has
        ? await supabase.from('likes').delete().eq('user_id', uid).eq('campaign_id', id)
        : await supabase.from('likes').insert({ user_id: uid, campaign_id: id });
      if (r.error) {
        setLikes(likes);
        throw r.error;
      }
    },
    [uid, likes],
  );

  const saveProfile = useCallback(
    async (p: Partial<Profile>) => {
      if (!uid) throw new Error('로그인이 필요해요.');
      const { is_admin: _ignored, id: _id, ...rest } = p;
      const { data, error: e } = await supabase.from('profiles').upsert({ id: uid, ...rest }).select().single();
      if (e) throw e;
      setProfile(data as Profile);
    },
    [uid],
  );

  const value = useMemo<Store>(
    () => ({ ready, session, profile, isAdmin: !!profile?.is_admin, isBusiness: profile?.biz_status === '승인', campaigns, ownCampaigns, bizApps, pendingCampaigns, counts, myApps, likes, notices, ads, error, refresh, toggleLike, saveProfile }),
    [ready, session, profile, campaigns, ownCampaigns, bizApps, pendingCampaigns, counts, myApps, likes, notices, ads, error, refresh, toggleLike, saveProfile],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
