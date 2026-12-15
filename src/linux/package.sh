#!/bin/sh
set -eu
umask 022
src=$(cd "$(dirname "$0")/.." && pwd -P)
out=$1
mkdir -p "$out"
out=$(cd "$out" && pwd -P)
stage=$(mktemp -d)
echo "Build tree: $stage"
cd "$stage"
id=io.github.huntandharden.ModelAtlas
install_files() {
 mkdir -p "$1/bin" "$1/share/applications" "$1/share/icons/hicolor/256x256/apps"
 cp "$src/Model-Atlasi.html" "$1/bin/"
 sed "s/PAGE_DIGEST/$(sha256sum "$src/Model-Atlasi.html" | cut -d' ' -f1)/" "$src/linux/modelatlas.py" > "$1/bin/modelatlas"
 chmod 755 "$1/bin/modelatlas"
 cp "$src/linux/desktop" "$1/share/applications/$id.desktop"
 cp "$src/icon.png" "$1/share/icons/hicolor/256x256/apps/$id.png"
}
install_files deb/usr
mkdir -p deb/DEBIAN
cat > deb/DEBIAN/control <<'EOF'
Package: modelatlas
Version: 2.0~rc1
Architecture: amd64
Maintainer: ModelAtlas Project <noreply@users.noreply.github.com>
Depends: python3 (>= 3.9), python3-gi, gir1.2-gtk-4.0, libgtk-4-1 (>= 4.10), gir1.2-webkit-6.0
Section: utils
Priority: optional
Description: ModelAtlas offline model planner
EOF
deb/usr/bin/modelatlas --check
dpkg-deb --root-owner-group --build deb "$out/ModelAtlas-linux-amd64.deb"
install_files tree/files
cat >tree/metadata <<EOF
[Application]
name=$id
runtime=org.gnome.Platform/x86_64/50
sdk=org.gnome.Sdk/x86_64/50
command=modelatlas

[Context]
shared=ipc;
sockets=wayland;fallback-x11;
devices=dri;
EOF
mkdir -p tree/export
cp -r tree/files/share tree/export/
flatpak build-export --no-update-summary repo tree stable
flatpak build-bundle repo "$out/ModelAtlas-linux-x86_64.flatpak" "$id" stable
# Thin AppImage requires the same system WebKit, GTK and Python GI as the .deb.
if [ -n "${APP_RUNTIME:-}" ]; then
 echo "617aa77314d57c8b8e4fae9c3f0b35af7b30d5529cb69e98f64f92510ed98a46  $APP_RUNTIME" | sha256sum --check
 install_files AppDir/usr
 cp "$src/icon.png" "AppDir/$id.png"
 cp "$src/linux/desktop" "AppDir/$id.desktop"
 ln -s "$id.png" AppDir/.DirIcon
 ln -s usr/bin/modelatlas AppDir/AppRun
 mksquashfs AppDir app.sqfs -noappend -all-root -comp gzip -no-progress -processors 2
 cat "$APP_RUNTIME" app.sqfs > "$out/ModelAtlas-linux-x86_64.AppImage"
 chmod 755 "$out/ModelAtlas-linux-x86_64.AppImage"
fi
