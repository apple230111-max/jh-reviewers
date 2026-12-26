import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CampaignCard } from '../../components/CampaignCard';
import { Chip, Empty } from '../../components/ui';
import { AREAS, CATEGORIES, CHANNELS, Campaign, KINDS, dday } from '../../lib/data';
import { useNotifications } from '../../lib/notifications';
import { useStore } from '../../lib/store';
import { useTheme } from '../../lib/theme';

const SNS = 'SNS·숏폼';
const SNS_CHANNELS = ['인스타그램', '유튜브', '클립'];
/** 홈 서비스 카드: 그림, 이름, 짧은 설명, 누르면 할 일 */
const SERVICES = [
  { key: 'visit', img: require('../../../assets/services/visit.jpg'), title: '방문형 체험단', sub: '맛집·카페·뷰티·숙박' },
  { key: 'ship', img: require('../../../assets/services/ship.jpg'), title: '배송형 체험단', sub: '화장품·생활용품·식품' },
  { key: 'press', img: require('../../../assets/services/press.jpg'), title: '블로그 기자단', sub: '기업·매장·제품 홍보' },
  { key: 'sns', img: require('../../../assets/services/sns.jpg'), title: 'SNS·숏폼 체험단', sub: '인스타·릴스·유튜브' },
  { key: 'member', img: require('../../../assets/services/member.jpg'), title: '리뷰어 등급 혜택', sub: '등급 높으면 우선 선정' },
  { key: 'agency', img: require('../../../assets/services/agency.jpg'), title: '기업 광고대행', sub: '홍보·콘텐츠·캠페인' },
] as const;

const SORTS = [['due', '마감 임박순'], ['new', '최신순'], ['pop', '인기순'], ['val', '제공 금액순']] as const;

export default function Home() {
  const t = useTheme();
  const ins = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { campaigns, counts, notices, ads, profile, session, refresh, ready, error, isBusiness } = useStore();
  const { unseen } = useNotifications();
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<string>('전체');
  const [cat, setCat] = useState('전체');
  const [area, setArea] = useState('');
  const [chan, setChan] = useState('');
  const [sort, setSort] = useState<(typeof SORTS)[number][0]>('due');
  const [busy, setBusy] = useState(false);
  const cols = width >= 700 ? 3 : 2;
  const cardW = (Math.min(width, 900) - 32 - 12 * (cols - 1)) / cols;

  const list = useMemo(() => {
    const key: Record<string, (a: Campaign, b: Campaign) => number> = {
      due: (a, b) => a.deadline.localeCompare(b.deadline),
      new: (a, b) => b.created_at.localeCompare(a.created_at),
      pop: (a, b) => (counts[b.id] ?? 0) / b.slots - (counts[a.id] ?? 0) / a.slots,
      val: (a, b) => b.value - a.value,
    };
    const closed = (c: Campaign) => ((dday(c.deadline) ?? 0) < 0 ? 1 : 0);
    const qq = q.trim().toLowerCase();
    return campaigns
      .filter((c) => (kind === '전체' || c.kind === kind) && (cat === '전체' || c.category === cat) && (!area || c.area === area || c.area === '전국') && (!chan || (chan === SNS ? c.channels.some((x) => SNS_CHANNELS.includes(x)) : c.channels.includes(chan))) && (!qq || [c.title, c.brand, c.region, c.reward, c.area].join(' ').toLowerCase().includes(qq)))
      .sort((a, b) => closed(a) - closed(b) || key[sort](a, b));
  }, [campaigns, counts, q, kind, cat, area, chan, sort]);

  const hot = campaigns.filter((c) => { const n = dday(c.deadline); return n != null && n >= 0 && n <= 3; });
  const banners = notices.filter((n) => n.banner);
  const liveAds = ads.filter((a) => a.active);
  const cycle = <T,>(arr: readonly T[], v: T) => arr[(arr.indexOf(v) + 1) % arr.length];
  const svcW = (Math.min(width, 900) - 32 - 10 * 2) / 3;
  const openService = (key: string) => {
    if (key === 'visit') { setKind('방문형'); setChan(''); }
    else if (key === 'ship') { setKind('배송형'); setChan(''); }
    else if (key === 'press') { setKind('기자단'); setChan(''); }
    else if (key === 'sns') { setKind('전체'); setChan(SNS); }
    else if (key === 'member') router.push('/grades');
    else router.push({ pathname: '/inquiry', params: { kind: '광고대행' } });
  };

  const header = (
    <View>
      <View style={[st.top, { paddingTop: ins.top + 12 }]}>
        <View style={st.brandRow}>
          <View style={st.brand}>
            <View style={st.logo}><Text style={st.logoText}>JH</Text></View>
            <Text style={st.brandText} numberOfLines={1}>제이에이치 리뷰어스</Text>
          </View>
          {session ? (
            <Pressable onPress={() => router.push('/notifications')} style={st.bell} accessibilityLabel="알림">
              <Ionicons name="notifications-outline" size={24} color="#1a1408" />
              {unseen > 0 ? <Text style={st.bellN}>{unseen > 9 ? '9+' : unseen}</Text> : null}
            </Pressable>
          ) : (
            <View style={st.authRow}>
              <Pressable onPress={() => router.push('/login')} style={st.loginBtn} accessibilityRole="button" accessibilityLabel="로그인">
                <Text style={st.loginText}>로그인</Text>
              </Pressable>
              <Pressable onPress={() => router.push({ pathname: '/login', params: { mode: 'signup' } })} style={st.signupBtn} accessibilityRole="button" accessibilityLabel="회원가입">
                <Text style={st.signupText}>회원가입</Text>
              </Pressable>
            </View>
          )}
        </View>
        <Text style={st.hero}>{session && isBusiness ? `${profile?.biz_name || profile?.name || '사장'}님,\n좋은 리뷰어를 만나 보세요` : session ? `${profile?.name || '리뷰어'}님,\n오늘은 어떤 체험을 해 볼까요?` : '써보고 기록하는 리뷰어를\n찾고 있어요'}</Text>
        <View style={st.search}>
          <Ionicons name="search" size={20} color="#6b604a" />
          <TextInput value={q} onChangeText={setQ} placeholder="지역, 업체, 제품 이름으로 찾기" placeholderTextColor="#8a7f68" style={st.searchInput} returnKeyType="search" />
        </View>
      </View>
      <View style={[st.seg, { backgroundColor: t.card, borderColor: t.line }]}>
        {['전체', ...KINDS].map((k) => (
          <Pressable key={k} onPress={() => setKind(k)} style={[st.segBtn, kind === k && { borderBottomColor: t.yel }]} accessibilityState={{ selected: kind === k }}>
            <Text style={{ color: kind === k ? t.ink : t.mute, fontWeight: '700', fontSize: 15 }}>{k}</Text>
          </Pressable>
        ))}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.hscroll}>
        <Chip label={area || '모든 지역'} on={!!area} onPress={() => setArea(cycle(['', ...AREAS], area))} />
        <Chip label={chan || '모든 채널'} on={!!chan} onPress={() => setChan(cycle(['', ...CHANNELS], chan))} />
        <Chip label={SORTS.find((x) => x[0] === sort)![1]} onPress={() => setSort(cycle(SORTS.map((x) => x[0]), sort))} />
      </ScrollView>
      {banners.length || liveAds.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}>
          {liveAds.map((a) => (
            <Pressable key={a.id} onPress={() => (/^https:\/\//.test(a.link_url) ? Linking.openURL(a.link_url) : null)} disabled={!a.link_url}
              style={[st.ad, { width: width - 48 }]} accessibilityRole={a.link_url ? 'link' : 'image'} accessibilityLabel={`광고 ${a.title}`}>
              <Image source={{ uri: a.image_url }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
              <Text style={st.adTag}>광고</Text>
            </Pressable>
          ))}
          {banners.map((b) => (
            <Pressable key={b.id} onPress={() => router.push('/notices')} style={[st.banner, { width: width - 48 }, liveAds.length ? { height: (width - 48) / 3 } : null]}>
              <Text style={{ color: '#f3d27a', fontWeight: '700', fontSize: 16 }} numberOfLines={1}>{b.title}</Text>
              <Text style={{ color: '#d9cfb8', fontSize: 13, marginTop: 2 }} numberOfLines={1}>{b.body.split('\n')[0]}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
      <View style={st.svcGrid}>
        {SERVICES.map((v) => {
          const on = (v.key === 'visit' && kind === '방문형') || (v.key === 'ship' && kind === '배송형') || (v.key === 'press' && kind === '기자단') || (v.key === 'sns' && chan === SNS);
          return (
            <Pressable key={v.key} onPress={() => openService(v.key)} style={{ width: svcW }} accessibilityRole="button" accessibilityLabel={`${v.title}, ${v.sub}`} accessibilityState={{ selected: on }}>
              <Image source={v.img} style={[st.svcImg, { height: svcW * 0.62 }, on && { borderColor: t.yel, borderWidth: 2 }]} contentFit="cover" />
              <Text style={{ color: t.ink, fontWeight: '700', fontSize: 13, marginTop: 6 }} numberOfLines={1}>{v.title}</Text>
              <Text style={{ color: t.mute, fontSize: 11, marginTop: 1 }} numberOfLines={1}>{v.sub}</Text>
            </Pressable>
          );
        })}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.hscroll}>
        {['전체', ...Object.keys(CATEGORIES)].map((c) => <Chip key={c} label={c} on={cat === c} onPress={() => setCat(c)} />)}
      </ScrollView>
      {hot.length && !q ? (
        <View>
          <View style={st.sect}><Text style={[st.sectTitle, { color: t.ink }]}>오늘 놓치면 안 될 공고</Text><Text style={{ color: t.mute, fontSize: 13 }}>마감 3일 이내</Text></View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12, paddingTop: 12 }}>
            {hot.map((c) => <CampaignCard key={c.id} c={c} width={cardW * 0.92} />)}
          </ScrollView>
        </View>
      ) : null}
      <View style={st.sect}><Text style={[st.sectTitle, { color: t.ink }]}>{kind === '전체' ? '전체 공고' : `${kind} 공고`}</Text><Text style={{ color: t.mute, fontSize: 13 }}>{list.length}개</Text></View>
    </View>
  );

  return (
    <FlatList
      style={{ backgroundColor: t.bg }}
      data={list}
      key={cols}
      numColumns={cols}
      keyExtractor={(c) => c.id}
      ListHeaderComponent={header}
      columnWrapperStyle={{ paddingHorizontal: 16, gap: 12 }}
      contentContainerStyle={{ paddingBottom: 32, rowGap: 18 }}
      renderItem={({ item }) => <CampaignCard c={item} width={cardW} />}
      ListEmptyComponent={<Empty text={!ready ? '불러오는 중…' : error ? `공고를 불러오지 못했어요.\n${error}` : '조건에 맞는 공고가 없어요.'} />}
      refreshControl={<RefreshControl refreshing={busy} onRefresh={async () => { setBusy(true); await refresh(); setBusy(false); }} />}
    />
  );
}

const st = StyleSheet.create({
  svcGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, rowGap: 14, paddingHorizontal: 16, paddingTop: 16, maxWidth: 900 },
  svcImg: { width: '100%', borderRadius: 12, borderWidth: 0, borderColor: 'transparent' },
  top: { backgroundColor: '#d9aa3a', paddingHorizontal: 16, paddingBottom: 18 },
  brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1, marginRight: 8 },
  logo: { width: 34, height: 34, borderRadius: 10, backgroundColor: '#1a1408', alignItems: 'center', justifyContent: 'center' },
  logoText: { color: '#e9c25a', fontWeight: '900', fontSize: 15 },
  brandText: { color: '#1a1408', fontWeight: '800', fontSize: 17, flexShrink: 1 },
  authRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  loginBtn: { borderWidth: 1.5, borderColor: '#1a1408', borderRadius: 20, paddingHorizontal: 11, minHeight: 40, justifyContent: 'center' },
  loginText: { color: '#1a1408', fontWeight: '800', fontSize: 14 },
  signupBtn: { backgroundColor: '#1a1408', borderRadius: 20, paddingHorizontal: 11, minHeight: 40, justifyContent: 'center' },
  signupText: { color: '#e9c25a', fontWeight: '800', fontSize: 14 },
  bell: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  bellN: { position: 'absolute', top: 4, right: 2, backgroundColor: '#d9403f', color: '#fff', fontSize: 11, fontWeight: '700', borderRadius: 9, minWidth: 18, textAlign: 'center', overflow: 'hidden', paddingHorizontal: 4 },
  hero: { color: '#1a1408', fontSize: 25, fontWeight: '800', lineHeight: 32, marginTop: 14, marginBottom: 12 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 12 },
  searchInput: { flex: 1, minHeight: 46, fontSize: 16, color: '#1a1408' },
  seg: { flexDirection: 'row', borderBottomWidth: 1 },
  segBtn: { flex: 1, alignItems: 'center', paddingVertical: 12, minHeight: 48, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  hscroll: { paddingHorizontal: 16, paddingVertical: 12 },
  ad: { aspectRatio: 3, borderRadius: 14, overflow: 'hidden', backgroundColor: '#e9e1cf' },
  adTag: { position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(0,0,0,0.55)', color: '#fff', fontSize: 11, fontWeight: '700', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  banner: { backgroundColor: '#1a1408', borderRadius: 14, padding: 16, minHeight: 72, justifyContent: 'center' },
  sect: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingHorizontal: 16, paddingTop: 18 },
  sectTitle: { fontSize: 19, fontWeight: '700' },
});
