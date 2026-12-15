#!/usr/bin/python3 -I
"""Offline desktop entry. Only a fixed measurement or a user-confirmed export is accepted."""
import os,sys,json,hashlib,ctypes,re
from pathlib import Path
PAGE=Path(__file__).resolve().with_name('Model-Atlasi.html')
EXPECTED='PAGE_DIGEST'
GIB=1024**3
def text(path):
    try:return Path(path).read_text('utf8').strip()
    except OSError:return ''
def gib(path):
    s=text(path)
    return int(s)/GIB if s.isdigit() else None
def nv_devices():
    # Never search PATH or a user directory for libraries.
    lib=next((p for p in ('/usr/lib/x86_64-linux-gnu/libnvidia-ml.so.1','/usr/lib64/libnvidia-ml.so.1','/usr/lib/wsl/lib/libnvidia-ml.so.1','/usr/lib/x86_64-linux-gnu/GL/default/lib/libnvidia-ml.so.1') if Path(p).is_file()),None)
    if not lib:return []
    devices=[]
    class Memory(ctypes.Structure):
        _fields_=[(k,ctypes.c_ulonglong) for k in ('total','free','used')]
    try:
        v=ctypes.CDLL(lib)
        if v.nvmlInit_v2():return []
        try:
            count=ctypes.c_uint()
            if v.nvmlDeviceGetCount_v2(ctypes.byref(count)):return []
            for i in range(min(12,count.value)):
                h=ctypes.c_void_p();m=Memory();buf=ctypes.create_string_buffer(128)
                if v.nvmlDeviceGetHandleByIndex_v2(i,ctypes.byref(h)) or v.nvmlDeviceGetMemoryInfo(h,ctypes.byref(m)) or v.nvmlDeviceGetName(h,buf,len(buf)):continue
                if 0<=m.free<=m.total and m.total:
                    devices.append(dict(name=buf.value.decode('utf8','replace')[:96],free=m.free/GIB,total=m.total/GIB))
        finally:v.nvmlShutdown()
    except (OSError,AttributeError):pass
    return devices
def snapshot():
    memory=dict(re.findall(r'^(MemTotal|MemAvailable):\s*(\d+)',text('/proc/meminfo'),re.M))
    rt=int(memory['MemTotal'])/1048576;rf=int(memory['MemAvailable'])/1048576
    limited=False
    root=Path('/sys/fs/cgroup')
    rel=next((l[3:] for l in text('/proc/self/cgroup').splitlines() if l.startswith('0::')),'/')
    path=root/rel.lstrip('/')
    if '..' not in path.parts:
        while path.is_relative_to(root):
            cap=gib(path/'memory.max');used=gib(path/'memory.current')
            if cap is not None and used is not None:
                free=max(0,cap-used)
                limited=limited or cap<rt or free<rf
                rt=min(rt,cap);rf=min(rf,free,rt)
            path=path.parent
    psi=re.search(r'^some avg10=([\d.]+)',text('/proc/pressure/memory'))
    cards=nv_devices()
    for p in sorted(Path('/sys/class/drm').glob('card[0-9]*/device')):
        if not re.fullmatch('card[0-9]+',p.parent.name):continue
        vendor=text(p/'vendor')
        if vendor not in ('0x1002','0x8086','0x10de') or vendor=='0x10de' and cards:continue
        title={'0x1002':'AMD','0x8086':'Intel','0x10de':'NVIDIA'}[vendor]+' '+p.parent.name
        total=gib(p/'mem_info_vram_total');used=gib(p/'mem_info_vram_used')
        # Keep integrated/shared memory unknown rather than count it twice.
        if total is None or used is None or total<1 or used>total:total=used=0
        cards.append(dict(name=title,total=total,free=total-used))
    cards.sort(key=lambda c:-c['free'])
    first=next((d for d in cards if d['total']),dict(name='GPU',total=0,free=0))
    return dict(cpu='Linux '+os.uname().machine,rt=rt,rf=rf,vt=first['total'],vf=first['free'],gpu=first['name'],os='Linux',devices=cards,limited=limited,psi=float(psi[1]) if psi else None)
def main():
    if hashlib.sha256(PAGE.read_bytes()).hexdigest()!=EXPECTED:return 2
    if sys.argv[1:]==['--check']:
        o=snapshot()
        return 0 if o['rt']>=o['rf']>=0 and o['vt']>=o['vf']>=0 else 3
    import gi
    gi.require_version('Gtk','4.0');gi.require_version('WebKit','6.0')
    from gi.repository import Gtk,WebKit as W,GLib,Gio
    uri=PAGE.as_uri()
    test=sys.argv[1:]==['--self-test']
    app=Gtk.Application(application_id='io.github.huntandharden.ModelAtlas',flags=Gio.ApplicationFlags.NON_UNIQUE)
    rc=[9 if test else 0]
    def activate(application):
        win=Gtk.ApplicationWindow(application=application,title='ModelAtlas 2.0 RC1')
        win.set_default_size(1150,780)
        view=W.WebView(network_session=W.NetworkSession.new_ephemeral()) if test else W.WebView()
        win.set_child(view)
        def stop(status):
            rc[0]=status;application.quit();return False
        def result(w,res):
            try:
                status=w.evaluate_javascript_finish(res).to_int32()
                print('WebKit self-test:',status,flush=True)
            except GLib.Error:status=11
            stop(status)
        def receive(manager,value):
            if view.get_uri()!=uri or not value.is_string():return
            s=value.to_string()
            if s=='measure':
                try:data=json.dumps(snapshot(),allow_nan=False)
                except (KeyError,ValueError,OSError):data='null'
                view.evaluate_javascript('receiveMeasurement('+data+')',-1,None,None,None)
                if test:
                    def check():
                        view.evaluate_javascript("(()=>{if(!activated||!valid(hw)||catalog.length!==61||remembering||!crypto.subtle)return 15;state.level=2;for(const [id] of pages){switchView(id);if(view!==id)return 16;}return 0})()",-1,None,None,None,result)
                        return False
                    GLib.timeout_add(600,check)
                return
            if test or len(s)>4_000_000:return
            try:
                obj=json.loads(s)
                if obj['op']!='save' or obj['kind'] not in ('csv','json') or not isinstance(obj['data'],str):return
            except (ValueError,KeyError,TypeError):return
            kind=obj['kind'];data=obj['data'].encode()
            dialog=Gtk.FileDialog(initial_name='ModelAtlas.'+kind)
            def done(d,r):
                try:
                    f=d.save_finish(r)
                    if not f.get_basename().lower().endswith('.'+kind):raise ValueError()
                    f.replace_contents(data,None,False,Gio.FileCreateFlags.PRIVATE|Gio.FileCreateFlags.REPLACE_DESTINATION,None)
                except (GLib.Error,ValueError):
                    view.evaluate_javascript("toast(T('Dosya kaydedilmedi.','File not saved.'))",-1,None,None,None)
            dialog.save(win,None,done)
        def policy(_,decision,kind):
            if kind==W.PolicyDecisionType.NAVIGATION_ACTION and decision.get_navigation_action().get_request().get_uri()==uri:return False
            if kind==W.PolicyDecisionType.RESPONSE and decision.get_response().get_uri()==uri:return False
            decision.ignore();return True
        def loaded(w,event):
            if event==W.LoadEvent.FINISHED and test:
                view.evaluate_javascript("document.querySelector('[data-op=detect]').click();document.querySelector('[data-op=measure]').click()",-1,None,None,None)
        settings=view.get_settings()
        settings.set_enable_developer_extras(False)
        settings.set_allow_file_access_from_file_urls(False)
        settings.set_allow_universal_access_from_file_urls(False)
        settings.set_enable_webrtc(False)
        settings.set_enable_media_stream(False)
        manager=view.get_user_content_manager()
        manager.connect('script-message-received::atlas',receive)
        if not manager.register_script_message_handler('atlas',None):return stop(8)
        view.connect('decide-policy',policy)
        view.connect('permission-request',lambda w,p:(p.deny(),True)[1])
        view.connect('context-menu',lambda *args:True)
        view.connect('load-changed',loaded)
        view.connect('web-process-terminated',lambda *a:stop(10))
        view.connect('print',lambda v,op:(op.run_dialog(win),True)[1])
        if test:GLib.timeout_add_seconds(15,lambda:stop(12))
        view.load_uri(uri)
        if not test:win.present()
        else:application.hold()
    app.connect('activate',activate)
    return app.run([sys.argv[0]]) or rc[0]
if __name__=='__main__':sys.exit(main())

