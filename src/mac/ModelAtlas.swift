import AppKit
import WebKit
import Metal
import CryptoKit
import UniformTypeIdentifiers
import Darwin

// Native macOS edition. The launcher in main.go is the browser edition.
@MainActor final class Atlas: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    private var window: NSWindow!
    private var view: WKWebView!
    private var page: URL!
    private var busy = false

    func applicationDidFinishLaunching(_ notification: Notification) {
        guard let file = Bundle.main.url(forResource: "Model-Atlasi", withExtension: "html"),
              let data = try? Data(contentsOf: file),
              SHA256.hash(data: data).map({String(format:"%02x",$0)}).joined() == "PAGE_DIGEST" else {
            NSApp.terminate(nil)
            return
        }
        page = file
        let config = WKWebViewConfiguration()
        config.preferences.javaScriptCanOpenWindowsAutomatically = false
        config.userContentController.add(self, name: "atlas")
        view = WKWebView(frame: .zero, configuration: config)
        view.navigationDelegate = self
        view.uiDelegate = self
        view.allowsLinkPreview = false
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1160, height: 780),
                          styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        window.title = "ModelAtlas 2.0 RC1"
        window.contentView = view
        window.center()
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        view.loadFileURL(file, allowingReadAccessTo: file)
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
    func webView(_ w: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.targetFrame?.isMainFrame == true && action.request.url == page ? .allow : .cancel)
    }
    func webView(_ w: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        guard frame.isMainFrame && w.url == page else { completionHandler(nil);return }
        let p = NSOpenPanel()
        p.canChooseDirectories = false
        p.allowsMultipleSelection = false
        p.beginSheetModal(for: window) { response in completionHandler(response == .OK ? p.urls : nil) }
    }
    func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        guard frame.isMainFrame && w.url == page else { completionHandler(false);return }
        let a = NSAlert()
        a.messageText = String(message.prefix(350))
        a.addButton(withTitle: "OK")
        a.addButton(withTitle: "Cancel")
        a.beginSheetModal(for: window) { response in completionHandler(response == .alertFirstButtonReturn) }
    }
    private func hardware() -> [String:Any]? {
        var info = vm_statistics64_data_t()
        var count = mach_msg_type_number_t(MemoryLayout.size(ofValue: info) / MemoryLayout<integer_t>.size)
        let n = Int(count)
        let host = mach_host_self()
        defer { mach_port_deallocate(mach_task_self_, host) }
        let status = withUnsafeMutablePointer(to:&info) { pointer in
            pointer.withMemoryRebound(to: integer_t.self, capacity:n) {
                host_statistics64(host, HOST_VM_INFO64, $0, &count)
            }
        }
        guard status == KERN_SUCCESS else { return nil }
        let gib = 1073741824.0
        let rt = Double(ProcessInfo.processInfo.physicalMemory) / gib
        let rf = min(rt,(Double(info.free_count)+Double(info.inactive_count))*Double(vm_kernel_page_size)/gib)
        let gpu = MTLCreateSystemDefaultDevice()
        let unified = gpu?.hasUnifiedMemory == true
        let cap = min(rt,Double(gpu?.recommendedMaxWorkingSetSize ?? 0)/gib)
        return ["cpu":unified ? "Apple Silicon" : "Mac","gpu":unified ? (gpu?.name ?? "Apple Silicon") : "GPU",
                "rt":rt,"rf":rf,"vt":unified ? rt : 0,"vf":unified ? cap : 0,
                "shared":unified,"capSource":unified ? "metal" : "manual","os":"macOS"]
    }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard !busy, message.name == "atlas",message.frameInfo.isMainFrame, message.webView === view,
              view.url == page, let input = message.body as? String, input.utf8.count < 4000000 else {return}
        if input == "measure" {
            if let obj = hardware() {
                view.callAsyncJavaScript("receiveMeasurement(data)", arguments:["data":obj],in:nil,in:.page,completionHandler:nil)
            } else { view.evaluateJavaScript("receiveMeasurement(null)") }
            return
        }
        guard let object = try? JSONSerialization.jsonObject(with: Data(input.utf8)) as? [String:String],
              let content = object["data"] else {return}
        if object["op"] == "print" {
            let body = NSTextView(frame:NSRect(x:0,y:0,width:510,height:740))
            body.string = String(content.prefix(24000))
            let job = NSPrintOperation(view:body)
            job.run()
            return
        }
        guard object["op"] == "save",let kind = object["kind"],["csv","json"].contains(kind) else {return}
        let picker = NSSavePanel()
        picker.allowedContentTypes = [kind == "csv" ? .commaSeparatedText : .json]
        picker.nameFieldStringValue = "ModelAtlas."+kind
        busy = true
        picker.beginSheetModal(for: window) { [weak self] response in
            defer {self?.busy = false}
            guard response == .OK, let url = picker.url, url.pathExtension.lowercased() == kind else { return }
            do {try Data(content.utf8).write(to:url,options:.atomic)}
            catch {NSAlert(error:error).runModal()}
        }
    }
}
let app = NSApplication.shared
let delegate = Atlas()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
