// 애플 로그인 연결 끊기 (Supabase Edge Function)
// 애플 로그인으로 가입한 회원이 탈퇴하면, 애플 쪽 로그인 연결(토큰)도 끊어야 합니다.
// 애플 안내: https://developer.apple.com/documentation/technotes/tn3194-handling-account-deletions-and-revoking-tokens-for-sign-in-with-apple
//
// POST /apple-revoke  { code }  : 앱이 탈퇴 직전에 애플에서 새로 받은 authorization code 를 보내면,
//   애플에서 토큰으로 바꾼 뒤 그 토큰을 취소합니다. code 자체가 애플 로그인을 한 본인임을 보여 줍니다.
//
// 필요한 비밀값 (Supabase > Edge Functions > Secrets) — 애플 개발자 계정 승인 후:
//   APPLE_TEAM_ID      : 애플 개발자 팀 ID (10자리)
//   APPLE_KEY_ID       : "Sign in with Apple" 키의 Key ID (10자리)
//   APPLE_PRIVATE_KEY  : 그 키 파일(.p8)의 내용 전체 (-----BEGIN PRIVATE KEY----- 부터 끝까지)
// APPLE_CLIENT_ID 는 앱 번들 ID(kr.co.jhgroup.reviewers)가 기본값입니다.

import { importPKCS8, SignJWT } from "npm:jose@5";

const CLIENT_ID = Deno.env.get("APPLE_CLIENT_ID") || "kr.co.jhgroup.reviewers";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

async function clientSecret() {
  const team = Deno.env.get("APPLE_TEAM_ID"), kid = Deno.env.get("APPLE_KEY_ID"), pem = Deno.env.get("APPLE_PRIVATE_KEY");
  if (!team || !kid || !pem) throw new Error("apple keys not set");
  const key = await importPKCS8(pem.replace(/\\n/g, "\n"), "ES256");
  return await new SignJWT({})
    .setProtectedHeader({ alg: "ES256", kid })
    .setIssuer(team).setSubject(CLIENT_ID).setAudience("https://appleid.apple.com")
    .setIssuedAt().setExpirationTime("5m")
    .sign(key);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  try {
    const { code } = await req.json();
    if (!code || typeof code !== "string") return json({ error: "code 가 없어요." }, 400);
    const secret = await clientSecret();
    const tok = await fetch("https://appleid.apple.com/auth/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: CLIENT_ID, client_secret: secret, code, grant_type: "authorization_code" }),
    });
    const t = await tok.json();
    const token = t.refresh_token ?? t.access_token;
    if (!tok.ok || !token) return json({ error: "애플 토큰을 받지 못했어요.", detail: t.error ?? tok.status }, 400);
    const rv = await fetch("https://appleid.apple.com/auth/revoke", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: CLIENT_ID, client_secret: secret, token,
        token_type_hint: t.refresh_token ? "refresh_token" : "access_token",
      }),
    });
    if (!rv.ok) return json({ error: "애플 연결을 끊지 못했어요.", detail: rv.status }, 400);
    return json({ ok: true });
  } catch (e) {
    return json({ error: String((e as Error)?.message ?? e) }, 500);
  }
});
