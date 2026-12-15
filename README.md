# ModelAtlas 2.0 RC1

Will a model fit on your GPU at the context length you need? Try the sample system, set a memory budget and compare upgrades before downloading any weights.

[Open planner](https://huntandharden.github.io/modelatlas/Model-Atlasi.html) · [Downloads](https://huntandharden.github.io/modelatlas/#downloads) · [User guide](HOWTO.md) · [Türkçe](README.tr.md)

**Release candidate.** Start with the browser edition. English is the default. Choose Türkçe in the header. The catalog includes 61 models, 239 GGUF variants and 36 GPU profiles.

![Qwen3-14B on the sample system](assets/overview.png)

## Try a model

With one session, Qwen3-14B at Q4_K_M, 8,192 tokens and FP16 KV cache needs an estimated **10.63 GiB**. Try a 10 GiB free GPU budget, then compare the advisor’s Q4 cache suggestion. Check runtime support before applying settings. ModelAtlas estimates memory and does not run inference.

## Downloads

[**All builds in one ZIP**](https://huntandharden.github.io/modelatlas/Model-Atlasi.zip) · [Signature](https://huntandharden.github.io/modelatlas/Model-Atlasi.zip.sig) · [Verification](HOWTO.md#verify-the-package)

| Platform | Files | Before you start |
|---|---|---|
| Browser | [HTML](https://huntandharden.github.io/modelatlas/downloads/Model-Atlasi.html) | Save locally and open in a recent browser. Use manual values or import JSON. |
| Windows x64 | [EXE](https://huntandharden.github.io/modelatlas/downloads/ModelAtlas-2.0-RC1.exe) | Portable. Requires WebView2. No Authenticode signature. |
| macOS 14+ | [ZIP](https://huntandharden.github.io/modelatlas/downloads/ModelAtlas-macOS-Universal.zip) | Use the HTML. Experimental launcher awaits Mac tests, Developer ID and notarization. |
| Linux x86_64 | [DEB](https://huntandharden.github.io/modelatlas/downloads/ModelAtlas-linux-amd64.deb) · [AppImage](https://huntandharden.github.io/modelatlas/downloads/ModelAtlas-linux-x86_64.AppImage) · [Flatpak](https://huntandharden.github.io/modelatlas/downloads/ModelAtlas-linux-x86_64.flatpak) | System GTK and WebKit dependencies or GNOME 50 for Flatpak. Tested under WSL. |

The Windows app includes Microsoft Defender SmartScreen. WebView2 collects and sends information to Microsoft as described in the [WebView2](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/data-privacy) documentation and the [Microsoft Privacy Statement](https://privacy.microsoft.com/privacystatement).

## Privacy and source code

Device measurement on desktop requires an explicit action. Imported speeds are tied to matching run conditions. Check the report preview before sharing. The default report omits device names, costs and private measurements.

The original signed distribution is in [downloads](downloads/). Its dated test notes are preserved. See the [guide](HOWTO.md) for follow-up checks and known limitations.

[Build instructions](src/BUILD.md) · [Source code](src/) · [SBOM](downloads/SBOM.cdx.json)
