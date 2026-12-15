"""Build a universal2 launcher using only Python and Go's standard library."""
import os,sys,hashlib,subprocess,struct,plistlib,tempfile,zipfile,stat
from pathlib import Path
here=Path(__file__).resolve().parent
data=(here.parent/'Model-Atlasi.html').read_bytes()
digest=hashlib.sha256(data).hexdigest()
png=(here.parent/'icon.png').read_bytes()
icns=b'icns'+struct.pack('>I',16+len(png))+b'ic08'+struct.pack('>I',8+len(png))+png
if __name__=='__main__':
    files={'Info.plist':(here/'Info.plist').read_bytes(),'Resources/Model-Atlasi.html':data,'Resources/ModelAtlas.icns':icns}
    plistlib.loads(files['Info.plist'])
    with tempfile.TemporaryDirectory() as tmp:
        fat=bytearray(struct.pack('>II',0xcafebabe,2)+bytes(40))
        for i,arch in enumerate(('arm64','amd64')):
            out=Path(tmp)/arch
            subprocess.run(['go','build','-trimpath','-buildvcs=false','-ldflags','-s -w -buildid= -X main.expected='+digest,'-o',str(out),str(here/'main.go')],
               check=True,env=dict(os.environ,CGO_ENABLED='0',GOTOOLCHAIN='local',GOOS='darwin',GOARCH=arch,GOPROXY='off',GOCACHE=str(Path(tmp)/'cache')))
            raw=out.read_bytes()
            magic,cpu,sub,typ=struct.unpack('<IIII',raw[:16])
            assert magic==0xfeedfacf and cpu in (0x100000c,0x1000007) and typ==2 and digest.encode() in raw
            fat.extend(bytes((-len(fat))%16384))
            struct.pack_into('>IIIII',fat,8+20*i,cpu,sub,len(fat),len(raw),14)
            fat.extend(raw)
    files['MacOS/ModelAtlas']=bytes(fat)
    with zipfile.ZipFile(sys.argv[1],'w',zipfile.ZIP_DEFLATED) as z:
        for n,content in files.items():
            info=zipfile.ZipInfo('ModelAtlas.app/Contents/'+n)
            info.create_system=3
            info.external_attr=(stat.S_IFREG|(0o755 if n=='MacOS/ModelAtlas' else 0o644))<<16
            z.writestr(info,content,compress_type=zipfile.ZIP_DEFLATED)
        z.writestr('Model-Atlasi.html',data)
        z.write(here/'Go-LICENSE.txt','Go-LICENSE.txt')
        z.writestr('README.txt','Browser edition for macOS. Open Model-Atlasi.html locally. The optional launcher is a test build without Developer ID or notarization. Do not disable macOS protections. Use manual values or import a JSON snapshot.\n\nmacOS tarayıcı sürümü. Model-Atlasi.html dosyasını yerel olarak açın. Deneysel başlatıcıda Apple Developer ID ve noter onayı yoktur. macOS korumalarını kapatmayın. Donanımı elle girin veya JSON seçin.')
    print('Mach-O universal · arm64/x86_64 · offline browser launcher',len(fat))
