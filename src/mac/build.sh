#!/bin/sh
# Local build only. This script never submits a package or calls a network service.
set -eu
umask 077
cd "$(dirname "$0")"
work=$(mktemp -d "${TMPDIR:-/tmp}/ModelAtlas.XXXXXX")
app="$work/ModelAtlas.app"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
cp Info.plist "$app/Contents"
cp ../Model-Atlasi.html "$app/Contents/Resources/"
hash=$(shasum -a 256 ../Model-Atlasi.html | awk '{print $1}')
sed "s/PAGE_DIGEST/$hash/" ModelAtlas.swift > "$work/main.swift"
python3 -c 'from package import icns;import sys;open(sys.argv[1],"wb").write(icns)' "$app/Contents/Resources/ModelAtlas.icns"
xcrun swiftc -swift-version 5 -O -target arm64-apple-macos14.0 "$work/main.swift" -o "$app/Contents/MacOS/ModelAtlas"
codesign --force --sign "${SIGN_IDENTITY:--}" --options runtime --entitlements entitlements.plist "$app"
codesign --verify --strict --verbose "$app"
hdiutil create -quiet -srcfolder "$app" -format UDZO "$work/ModelAtlas.dmg"
printf 'Local build in %s\n' "$work"
