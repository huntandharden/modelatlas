#define UNICODE
#define _UNICODE
#define NOMINMAX
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <commdlg.h>
#include <shlobj.h>
#include <shlwapi.h>
#include <bcrypt.h>
#include <wrl.h>
#include <string>
#include <WebView2.h>
#include <WebView2EnvironmentOptions.h>
#include "hardware.h"
#include "checks.h"
#include "hash.h"

using namespace Microsoft::WRL;
using std::wstring;
constexpr auto document=L"https://modelatlas.invalid/index.html";
constexpr UINT saveMessage=WM_APP+1, quitMessage=WM_APP+2;
HWND window=nullptr;
ComPtr<ICoreWebView2Environment> env;
ComPtr<ICoreWebView2Controller> controller;
ComPtr<ICoreWebView2> web;
ComPtr<ICoreWebView2DownloadStartingEventArgs> saving;
ComPtr<ICoreWebView2Deferral> pending;
const BYTE* html=nullptr;
DWORD length=0;
bool testing=false, measured=false, popupBlocked=false, exportSeen=false, csp=false;
int result=-1, exitCode=0;
#define TRY(call) do{HRESULT status_=(call);if(FAILED(status_))return status_;}while(0)
struct Text {
    LPWSTR value=nullptr;
    ~Text(){CoTaskMemFree(value);}
    bool is(LPCWSTR s) const {return value && wcscmp(value,s)==0;}
};
static void finish(int code){ PostMessageW(window,quitMessage,code,0); }
static void checkEnd(){if(result>=0 && exportSeen && popupBlocked && csp)finish(result);}
static void resize(){
    if(!controller)return;
    RECT bounds{};GetClientRect(window,&bounds);controller->put_Bounds(bounds);
    controller->put_IsVisible(!IsIconic(window));
}
static bool payload(){
    HRSRC id=FindResourceW(nullptr,MAKEINTRESOURCE(101),RT_RCDATA);
    if(!id)return false;
    length=SizeofResource(nullptr,id);
    HGLOBAL block=LoadResource(nullptr,id);
    if(!block)return false;
    html=static_cast<const BYTE*>(LockResource(block));
    BYTE actual[32]={};
    return html && length && BCryptHash(BCRYPT_SHA256_ALG_HANDLE,nullptr,0,const_cast<BYTE*>(html),length,
        actual,sizeof(actual))==0 && !memcmp(actual,expected,sizeof(actual));
}
static HRESULT serve(ICoreWebView2*,ICoreWebView2WebResourceRequestedEventArgs* args){
    ComPtr<ICoreWebView2WebResourceRequest> req;
    Text url,verb;
    COREWEBVIEW2_WEB_RESOURCE_CONTEXT type{};
    bool allowed=SUCCEEDED(args->get_Request(&req)) && req && SUCCEEDED(req->get_Uri(&url.value)) &&
        url.is(document) && SUCCEEDED(req->get_Method(&verb.value)) && verb.is(L"GET") &&
        SUCCEEDED(args->get_ResourceContext(&type)) && type==COREWEBVIEW2_WEB_RESOURCE_CONTEXT_DOCUMENT;
    ComPtr<IStream> body;
    if(allowed)body.Attach(SHCreateMemStream(html,length));
    ComPtr<ICoreWebView2WebResourceResponse> response;
    HRESULT hr=env->CreateWebResourceResponse(body.Get(),body?200:403,body?L"OK":L"Forbidden",
        L"Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nContent-Security-Policy: frame-ancestors 'none'; worker-src 'none'; frame-src 'none'\r\n",&response);
    if(FAILED(hr)||FAILED(args->put_Response(response.Get()))) {finish(9);return E_FAIL;}
    return S_OK;
}
static void runCheck(LPCWSTR script,bool second){
    HRESULT hr=web->ExecuteScript(script,Callback<ICoreWebView2ExecuteScriptCompletedHandler>(
        [second](HRESULT h,LPCWSTR json)->HRESULT{
        if(FAILED(h)||!json||*json<L'0'||*json>L'9'){finish(34);return S_OK;}
        int code=_wtoi(json);
        if(code && code!=32)finish(code);
        else if(second){result=code;checkEnd();}
        return S_OK;
    }).Get());
    if(FAILED(hr))finish(35);
}
static HRESULT receive(ICoreWebView2*,ICoreWebView2WebMessageReceivedEventArgs* args){
    Text origin,message;
    if(FAILED(args->get_Source(&origin.value))||!origin.is(document)||
        FAILED(args->TryGetWebMessageAsString(&message.value))) return S_OK;
    if(message.is(L"measure")){
        if(testing && measured){finish(36);return S_OK;}
        measured=true;
        TRY(web->PostWebMessageAsJson(snapshot().c_str()));
        if(testing)SetTimer(window,2,600,nullptr);
    }else if(testing && message.is(L"csp-ok")){csp=true;checkEnd();}
    return S_OK;
}
static wstring extension;
static HRESULT download(ICoreWebView2*,ICoreWebView2DownloadStartingEventArgs* args){
    TRY(args->put_Cancel(TRUE));
    TRY(args->put_Handled(TRUE));
    if(pending)return S_OK;
    ComPtr<ICoreWebView2DownloadOperation> op;
    Text url,path;
    TRY(args->get_DownloadOperation(&op));
    TRY(op->get_Uri(&url.value));
    TRY(args->get_ResultFilePath(&path.value));
    if(!url.value || !path.value || wstring(url.value).rfind(L"blob:https://modelatlas.invalid/",0)!=0)return S_OK;
    extension=PathFindExtensionW(path.value);
    if(extension!=L".json" && extension!=L".csv")return S_OK;
    if(testing){exportSeen=extension==L".json";checkEnd();return S_OK;}
    TRY(args->GetDeferral(&pending));
    saving=args;
    PostMessageW(window,saveMessage,0,0);
    return S_OK;
}
static void saveAs(){
    if(!pending)return;
    wchar_t file[MAX_PATH]=L"ModelAtlas";
    wcscat_s(file,extension.c_str());
    OPENFILENAMEW dialog{};
    dialog.lStructSize=sizeof(dialog);
    dialog.hwndOwner=window;
    dialog.lpstrFile=file;dialog.nMaxFile=MAX_PATH;
    dialog.lpstrFilter=extension==L".json"?L"JSON\0*.json\0":L"CSV\0*.csv\0";
    dialog.lpstrDefExt=extension.c_str()+1;
    dialog.Flags=OFN_NOCHANGEDIR|OFN_OVERWRITEPROMPT|OFN_PATHMUSTEXIST|OFN_EXPLORER;
    if(GetSaveFileNameW(&dialog)){
        if(_wcsicmp(PathFindExtensionW(file),extension.c_str()) || wcschr(file+2,L':') ||
            FAILED(saving->put_ResultFilePath(file)) || FAILED(saving->put_Cancel(FALSE)))
            MessageBoxW(window,L"Select a valid JSON or CSV file.\nGeçerli bir JSON veya CSV dosyası seçin.",L"ModelAtlas",MB_ICONWARNING);
    }
    pending->Complete();pending.Reset();saving.Reset();
}
static HRESULT setup(){
    TRY(controller->get_CoreWebView2(&web));
    ComPtr<ICoreWebView2Settings> settings;
    TRY(web->get_Settings(&settings));
    TRY(settings->put_AreDevToolsEnabled(FALSE));
    TRY(settings->put_AreDefaultContextMenusEnabled(FALSE));
    TRY(settings->put_AreHostObjectsAllowed(FALSE));
    TRY(settings->put_IsStatusBarEnabled(FALSE));
    ComPtr<ICoreWebView2Settings3> shortcuts;
    TRY(settings.As(&shortcuts));
    TRY(shortcuts->put_AreBrowserAcceleratorKeysEnabled(FALSE));
    ComPtr<ICoreWebView2Settings4> forms;
    TRY(settings.As(&forms));
    TRY(forms->put_IsGeneralAutofillEnabled(FALSE));
    TRY(forms->put_IsPasswordAutosaveEnabled(FALSE));
    ComPtr<ICoreWebView2Controller4> drag;
    TRY(controller.As(&drag));
    TRY(drag->put_AllowExternalDrop(FALSE));
    EventRegistrationToken t{};
    TRY(web->AddWebResourceRequestedFilter(L"*",COREWEBVIEW2_WEB_RESOURCE_CONTEXT_ALL));
    TRY(web->add_WebResourceRequested(Callback<ICoreWebView2WebResourceRequestedEventHandler>(serve).Get(),&t));
    TRY(web->add_NavigationStarting(Callback<ICoreWebView2NavigationStartingEventHandler>(
        [](ICoreWebView2*,ICoreWebView2NavigationStartingEventArgs* a)->HRESULT{
            Text url;
            return a->put_Cancel(FAILED(a->get_Uri(&url.value)) || !url.is(document));
        }).Get(),&t));
    TRY(web->add_NewWindowRequested(Callback<ICoreWebView2NewWindowRequestedEventHandler>(
        [](ICoreWebView2*,ICoreWebView2NewWindowRequestedEventArgs* a)->HRESULT{
            TRY(a->put_Handled(TRUE));popupBlocked=true;if(testing)checkEnd();return S_OK;
        }).Get(),&t));
    TRY(web->add_PermissionRequested(Callback<ICoreWebView2PermissionRequestedEventHandler>(
        [](ICoreWebView2*,ICoreWebView2PermissionRequestedEventArgs* a)->HRESULT{
            return a->put_State(COREWEBVIEW2_PERMISSION_STATE_DENY);
        }).Get(),&t));
    ComPtr<ICoreWebView2_18> modern;
    TRY(web.As(&modern));
    TRY(modern->add_LaunchingExternalUriScheme(Callback<ICoreWebView2LaunchingExternalUriSchemeEventHandler>(
        [](ICoreWebView2*,ICoreWebView2LaunchingExternalUriSchemeEventArgs* a)->HRESULT{
            return a->put_Cancel(TRUE);
        }).Get(),&t));
    TRY(modern->add_DownloadStarting(Callback<ICoreWebView2DownloadStartingEventHandler>(download).Get(),&t));
    TRY(web->add_WebMessageReceived(Callback<ICoreWebView2WebMessageReceivedEventHandler>(receive).Get(),&t));
    TRY(web->add_NavigationCompleted(Callback<ICoreWebView2NavigationCompletedEventHandler>(
        [](ICoreWebView2*,ICoreWebView2NavigationCompletedEventArgs* a)->HRESULT{
            BOOL ok=FALSE;a->get_IsSuccess(&ok);
            if(!ok)finish(8);
            else if(testing)runCheck(tests,false);
            return S_OK;
        }).Get(),&t));
    resize();
    return web->Navigate(document);
}
static HRESULT start(){
    Text dir;
    TRY(SHGetKnownFolderPath(FOLDERID_LocalAppData,0,nullptr,&dir.value));
    wstring folder=wstring(dir.value)+(testing?L"\\ModelAtlas\\Diagnostics2":L"\\ModelAtlas\\WebView2v2");
    auto options=Make<CoreWebView2EnvironmentOptions>();
    if(!options)return E_OUTOFMEMORY;
    TRY(options->put_AdditionalBrowserArguments(L"--disable-background-networking --disable-sync"));
    TRY(options->put_IsCustomCrashReportingEnabled(TRUE));
    return CreateCoreWebView2EnvironmentWithOptions(nullptr,folder.c_str(),options.Get(),
        Callback<ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler>(
        [](HRESULT hr,ICoreWebView2Environment* e)->HRESULT{
            if(FAILED(hr)||!e){finish(4);return S_OK;}
            env=e;
            hr=env->CreateCoreWebView2Controller(window,Callback<ICoreWebView2CreateCoreWebView2ControllerCompletedHandler>(
              [](HRESULT h,ICoreWebView2Controller* c)->HRESULT{
                if(FAILED(h)||!c){finish(5);return S_OK;}
                controller=c;
                if(FAILED(setup()))finish(6);
                return S_OK;
            }).Get());
            if(FAILED(hr))finish(7);
            return S_OK;
        }).Get());
}
static LRESULT CALLBACK proc(HWND w,UINT msg,WPARAM a,LPARAM b){
    switch(msg){
    case WM_SIZE:resize();return 0;
    case WM_MOVE:if(controller)controller->NotifyParentWindowPositionChanged();return 0;
    case WM_DPICHANGED:{
        auto rect=reinterpret_cast<RECT*>(b);
        SetWindowPos(w,nullptr,rect->left,rect->top,rect->right-rect->left,rect->bottom-rect->top,SWP_NOZORDER|SWP_NOACTIVATE);
        return 0;}
    case WM_SETFOCUS:if(controller)controller->MoveFocus(COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC);return 0;
    case WM_TIMER:
        if(testing && a==2){KillTimer(w,2);runCheck(afterMeasure,true);}
        if(testing && a==1)finish(!measured?40:result<0?41:!popupBlocked?42:!exportSeen?43:44);
        return 0;
    case saveMessage:saveAs();return 0;
    case quitMessage:exitCode=static_cast<int>(a);DestroyWindow(w);return 0;
    case WM_CLOSE:if(testing)exitCode=45;DestroyWindow(w);return 0;
    case WM_DESTROY:PostQuitMessage(0);return 0;
    }
    return DefWindowProcW(w,msg,a,b);
}
int WINAPI wWinMain(_In_ HINSTANCE inst,_In_opt_ HINSTANCE,_In_ LPWSTR args,_In_ int show){
    testing=wcscmp(args,L"--self-test")==0;
    if(!SetDefaultDllDirectories(LOAD_LIBRARY_SEARCH_SYSTEM32) || !payload()){
        if(!testing)MessageBoxW(nullptr,L"Integrity check failed.\nBütünlük kontrolü başarısız.",L"ModelAtlas",MB_ICONERROR);
        return 2;
    }
    for(auto key:{L"WEBVIEW2_BROWSER_EXECUTABLE_FOLDER",L"WEBVIEW2_USER_DATA_FOLDER",L"WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS",L"WEBVIEW2_PIPE_FOR_SCRIPT_DEBUGGER"})
        SetEnvironmentVariableW(key,nullptr);
    SetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
    if(FAILED(OleInitialize(nullptr)))return 3;
    WNDCLASSW wc{};
    wc.lpszClassName=L"ModelAtlasPortable";wc.lpfnWndProc=proc;wc.hInstance=inst;
    wc.hCursor=LoadCursor(nullptr,IDC_ARROW);wc.hIcon=LoadIconW(inst,MAKEINTRESOURCE(1));
    wc.hbrBackground=GetSysColorBrush(COLOR_WINDOW);
    if(!RegisterClassW(&wc))return 3;
    RECT r{};SystemParametersInfoW(SPI_GETWORKAREA,0,&r,0);
    int width=r.right-r.left,height=r.bottom-r.top;
    window=CreateWindowW(wc.lpszClassName,L"ModelAtlas 2.0 RC1",WS_OVERLAPPEDWINDOW,
        r.left+width/20,r.top+height/20,width*9/10,height*9/10,nullptr,nullptr,inst,nullptr);
    if(!window)return 3;
    if(testing)SetTimer(window,1,20000,nullptr);
    else ShowWindow(window,show);
    if(FAILED(start()))finish(4);
    MSG msg{};
    while(GetMessageW(&msg,nullptr,0,0)>0){TranslateMessage(&msg);DispatchMessageW(&msg);}
    if(pending)pending->Complete();
    pending.Reset();saving.Reset();
    if(controller)controller->Close();
    web.Reset();controller.Reset();env.Reset();OleUninitialize();
    if(exitCode && !testing)MessageBoxW(nullptr,
        L"Cannot start ModelAtlas. Check Microsoft Edge WebView2 Runtime and your local profile.\nModelAtlas açılamadı. WebView2 Runtime ve yerel profilinizi kontrol edin.",
        L"ModelAtlas",MB_ICONERROR);
    return exitCode;
}
