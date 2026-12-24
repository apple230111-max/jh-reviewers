import { Alert } from 'react-native';
import { supabase } from './supabase';

/** 선정 전(접수 상태)인 내 신청을 취소합니다. 확인 창을 띄우고, 취소되면 done()을 부릅니다. */
export function confirmCancel(appId: string, title: string, done: () => void) {
  Alert.alert('신청을 취소할까요?', `${title} 신청을 취소해요. 마감 전이면 다시 신청할 수 있어요.`, [
    { text: '아니요', style: 'cancel' },
    {
      text: '신청 취소', style: 'destructive', onPress: async () => {
        const { data, error } = await supabase.from('applications').delete().eq('id', appId).eq('status', '접수').select('id');
        if (error || !data?.length) return Alert.alert('취소하지 못했어요', '이미 선정 결과가 나온 신청은 취소할 수 없어요. 문의는 더보기 탭에서 해 주세요.');
        done();
        Alert.alert('신청을 취소했어요');
      },
    },
  ]);
}
