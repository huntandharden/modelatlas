# ModelAtlas 2.0 RC1 · User guide

[Open planner](https://huntandharden.github.io/modelatlas/Model-Atlasi.html) · [Downloads](https://huntandharden.github.io/modelatlas/#downloads) · [User guide](HOWTO.md) · [Türkçe](README.tr.md)

## Start with a sample

1. Choose **Try the sample system**. For a private offline session, extract the ZIP and open `Model-Atlasi.html`. The hosted version contacts GitHub Pages to load files.
2. In **Can I run it?**, select a model and GGUF variant. Allow space for both your prompt and the reply. Set the cache type and concurrent sessions before comparing GPUs.
3. In **Hardware advisor**, compare free VRAM with the model, KV cache and runtime budget. Try a smaller cache first and use Undo to compare. For a purchase, enter real quotes in one currency and allow spare memory.
4. Check free disk separately. NVMe can hold weights accessed through memory mapping when supported. It cannot add physical memory. Frequent disk reads can slow generation considerably. ModelAtlas does not modify swap settings.

## Measurements and sharing

On Windows or Linux, explicitly start a memory measurement or enter values manually. Export profiles before moving from the old version. Legacy scripts are retired. Use the profile picker to import JSON. Keep hardware records private.

Under **Benchmarks**, import results from a run you performed. Check **View run metadata** for the expected `atlas` fields. Include the true engine version and timestamp. Unmatched records remain references. Changing the model, files, OS, cache or session count changes what can be compared. A match cannot prove that a submitted result is truthful.

Review JSON, CSV and print previews. Select detailed reports only for trusted recipients. Profiles and raw lists may reveal device details. Clearing saved profiles leaves the signed catalog and downloaded files in place. Check model licenses and pinned sources before use.

## Downloads

[**All builds in one ZIP**](https://huntandharden.github.io/modelatlas/Model-Atlasi.zip) · [Signature](https://huntandharden.github.io/modelatlas/Model-Atlasi.zip.sig) · [Verification](HOWTO.md#verify-the-package)

| Platform | Files | Before you start |
|---|---|---|
| Browser | [HTML](https://huntandharden.github.io/modelatlas/downloads/Model-Atlasi.html) | Save locally and open in a recent browser. Use manual values or import JSON. |
| Windows x64 | [EXE](https://huntandharden.github.io/modelatlas/downloads/ModelAtlas-2.0-RC1.exe) | Portable. Requires WebView2. No Authenticode signature. |
| macOS 14+ | [ZIP](https://huntandharden.github.io/modelatlas/downloads/ModelAtlas-macOS-Universal.zip) | Use the HTML. Experimental launcher awaits Mac tests, Developer ID and notarization. |
| Linux x86_64 | [DEB](https://huntandharden.github.io/modelatlas/downloads/ModelAtlas-linux-amd64.deb) · [AppImage](https://huntandharden.github.io/modelatlas/downloads/ModelAtlas-linux-x86_64.AppImage) · [Flatpak](https://huntandharden.github.io/modelatlas/downloads/ModelAtlas-linux-x86_64.flatpak) | System GTK and WebKit dependencies or GNOME 50 for Flatpak. Tested under WSL. |

The Windows app includes Microsoft Defender SmartScreen. WebView2 collects and sends information to Microsoft as described in the [WebView2](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/data-privacy) documentation and the [Microsoft Privacy Statement](https://privacy.microsoft.com/privacystatement).

## Platform checks · 2026-12-15

- **Windows** passed the local self-test and a sample JSON export on Windows 11. A diagnostic build and an empty WebView2 page both connected to SmartScreen. No network isolation is claimed.
- **Linux** DEB and AppImage need Python 3.9+, PyGObject, GTK 4.10+ and WebKitGTK 6.0 bindings. The extracted DEB, mounted AppImage and GNOME 50 Flatpak passed WebKit tests under WSL. Direct AppImage launch failed when the system WebKit helper was missing. Fedora 44 user space also passed under WSL. Independent desktop tests remain open.
- **Mac** The Intel and Apple Silicon binaries were cross-built and inspected. Real Mac testing is pending. The Swift and Metal implementation is source only. Keep system protections enabled.
- **Browser** Edge passed 204 layout checks in two languages and two themes with sample data. Speed and physical GPU compatibility require separate testing.

## Verify the package

Place the ZIP, its signature and a trusted project key in one folder. The SPKI DER SHA-256 fingerprint is `1a152142f180aacf3508d5d66fc8200155ac12ec2918b1fc329682531187f717`.

[Model-Atlasi.zip](https://huntandharden.github.io/modelatlas/Model-Atlasi.zip) · [Model-Atlasi.zip.sig](https://huntandharden.github.io/modelatlas/Model-Atlasi.zip.sig) · [ModelAtlas-public.pem](https://huntandharden.github.io/modelatlas/downloads/ModelAtlas-public.pem)

```sh
openssl dgst -sha256 -verify ModelAtlas-public.pem -signature Model-Atlasi.zip.sig Model-Atlasi.zip
```

Expect “Verified OK”. After extraction run this inside the folder containing SHA256.txt.

```sh
openssl dgst -sha256 -verify ModelAtlas-public.pem -signature SHA256.txt.sig SHA256.txt
```

Linux · `sha256sum -c SHA256.txt`

macOS · `shasum -a 256 -c SHA256.txt`

PowerShell

```powershell
Get-Content -LiteralPath .\SHA256.txt | ForEach-Object {
    $expected, $file = $_ -split '  ', 2
    if ((Get-FileHash -Algorithm SHA256 -LiteralPath $file).Hash -ne $expected) {
        throw "Mismatch in $file"
    }
}
```

Check the key independently. Project signatures establish file integrity relative to that key. They do not confer platform certification.
