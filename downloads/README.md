# ModelAtlas 2.0 RC1

An offline planner for local model memory, hardware changes and benchmark comparisons. The interface opens in English. Select Türkçe from the language menu. See [Türkçe kullanım](README.tr.md) and [test evidence](TESTS.tr.md).

## Getting started

Open Model-Atlasi.html locally on any supported platform. Choose a sample system, enter memory values or import a profile. Windows and Linux desktop builds offer an explicit measurement step. Select a model, context, cache and session count. Hardware advisor keeps your context and sessions fixed while checking smaller configurations. Use All tools to open Benchmarks, Reports or Security & privacy.

- Windows x64 requires a current Microsoft Edge WebView2 Runtime. Run ModelAtlas-2.0-RC1.exe as a regular user. The EXE has a detached project signature and no Authenticode certificate.
- Linux x86_64 has a Debian package and thin AppImage. Both use system Python 3.9+, PyGObject, GTK 4.10+ and WebKit 6.0 introspection bindings. Flatpak targets org.gnome.Platform 50. Actual Flatpak desktop launch is pending.
- The macOS ZIP includes a portable HTML file and an experimental universal browser launcher. Neither includes automatic Metal measurements. The native Swift client is supplied as source only. Mac execution, Developer ID signing and notarization remain pending. If blocked, open the HTML file without changing OS security protections.

## Evidence and privacy

Imported provider results are reference-only unless the measured conditions match. Each result needs an `atlas` object matching the actual model files, revision, quantization, cache, context, sessions, layers and device. Inspect the schema under Benchmarks → View run metadata. Include an actual `engineVersion` and ISO `timestamp`. Optional `ttft_ms` and `samples_ts` expose time to first token and repeat measurements. Never fill missing facts by copying a different run. Matching metadata cannot prove the source is honest. Ollama running-model JSON and LM Studio GPU estimates are compared separately.

The default report omits device names, private model names, measurements and costs. Review the preview. Saving a scenario or a full list may include device details. Signed catalogs are stored and reverified on startup, separately from optional saved profiles. Clearing application or browser data may reset the catalog floor. No local inference executable is launched. The page does not request HTTP resources. One Windows test observed TCP connections in the combined host and WebView2 process tree, with none observed in two repeats. No process-level network isolation is claimed.

## Verification

Use an independently trusted project key. Expected public key SPKI DER SHA-256 is `1a152142f180aacf3508d5d66fc8200155ac12ec2918b1fc329682531187f717`. Verify a file's adjacent signature and the full release manifest with OpenSSL.

```sh
openssl dgst -sha256 -verify ModelAtlas-public.pem -signature SHA256.txt.sig SHA256.txt
openssl dgst -sha256 -verify ModelAtlas-public.pem -signature ModelAtlas-2.0-RC1.exe.sig ModelAtlas-2.0-RC1.exe
```

Expect “Verified OK”. Run `sha256sum -c SHA256.txt` on Linux, `shasum -a 256 -c SHA256.txt` on Mac, or compare `Get-FileHash` in PowerShell. The signatures cover project artifacts only. Operating-system vendor certification is separate.

