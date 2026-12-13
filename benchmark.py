"""Optional local benchmark. Needs Python 3.9+, llama-bench and a verified local GGUF."""
import argparse
import hashlib
import json
import os
import subprocess
from pathlib import Path
from datetime import datetime

def inventory():
    page = Path(__file__).with_name('Model-Atlasi.html').read_text('utf8')
    return json.JSONDecoder().raw_decode(page.split('const catalog = ',1)[1])[0]

def check_parts(model, q, root):
    parts = model['files'][q]
    for part in parts:
        path = root / Path(part['file']).name
        if not path.is_file() or path.stat().st_size != part['size']:
            raise ValueError("Missing file or wrong size / Eksik dosya veya boyut hatasi")
        print("SHA-256", path.name, flush=True)
        h = hashlib.sha256()
        with path.open('rb') as stream:
            for chunk in iter(lambda: stream.read(8*1024*1024), b''):
                h.update(chunk)
        if h.hexdigest() != part['hash']:
            raise ValueError("Digest mismatch / Dosya ozeti eslesmedi")
    return root / Path(parts[0]['file']).name

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('engine',type=Path,help='Trusted local llama-bench executable')
    parser.add_argument('directory',type=Path,help='Directory containing all GGUF parts')
    parser.add_argument('model')
    parser.add_argument('quant')
    parser.add_argument('layers',type=int)
    parser.add_argument('kv',choices=['f16','q4_0','q8_0'])
    args = parser.parse_args()
    record = next((m for m in inventory() if args.model==m['name'] and args.quant in m['files']),None)
    if not record or not 0<=args.layers<=record['layers']+1:
        parser.error("Invalid model, quantization or layer count")
    binary = args.engine.resolve(strict=True)
    if binary.name.lower() != ('llama-bench.exe' if os.name=='nt' else 'llama-bench') or not binary.is_file():
        parser.error('Expected llama-bench')
    root=args.directory.resolve(strict=True)
    if not root.is_dir() or str(root).startswith('\\\\') or str(binary).startswith('\\\\'):
        parser.error('Use local files only')
    gguf=check_parts(record,args.quant,root)
    command=[str(binary),'-m',str(gguf),'-p','0','-n','128','-ngl',str(args.layers),'-ctk',args.kv,'-ctv',args.kv,'-o','json']
    print('Command / Komut',command)
    if input('Run this installed engine? Type RUN to confirm / Onay icin RUN yazin: ').strip()!='RUN':
        return
    result=subprocess.run(command,check=True,cwd=binary.parent,stdout=subprocess.PIPE,timeout=1800)
    data=json.loads(result.stdout)
    allowed=('avg_ts','n_gen','n_prompt','type_k','type_v','n_gpu_layers','model_type')
    rows=[{**{k:r[k] for k in allowed if k in r},'model_filename':gguf.name} for r in data if r.get('n_prompt')==0 and r.get('n_gen',0)>0 and r.get('avg_ts',0)>0]
    if not rows:
        raise ValueError('No valid generation result')
    out=Path.cwd()/datetime.now().strftime('ModelAtlas-bench-%Y%m%d-%H%M%S-%f.json')
    with out.open('x',encoding='utf8') as handle:
        json.dump(rows,handle,allow_nan=False)
    print('Import under Benchmarks / Performans testine aktar:',out.name)
if __name__=='__main__':
    try:
        main()
    except (OSError,ValueError,KeyError,TypeError,subprocess.SubprocessError) as exc:
        raise SystemExit(str(exc))
