# Building ModelAtlas 2.0 RC1

These sources contain the common planner, fixed signed catalog, platform hosts and acceptance tests. Project private keys are not distributed. Rebuilding a binary does not sign it. All build commands assume a new working directory containing this archive's files.

1. Run `python build.py` with Python 3.10+ from this directory. Compare the output with the released HTML digest. Changes to the catalog require a reviewed update of the pinned SHA-256, version, timestamp and public key. Do not replace the production trust anchor on an untrusted update.
2. For the browser test use Node.js, a local Playwright installation and Microsoft Edge, then `node acceptance.cjs`. The tests use synthetic profiles and a signed checksum fixture and save two screenshots. Do not include test directories in releases.
3. To compile Windows x64 use Visual Studio Build Tools 2022 with MSVC 14.44 and Windows SDK 10.0.26100.0. Extract the Microsoft.Web.WebView2 NuGet package to windows/sdk and run windows/build.cmd. Run the EXE with `--self-test` to request a real local measurement. Code 0 indicates pass. Code 32 means the non-GPU checks passed without available NVIDIA counters. The optional ui-test.ps1 expects an English clean profile. It opens a test copy and saves a redacted sample in a separate folder.

```powershell
Set-Location windows
$pkg = 'microsoft.web.webview2.1.0.4370.26.nupkg'
Invoke-WebRequest "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.4370.26/$pkg" -OutFile $pkg
if ((Get-FileHash $pkg).Hash -ne '1C0DACAC84B70109B3FD42F90C53A0BA942ABC3A87590D7A4E0CCD86E4A06CF4') { throw 'Wrong SDK' }
dotnet nuget verify $pkg --all
if ($LASTEXITCODE -ne 0) { throw 'Signature verification failed' }
Expand-Archive -LiteralPath $pkg -DestinationPath sdk
.\build.cmd
```

4. Linux x86_64 packaging uses `sh linux/package.sh /absolute/path/to/output` with dpkg-deb, Flatpak and GTK 4.10+, Python GI and WebKit 6.0. Provide an absolute APP_RUNTIME file matching the SHA-256 pinned in package.sh for the optional thin AppImage. The official AppImage/type2-runtime asset was runtime-x86_64 from the continuous release. A different digest requires independent review. The script also requires mksquashfs. Test the installed launcher with `--check` to check the embedded page and hardware snapshot, or `--self-test` to include WebKit UI rendering. Flatpak uses GNOME 50 with access to graphics and display, no home or network grant.
5. Mac browser launcher builds with `python mac/package.py ModelAtlas-macOS-Universal.zip` using Go 1.27.4 and Python. The launcher uses no third-party Go dependencies. For the separate Apple Silicon native source use `sh mac/build.sh` on macOS 14+ with Xcode tools and Python. The script produces a local test build. Distribution requires real Mac tests, Developer ID, hardened runtime verification, notarization and stapling. Do not distribute a development build as an approved Mac application.

The source archive carries WebView2 notices in windows/notices.txt. The Linux AppImage runtime is distributed separately from this source and covered by its upstream license. Its exact runtime binary and matching upstream notices are identified in the distribution inventory.

