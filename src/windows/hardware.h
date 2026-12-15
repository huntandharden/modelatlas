#pragma once
#include <dxgi1_2.h>
// Read a fixed set of local counters. No shell, PATH search, serials or user name.
static std::wstring label(const wchar_t* text) {
    std::wstring out;
    for (; *text && out.size()<96; ++text) {
        wchar_t c=*text;
        if(c>=32 && c!=L'<' && c!=L'>' && c!=L'"' && c!=L'\\') out+=c;
    }
    return out.empty()?L"Unknown":out;
}
template<typename T> static T symbol(HMODULE mod,const char* name){
    auto ptr=GetProcAddress(mod,name);
    T fn=nullptr;
    static_assert(sizeof(ptr)==sizeof(fn));
    memcpy(&fn,&ptr,sizeof(fn));
    return fn;
}
static std::wstring snapshot(){
    MEMORYSTATUSEX ram{};
    ram.dwLength=sizeof(ram);
    if(!GlobalMemoryStatusEx(&ram)) return L"null";
    wchar_t cpu[256]=L"CPU";
    DWORD size=sizeof(cpu);
    if(RegGetValueW(HKEY_LOCAL_MACHINE,L"HARDWARE\\DESCRIPTION\\System\\CentralProcessor\\0",
        L"ProcessorNameString",RRF_RT_REG_SZ,nullptr,cpu,&size)!=ERROR_SUCCESS) wcscpy_s(cpu,L"CPU");
    std::wstring gpu=L"GPU";
    // Public nvmlMemory_t v1 ABI, bytes. The driver is optional.
    struct Memory { unsigned long long total,free,used; } mem{};
    wchar_t dir[MAX_PATH]={};
    UINT n=GetSystemDirectoryW(dir,MAX_PATH);
    HMODULE lib=(n && n<MAX_PATH)?LoadLibraryExW((std::wstring(dir)+L"\\nvml.dll").c_str(),
        nullptr,LOAD_LIBRARY_SEARCH_SYSTEM32):nullptr;
    std::wstring devices;
    auto gib=[](ULONGLONG b){return std::to_wstring(static_cast<double>(b)/1073741824.0);};
    auto add=[&](const std::wstring& name,ULONGLONG total,ULONGLONG available,bool known){
        if(!devices.empty())devices+=L",";
        devices+=L"{\"name\":\""+name+L"\",\"total\":"+gib(total)+L",\"free\":"+gib(available)+L",\"known\":"+(known?L"true":L"false")+L"}";
    };
    if(lib){
        auto init=symbol<int(*)()>(lib,"nvmlInit_v2");
        auto finish=symbol<int(*)()>(lib,"nvmlShutdown");
        auto device=symbol<int(*)(unsigned,void**)>(lib,"nvmlDeviceGetHandleByIndex_v2");
        auto name=symbol<int(*)(void*,char*,unsigned)>(lib,"nvmlDeviceGetName");
        auto counters=symbol<int(*)(void*,Memory*)>(lib,"nvmlDeviceGetMemoryInfo");
        if(init && finish && device && name && counters && !init()){
            auto getCount=symbol<int(*)(unsigned*)>(lib,"nvmlDeviceGetCount_v2");
            unsigned count=1;
            if(!getCount||getCount(&count))count=1;
            for(unsigned i=0;i<count && i<12;++i){
            void* card=nullptr;
            char model[128]={};
            Memory result{};
            if(!device(i,&card) && !name(card,model,sizeof(model)-1) &&
                !counters(card,&result) && result.free<=result.total && result.total){
                wchar_t wide[128]={};
                if(MultiByteToWideChar(CP_UTF8,MB_ERR_INVALID_CHARS,model,-1,wide,128)>0){
                    add(label(wide),result.total,result.free,true);
                    if(!mem.total||mem.free<result.free){gpu=label(wide);mem=result;}
                }
            }
            }
            finish();
        }
        FreeLibrary(lib);
    }

    Microsoft::WRL::ComPtr<IDXGIFactory1> factory;
    if(SUCCEEDED(CreateDXGIFactory1(IID_PPV_ARGS(&factory)))){
        for(UINT i=0;i<12;i++){
            Microsoft::WRL::ComPtr<IDXGIAdapter1> adapter;
            if(FAILED(factory->EnumAdapters1(i,&adapter)))break;
            DXGI_ADAPTER_DESC1 d{};
            if(FAILED(adapter->GetDesc1(&d)) || (d.Flags&DXGI_ADAPTER_FLAG_SOFTWARE) ||
               (d.VendorId==0x10de && mem.total))continue;
            add(label(d.Description),d.DedicatedVideoMemory,0,false);
        }
    }
    return L"{\"devices\":["+devices+L"],\"cpu\":\""+label(cpu)+L"\",\"gpu\":\""+gpu+L"\",\"os\":\"Windows\",\"tools\":[],\"rt\":"+
        gib(ram.ullTotalPhys)+L",\"rf\":"+gib(ram.ullAvailPhys)+L",\"vt\":"+gib(mem.total)+L",\"vf\":"+gib(mem.free)+L"}";
}
