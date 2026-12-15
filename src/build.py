"""Build the common audited page. No signing keys or network required."""
from pathlib import Path
from hashlib import sha256
from base64 import b64encode,b64decode
import json,os
os.chdir(Path(__file__).resolve().parent)
def read(p):return Path(p).read_text('utf8')
pack=json.loads(read('ModelAtlas-catalog.json'))
raw=b64decode(pack['data'])
assert sha256(raw).hexdigest()=='5cdd015088076d0c0354122a0cd04fbdd5a86d4e2e1445ffdd36236a82b6f5cd'
pub=''.join(read('ModelAtlas-public.pem').splitlines()[1:-1])
models=json.loads(raw)['models']
js='\n'.join(read(n+'.js') for n in 'lang app planner studio tools flow home scenarios localmodel guide events security features advisor profile'.split())
js=js.replace('CATALOG_HERE',json.dumps(models,ensure_ascii=False)).replace('PUBLISHER_SPKI',pub).replace('BUNDLED_SHA256',sha256(raw).hexdigest())
css='\n'.join(read(f+'.css') for f in 'style theme studio edition next'.split())
digest=b64encode(sha256(('\n'+js+'\n').encode()).digest()).decode()
html=read('page.html').replace('CODE_HERE',js).replace('STYLES_HERE',css).replace('HASH_HERE',digest)
assert not any(x in html for x in ('#device=', 'benchmark.py', 'Baslat.', 'Donanim.', 'fetch(', 'XMLHttpRequest','WebSocket('))
data=html.encode()
Path('Model-Atlasi.html').write_bytes(data)
Path('windows/app.html').write_bytes(data)
Path('windows/hash.h').write_text('constexpr unsigned char expected[]={'+','.join(map(str,sha256(data).digest()))+'};\n')
print('ModelAtlas',len(data),sha256(data).hexdigest())
