import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Box, Btn, Empty, Muted } from '../../components/ui';
import { dday, ddText, localDate } from '../../lib/data';
import { scheduleFrom } from '../../lib/schedule';
import { useStore } from '../../lib/store';
import { useTheme } from '../../lib/theme';

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

export default function Calendar() {
  const t = useTheme();
  const ins = useSafeAreaInsets();
  const { session, myApps, campaigns } = useStore();
  const todayStr = localDate();
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [picked, setPicked] = useState(todayStr);
  const events = useMemo(() => scheduleFrom(myApps, campaigns), [myApps, campaigns]);
  const byDay = useMemo(() => { const m: Record<string, typeof events> = {}; events.forEach((e) => (m[e.date] ??= []).push(e)); return m; }, [events]);
  const color = (k: 'gold' | 'red' | 'mute') => (k === 'gold' ? t.gold : k === 'red' ? t.red : t.mute);

  if (!session) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: ins.top + 60, paddingHorizontal: 16 }}>
        <Empty text={'로그인하면 선정된 체험 일정을\n달력으로 볼 수 있어요.'} />
        <Btn title="로그인" onPress={() => router.push('/login')} />
      </View>
    );
  }

  const y = month.getFullYear(), m = month.getMonth();
  const first = new Date(y, m, 1).getDay();
  const days = new Date(y, m + 1, 0).getDate();
  const cells: (string | null)[] = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => localDate(new Date(y, m, i + 1)))];
  while (cells.length % 7) cells.push(null);
  const upcoming = events.filter((e) => e.date >= todayStr).slice(0, 10);
  const dayList = byDay[picked] ?? [];

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={{ paddingTop: ins.top + 16, paddingBottom: 40 }}>
      <Text style={{ fontSize: 26, fontWeight: '800', color: t.ink, marginHorizontal: 16 }}>내 일정</Text>
      <Text style={{ color: t.mute, marginTop: 4, marginHorizontal: 16 }}>선정되면 방문·사용 마감과 리뷰 마감이 자동으로 들어가요.</Text>

      <Box>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable onPress={() => setMonth(new Date(y, m - 1, 1))} hitSlop={10} style={{ padding: 8 }} accessibilityLabel="이전 달"><Ionicons name="chevron-back" size={22} color={t.ink} /></Pressable>
          <Text style={{ color: t.ink, fontSize: 18, fontWeight: '800' }}>{y}년 {m + 1}월</Text>
          <Pressable onPress={() => setMonth(new Date(y, m + 1, 1))} hitSlop={10} style={{ padding: 8 }} accessibilityLabel="다음 달"><Ionicons name="chevron-forward" size={22} color={t.ink} /></Pressable>
        </View>
        <View style={{ flexDirection: 'row', marginTop: 8 }}>
          {WEEK.map((w, i) => <Text key={w} style={{ flex: 1, textAlign: 'center', fontSize: 13, fontWeight: '700', color: i === 0 ? t.red : t.mute }}>{w}</Text>)}
        </View>
        {Array.from({ length: cells.length / 7 }, (_, r) => (
          <View key={r} style={{ flexDirection: 'row' }}>
            {cells.slice(r * 7, r * 7 + 7).map((d, i) => {
              if (!d) return <View key={i} style={{ flex: 1, height: 52 }} />;
              const ev = byDay[d] ?? [];
              const on = d === picked, isToday = d === todayStr;
              return (
                <Pressable key={d} onPress={() => setPicked(d)} style={{ flex: 1, height: 52, alignItems: 'center', paddingTop: 6 }} accessibilityLabel={`${Number(d.slice(8))}일${ev.length ? `, 일정 ${ev.length}개` : ''}`}>
                  <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? t.dark : isToday ? t.soft : 'transparent' }}>
                    <Text style={{ color: on ? t.darkInk : i === 0 ? t.red : t.ink, fontWeight: isToday || on ? '800' : '500' }}>{Number(d.slice(8))}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 3, marginTop: 3 }}>
                    {ev.slice(0, 3).map((e, k) => <View key={k} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: color(e.color) }} />)}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
        <View style={{ flexDirection: 'row', gap: 14, marginTop: 8, flexWrap: 'wrap' }}>
          {([['gold', '방문·사용 마감'], ['red', '리뷰 마감'], ['mute', '발표·완료']] as const).map(([k, l]) => (
            <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color(k) }} /><Muted>{l}</Muted></View>
          ))}
        </View>
      </Box>

      <Box title={`${Number(picked.slice(5, 7))}월 ${Number(picked.slice(8))}일`}>
        {dayList.length ? dayList.map((e, i) => (
          <Pressable key={i} onPress={() => router.push(`/campaign/${e.campaignId}`)} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: t.line }}>
            <Text style={{ color: color(e.color), fontWeight: '800' }}>{e.label}</Text>
            <Text style={{ color: t.ink }} numberOfLines={1}>{e.title}</Text>
          </Pressable>
        )) : <Muted>이 날은 일정이 없어요.</Muted>}
      </Box>

      <Box title="다가오는 일정">
        {upcoming.length ? upcoming.map((e, i) => (
          <Pressable key={i} onPress={() => { setPicked(e.date); const d = new Date(e.date + 'T00:00'); setMonth(new Date(d.getFullYear(), d.getMonth(), 1)); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: t.line }}>
            <Text style={{ width: 54, color: color(e.color), fontWeight: '800' }}>{ddText(dday(e.date))}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.ink, fontWeight: '700' }} numberOfLines={1}>{e.title}</Text>
              <Muted>{e.label} · {Number(e.date.slice(5, 7))}월 {Number(e.date.slice(8))}일</Muted>
            </View>
          </Pressable>
        )) : <Muted>다가오는 일정이 없어요. 선정되면 여기에 자동으로 들어가요.</Muted>}
      </Box>
    </ScrollView>
  );
}
