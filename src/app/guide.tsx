import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Box } from '../components/ui';
import { GUIDE } from '../lib/data';
import { useTheme } from '../lib/theme';

export default function Guide() {
  const t = useTheme();
  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={{ paddingBottom: 32 }}>
      <Box title="선정 후 이렇게 진행해요">
        {GUIDE.map((g, i) => (
          <View key={g} style={{ flexDirection: 'row', gap: 12, paddingVertical: 8, alignItems: 'center' }}>
            <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: t.yel, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontWeight: '800', color: '#1a1408' }}>{i + 1}</Text></View>
            <Text style={{ flex: 1, color: t.ink, fontSize: 15 }}>{g}</Text>
          </View>
        ))}
      </Box>
      <Box title="꼭 지켜 주세요">
        <Text style={{ color: t.ink, fontSize: 15, lineHeight: 24 }}>
          {'글 상단이나 하단에 "업체로부터 제품(서비스)을 제공받아 작성한 후기입니다" 같은 문구를 넣어 주세요.\n공고에 적힌 필수 키워드와 사진 수, 글자 수를 지켜 주세요.\n리뷰 마감일까지 글을 올리고 앱에 글 주소를 등록해 주세요.\n등록한 글은 최소 6개월 동안 유지해 주세요.'}
        </Text>
      </Box>
    </ScrollView>
  );
}
