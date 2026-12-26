import { useEffect, useState } from 'react';
import { supabase } from './supabase';

/** 리뷰어별 완료한 리뷰 수 (신청자 카드의 등급 표시용). 여러 카드의 요청을 한 번에 묶어 서버에 물어봅니다. */
const cache = new Map<string, number>();
let queue = new Set<string>();
let waiters: (() => void)[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;

function flush() {
  const ids = [...queue];
  const done = waiters;
  queue = new Set(); waiters = []; timer = null;
  supabase.rpc('reviewer_review_counts', { uids: ids }).then(({ data }: { data: { user_id: string; n: number }[] | null }) => {
    ids.forEach((id) => cache.set(id, 0));
    (data ?? []).forEach((r) => cache.set(r.user_id, r.n));
    done.forEach((f) => f());
  });
}

function request(id: string) {
  return new Promise<void>((resolve) => {
    queue.add(id); waiters.push(resolve);
    if (!timer) timer = setTimeout(flush, 30);
  });
}

export function useReviewCount(userId: string): number | undefined {
  const [n, setN] = useState<number | undefined>(cache.get(userId));
  useEffect(() => {
    if (cache.has(userId)) return;
    let alive = true;
    request(userId).then(() => { if (alive) setN(cache.get(userId)); });
    return () => { alive = false; };
  }, [userId]);
  return n;
}
