# Flat illustrations for home service cards (300x200 SVG -> PNG 600x400 via Chromium)
W,H=300,200
def svg(bg, body): return f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{bg[0]}"/><stop offset="1" stop-color="{bg[1]}"/></linearGradient></defs><rect width="{W}" height="{H}" fill="url(#g)"/>{body}</svg>'
S={}
# 1 방문형: table with dishes + phone taking photo
S['visit']=svg(('#ffe3c2','#f7b77a'), '''
<rect x="0" y="140" width="300" height="60" fill="#8a5a33"/><rect x="0" y="136" width="300" height="8" fill="#a8703f"/>
<ellipse cx="80" cy="150" rx="42" ry="12" fill="#fff"/><ellipse cx="80" cy="146" rx="30" ry="8" fill="#e85d3a"/><circle cx="72" cy="144" r="4" fill="#ffd166"/><circle cx="88" cy="146" r="3" fill="#6bbf59"/>
<ellipse cx="220" cy="152" rx="34" ry="10" fill="#fff"/><ellipse cx="220" cy="149" rx="24" ry="6" fill="#c9771f"/>
<rect x="140" y="128" width="26" height="22" rx="4" fill="#fff"/><rect x="144" y="122" width="18" height="8" rx="2" fill="#6b4a2b"/>
<g transform="rotate(-8 150 80)"><rect x="112" y="30" width="76" height="110" rx="12" fill="#1f1a14"/><rect x="118" y="40" width="64" height="86" rx="6" fill="#ffcf99"/>
<ellipse cx="150" cy="96" rx="24" ry="8" fill="#fff"/><ellipse cx="150" cy="93" rx="17" ry="5" fill="#e85d3a"/><circle cx="150" cy="132" r="4" fill="#4a4136"/></g>
<circle cx="150" cy="62" r="7" fill="#fff" opacity=".85" transform="rotate(-8 150 80)"/>''')
# 2 배송형: open box with cosmetics
S['ship']=svg(('#fde2ec','#f4a9c4'), '''
<path d="M70 110 L150 92 L230 110 L230 175 L150 190 L70 175 Z" fill="#c99a63"/><path d="M150 92 L150 190" stroke="#a87b46" stroke-width="2"/>
<path d="M70 110 L40 88 L118 72 L150 92 Z" fill="#dcb07a"/><path d="M230 110 L260 88 L182 72 L150 92 Z" fill="#dcb07a"/>
<rect x="100" y="52" width="26" height="60" rx="5" fill="#fff"/><rect x="104" y="44" width="18" height="12" rx="3" fill="#d9578f"/>
<rect x="134" y="40" width="22" height="72" rx="6" fill="#f7f1ea"/><rect x="139" y="30" width="12" height="14" rx="2" fill="#b04f6b"/>
<rect x="164" y="64" width="34" height="48" rx="8" fill="#fff"/><rect x="168" y="56" width="26" height="10" rx="3" fill="#e2b54a"/>
<path d="M240 40 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4z" fill="#fff"/><path d="M60 46 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" fill="#fff" opacity=".8"/>''')
# 3 블로그 기자단: laptop with article + pen
S['press']=svg(('#e3ecf7','#a9c3e4'), '''
<rect x="0" y="160" width="300" height="40" fill="#dfe6ee"/>
<rect x="66" y="48" width="168" height="104" rx="8" fill="#2c3440"/><rect x="74" y="56" width="152" height="88" rx="3" fill="#fff"/>
<rect x="84" y="66" width="60" height="40" rx="3" fill="#a9c3e4"/><circle cx="100" cy="80" r="6" fill="#ffd166"/><path d="M86 104 L104 88 L118 98 L130 86 L142 104Z" fill="#4a6fa5"/>
<rect x="152" y="68" width="62" height="6" rx="3" fill="#4a6fa5"/><rect x="152" y="80" width="56" height="4" rx="2" fill="#c7d2df"/><rect x="152" y="89" width="60" height="4" rx="2" fill="#c7d2df"/><rect x="152" y="98" width="44" height="4" rx="2" fill="#c7d2df"/>
<rect x="84" y="114" width="130" height="4" rx="2" fill="#c7d2df"/><rect x="84" y="123" width="118" height="4" rx="2" fill="#c7d2df"/><rect x="84" y="132" width="96" height="4" rx="2" fill="#c7d2df"/>
<path d="M50 156 L250 156 L262 168 L38 168 Z" fill="#9aa6b5"/>
<g transform="rotate(35 250 120)"><rect x="244" y="70" width="10" height="70" rx="3" fill="#e2b54a"/><path d="M244 140 L249 152 L254 140Z" fill="#2c3440"/></g>''')
# 4 SNS·숏폼: phone on tripod with play + hearts
S['sns']=svg(('#ece3fb','#b9a3ec'), '''
<rect x="146" y="150" width="8" height="40" fill="#3a3346"/><path d="M150 186 L120 200 M150 186 L180 200" stroke="#3a3346" stroke-width="6"/>
<rect x="114" y="28" width="72" height="126" rx="12" fill="#1f1a2a"/><rect x="120" y="38" width="60" height="106" rx="6" fill="#7a5fc0"/>
<circle cx="150" cy="78" r="14" fill="#ffd7b8"/><path d="M130 120 Q150 92 170 120 L170 144 L130 144Z" fill="#fff"/>
<path d="M144 70 q6 -10 12 0" stroke="#3a2a1a" stroke-width="3" fill="none"/>
<circle cx="150" cy="138" r="5" fill="#ff4d6d"/>
<path d="M214 70 c-6 -10 -20 -4 -14 8 l14 12 14 -12 c6 -12 -8 -18 -14 -8z" fill="#ff4d6d"/>
<path d="M238 110 c-4 -7 -14 -3 -10 6 l10 8 10 -8 c4 -9 -6 -13 -10 -6z" fill="#ff8fa3"/>
<circle cx="74" cy="80" r="22" fill="#fff"/><path d="M68 70 L84 80 L68 90Z" fill="#7a5fc0"/>
<rect x="52" y="120" width="44" height="8" rx="4" fill="#fff" opacity=".8"/><rect x="58" y="134" width="32" height="8" rx="4" fill="#fff" opacity=".6"/>''')
# 5 제휴 멤버십: membership card + QR + badge
S['member']=svg(('#fff1c9','#f1c75b'), '''
<g transform="rotate(-6 150 100)"><rect x="56" y="54" width="170" height="104" rx="14" fill="#1f1a14"/>
<rect x="72" y="72" width="34" height="24" rx="4" fill="#e2b54a"/><rect x="72" y="118" width="90" height="8" rx="4" fill="#5c5243"/><rect x="72" y="132" width="60" height="8" rx="4" fill="#5c5243"/>
<text x="196" y="92" font-family="Arial" font-weight="700" font-size="20" fill="#e2b54a" text-anchor="middle">VIP</text></g>
<rect x="196" y="110" width="62" height="62" rx="8" fill="#fff"/>
<g fill="#1f1a14"><rect x="204" y="118" width="16" height="16"/><rect x="234" y="118" width="16" height="16"/><rect x="204" y="148" width="16" height="16"/><rect x="226" y="140" width="6" height="6"/><rect x="238" y="148" width="6" height="6"/><rect x="244" y="156" width="6" height="6"/><rect x="230" y="158" width="6" height="6"/></g>
<circle cx="58" cy="46" r="20" fill="#e85d3a"/><text x="58" y="52" font-family="Arial" font-weight="700" font-size="16" fill="#fff" text-anchor="middle">%</text>''')
# 6 기업 광고대행: dashboard with charts
S['agency']=svg(('#dff2ea','#93d1b5'), '''
<rect x="40" y="34" width="220" height="136" rx="12" fill="#fff"/><rect x="40" y="34" width="220" height="22" rx="12" fill="#2c3440"/><rect x="40" y="46" width="220" height="10" fill="#2c3440"/>
<circle cx="54" cy="45" r="3" fill="#ff6b6b"/><circle cx="64" cy="45" r="3" fill="#ffd166"/><circle cx="74" cy="45" r="3" fill="#6bbf59"/>
<g fill="#3a9a73"><rect x="58" y="120" width="14" height="34" rx="2"/><rect x="78" y="104" width="14" height="50" rx="2"/><rect x="98" y="90" width="14" height="64" rx="2"/><rect x="118" y="76" width="14" height="78" rx="2"/></g>
<path d="M58 96 L84 84 L104 88 L132 66" stroke="#e2b54a" stroke-width="4" fill="none" stroke-linecap="round"/>
<circle cx="200" cy="104" r="34" fill="#4a6fa5"/><path d="M200 104 L200 70 A34 34 0 0 1 232 114 Z" fill="#e2b54a"/><path d="M200 104 L232 114 A34 34 0 0 1 206 138 Z" fill="#e85d3a"/><circle cx="200" cy="104" r="14" fill="#fff"/>
<rect x="150" y="146" width="96" height="8" rx="4" fill="#c7d2df"/>''')
for k,v in S.items(): open(f'{k}.svg','w').write(v)
