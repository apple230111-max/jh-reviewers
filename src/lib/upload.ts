import { supabase } from './supabase';

const MAX = 10 * 1024 * 1024; // 서버 설정과 같은 10MB

/** 공고·광고 사진 올리기. 너무 크거나 사진이 아니면 한국어로 알려 줍니다. 올린 사진의 공개 주소를 돌려줍니다. */
export async function uploadImage(path: string, img: { uri: string; mimeType?: string | null }) {
  const buf = await (await fetch(img.uri)).arrayBuffer();
  if (buf.byteLength > MAX) throw new Error('사진이 너무 커요. 한 장에 10MB까지 올릴 수 있어요.');
  const up = await supabase.storage.from('campaign-images').upload(path, buf, { contentType: img.mimeType ?? 'image/jpeg' });
  if (up.error) {
    const m = `${up.error.message ?? ''} ${(up.error as { statusCode?: string }).statusCode ?? ''}`.toLowerCase();
    if (/size|exceed|too large|413/.test(m)) throw new Error('사진이 너무 커요. 한 장에 10MB까지 올릴 수 있어요.');
    if (/mime|type|415/.test(m)) throw new Error('사진 파일(JPG, PNG 등)만 올릴 수 있어요.');
    throw up.error;
  }
  return supabase.storage.from('campaign-images').getPublicUrl(path).data.publicUrl;
}
