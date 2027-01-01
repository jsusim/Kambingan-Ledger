#!/usr/bin/env python3
"""Build the embedded UI and the self-contained Windows x64 host offline."""
from pathlib import Path
import base64, hashlib, os, re, subprocess, sys
os.chdir(Path(__file__).resolve().parent)
web=Path('web')
native=Path('native')
build=native/'build'
build.mkdir(exist_ok=True)
html=(web/'index.html').read_text()
def css(m):return '<style>'+ (web/m[1]).read_text()+'</style>'
html=re.sub(r'<link rel="stylesheet" href="/tracker/([\w.-]+\.css)[^"]*">',css,html)
scripts=re.findall(r'<script src="/tracker/([\w.-]+\.js)[^"]*"></script>',html)
assert len(scripts)>30 and scripts[-1]=='app.js'
html=re.sub(r'<script src="/tracker/[^"]+"></script>','',html)
js="""(async function ledgerDesktop(){'use strict';
""" + '\n;\n'.join((web/name).read_text() for name in ['desktop-start.js',*scripts])+"""
;document.getElementById('boot').hidden=true
})().catch(err=>{
 const block=document.getElementById('boot')
 block.hidden=false
 block.textContent='Kambingan Ledger · '+(err?.message||'Launch the app again from the Windows notification area.')
})
"""
assert '</script' not in js.lower()
(build/'app.js').write_text(js)
subprocess.run(['node','--check',str(build/'app.js')],check=True)
digest=base64.b64encode(hashlib.sha256(js.encode()).digest()).decode()
policy=f"default-src 'none'; script-src 'sha256-{digest}'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'self'; base-uri 'none'; form-action 'none'"
html=html.replace('<meta charset="utf-8">','<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+policy+'">').replace('</body>','<script>'+js+'</script></body>')
assert 'src="/tracker' not in html and '/signin-with-chatgpt' not in html
assert not re.search(r'https://discord.com/api/(?:v10/)?webhooks/\d+',html)
(build/'index.html').write_text(html)
raw=html.encode()
with (native/'bundle.h').open('w') as out:
 out.write('static const char klHtml[] =\n')
 for i in range(0,len(raw),128):
  out.write('"'+''.join('\\%03o'%b for b in raw[i:i+128])+'"\n')
 out.write(';\n')
subprocess.run([sys.executable,'native/build.py'],check=True)
exe=(build/'KambinganLedger.exe').read_bytes()
assert exe.count(raw)==1
print(hashlib.sha256(exe).hexdigest(),' KambinganLedger.exe')
