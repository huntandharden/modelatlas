@echo off
setlocal
cd /d "%~dp0"
if not defined VCToolsInstallDir call "%ProgramFiles(x86)%\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvars64.bat" || exit /b 1
python ..\build.py || exit /b 1
rc /nologo app.rc || exit /b 1
cl /nologo /Brepro /d1trimfile:"%CD%\\" /std:c++17 /utf-8 /EHsc /O2 /MT /GS /guard:cf /sdl /W4 /WX /external:anglebrackets /external:W0 /I sdk\build\native\include main.cpp app.res /Fe:ModelAtlas-2.0-RC1.exe /link /SUBSYSTEM:WINDOWS /INCREMENTAL:NO /DYNAMICBASE /HIGHENTROPYVA /NXCOMPAT /CETCOMPAT /GUARD:CF /DEPENDENTLOADFLAG:0x800 /Brepro /MANIFEST:EMBED /MANIFESTUAC:"level='asInvoker' uiAccess='false'" sdk\build\native\x64\WebView2LoaderStatic.lib advapi32.lib user32.lib shell32.lib ole32.lib version.lib shlwapi.lib bcrypt.lib comdlg32.lib dxgi.lib
exit /b %errorlevel%
