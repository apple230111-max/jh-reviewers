// 네이버 로그인 연결 (Supabase Edge Function)
// 네이버는 Supabase 기본 로그인 목록에 없어서, 이 함수가 네이버 로그인 결과를 받아
// Supabase 회원으로 바꿔 줍니다.
//
// 1) GET  /naver-auth/callback : 네이버가 로그인 후 돌려보내는 주소. 앱(jhreviewers://naver)으로 다시 넘겨 줍니다.
// 2) POST /naver-auth          : 앱이 받은 code 를 보내면, 네이버 회원 정보를 확인하고 로그인용 토큰을 돌려줍니다.
//
// 필요한 비밀값 (Supabase > Edge Functions > Secrets):
//   NAVER_CLIENT_ID, NAVER_CLIENT_SECRET
// (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY 는 Supabase 가 자동으로 넣어 줍니다.)

import { createClient } from "npm:@supabase/supabase-js@2";

const APP_REDIRECT = "jhreviewers://naver";
// Client ID 는 공개값이라 기본값으로 넣어 둡니다. 비밀값(NAVER_CLIENT_SECRET)만 Secrets 에 넣으면 됩니다.
const NAVER_CLIENT_ID = Deno.env.get("NAVER_CLIENT_ID") || "r45ntoqnPowLLKVgw6jU";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  const url = new URL(req.url);
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  if (req.method === "GET" && url.pathname.endsWith("/callback")) {
    const back = new URL(APP_REDIRECT);
    for (const k of ["code", "state", "error", "error_description"]) {
      const v = url.searchParams.get(k);
      if (v) back.searchParams.set(k, v);
    }
    return Response.redirect(back.toString(), 302);
  }

  if (req.method !== "POST") return new Response("Not found", { status: 404, headers: cors });

  try {
    const { code, state } = await req.json();
    if (!code || !state) return json({ error: "code 와 state 가 필요해요." }, 400);

    const tokenRes = await fetch(
      "https://nid.naver.com/oauth2.0/token?" +
        new URLSearchParams({
          grant_type: "authorization_code",
          client_id: NAVER_CLIENT_ID,
          client_secret: Deno.env.get("NAVER_CLIENT_SECRET")!,
          code,
          state,
        }),
    );
    const token = await tokenRes.json();
    if (!token.access_token) {
      console.error("naver token error", token.error, token.error_description, {
        hasIdSecret: !!Deno.env.get("NAVER_CLIENT_ID"),
        hasSecret: !!Deno.env.get("NAVER_CLIENT_SECRET"),
      });
      return json({ error: `네이버 로그인에 실패했어요. (${token.error ?? "unknown"})` }, 401);
    }

    const meRes = await fetch("https://openapi.naver.com/v1/nid/me", {
      headers: { Authorization: `Bearer ${token.access_token}` },
    });
    const me = (await meRes.json()).response;
    if (!me?.id) return json({ error: "네이버 회원 정보를 받지 못했어요." }, 401);

    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false },
    });

    // 네이버 회원마다 고정된 내부용 이메일을 씁니다 (다른 로그인과 섞이지 않게).
    const email = `naver_${me.id}@naver.jhreviewers.app`;
    const meta = { name: me.name || me.nickname || "", provider: "naver" };
    const created = await admin.auth.admin.createUser({ email, email_confirm: true, user_metadata: meta });
    if (created.error && !/already/i.test(created.error.message)) throw created.error;

    const link = await admin.auth.admin.generateLink({ type: "magiclink", email });
    if (link.error) throw link.error;
    return json({ token_hash: link.data.properties.hashed_token });
  } catch (e) {
    return json({ error: String((e as Error).message || e) }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
}
