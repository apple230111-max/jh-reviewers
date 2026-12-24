import base64, re, glob, sys
root = sys.argv[1]; out = sys.argv[2]
js = open(glob.glob(root + '/_expo/static/js/web/entry-*.js')[0], encoding='utf-8').read()
def data(path):
    b = open(root + path, 'rb').read()
    mime = 'font/ttf' if path.endswith('.ttf') else 'image/png'
    return 'data:%s;base64,%s' % (mime, base64.b64encode(b).decode())
def rep(m):
    p = m.group(1)
    if p.endswith('.ttf') and 'Ionicons' not in p: return '""'
    return '"' + data(p) + '"'
js = re.sub(r'"(/assets/[^"]+)"', rep, js)
js = js.replace('</script', '<\\/script')
html = f'''<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>리뷰어스 앱 미리보기</title>
<meta name="claude:search" content="제이에이치 리뷰어스 모바일 앱을 예시 데이터로 눌러 볼 수 있는 미리보기. 체험단·기자단 공고를 보고 신청하고 취소하며, 적립금 충전과 출금, 관리자 화면까지 리뷰어·업체·관리자 계정을 바꿔 가며 확인한다. 금색과 검정의 휴대폰 앱 화면.">
<style>
html,body{{height:100%;margin:0;background:#2a2418}}
body{{overflow:hidden;display:flex;justify-content:center}}
#root{{display:flex;height:100%;flex:1;max-width:480px;background:#fff;box-shadow:0 0 40px rgba(0,0,0,.35)}}
#boot{{margin:auto;color:#e9c25a;font:16px system-ui,sans-serif}}
</style>
<script>try{{history.replaceState(null,'','/')}}catch(e){{}}</script>
</head>
<body>
<div id="root"><div id="boot">앱 화면을 불러오는 중이에요…</div></div>
<script>{js}</script>
</body>
</html>'''
open(out, 'w', encoding='utf-8').write(html)
print(len(html))
