@echo off
setlocal
rem Read local memory and the first NVIDIA GPU. Create one new JSON beside this file.
set "ATLAS_DIR=%~dp0"
set "ATLAS_OPEN=0"
if "%~1"=="--open" set "ATLAS_OPEN=1"
if "%~1"=="--test" set "ATLAS_OPEN=2"
cd /d "%SystemRoot%\System32" || exit /b 1
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoLogo -NoProfile -NonInteractive -Command ^
 "$ErrorActionPreference='Stop';" ^
 "$os=Get-CimInstance -ClassName Win32_OperatingSystem -Property FreePhysicalMemory,TotalVisibleMemorySize;" ^
 "$cpu=(Get-CimInstance -ClassName Win32_Processor -Property Name | Select-Object -First 1).Name.Trim();" ^
 "$gpu='GPU'; $vt=0; $vf=0; $smi=Join-Path ([Environment]::SystemDirectory) 'nvidia-smi.exe';" ^
 "if(Test-Path -LiteralPath $smi){ $line=(& $smi '--query-gpu=name,memory.total,memory.free' '--format=csv,noheader,nounits' | Select-Object -First 1);" ^
 "if($line -match '^([^,]+),\s*(\d+),\s*(\d+)\s*$'){ $gpu=$Matches[1].Trim(); $vt=[double]$Matches[2]/1024; $vf=[double]$Matches[3]/1024 } };" ^
 "if(!$vt){Write-Host 'NVIDIA VRAM okunamadi. Gerekirse elle girin.'};" ^
 "$tools=@(foreach($tool in 'ollama','lms','llama-cli','llama-bench','docker','vllm'){if(Get-Command -Name $tool -CommandType Application -ErrorAction SilentlyContinue){$tool}});" ^
 "$data=@{cpu=$cpu;gpu=$gpu;rt=$os.TotalVisibleMemorySize/1MB;rf=$os.FreePhysicalMemory/1MB;vt=$vt;vf=$vf;tools=$tools;os='Windows'} | ConvertTo-Json -Compress;" ^
 "$path=Join-Path $env:ATLAS_DIR ('Donanim-'+(Get-Date -Format 'yyyyMMdd-HHmmss-fff')+'.json');" ^
 "$f=[IO.File]::Open($path,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write);try{$bytes=[Text.Encoding]::UTF8.GetBytes($data);$f.Write($bytes,0,$bytes.Length)}finally{$f.Dispose()};" ^
 "Write-Host 'ModelAtlas > Profil > JSON';Write-Host $path;" ^
 "if($env:ATLAS_OPEN -ne '0'){ $file=Join-Path $env:ATLAS_DIR 'Model-Atlasi.html'; if(!(Test-Path -LiteralPath $file)){throw 'Missing Model-Atlasi.html'};" ^
 "$url=([uri]$file).AbsoluteUri+'#device='+[Convert]::ToBase64String($bytes);if($env:ATLAS_OPEN -eq '1'){ $edge=Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe';if(Test-Path -LiteralPath $edge){Start-Process -FilePath $edge -ArgumentList $url}else{Start-Process -FilePath $url} }else{Write-Host 'URL prepared' $url.Length}}"
if errorlevel 1 (
 echo Olcum yapilamadi. HTML dosyasinda bellek degerlerini elle girebilirsiniz.
 if not "%~1"=="--test" pause
 exit /b 1
)
if "%~1"=="" pause
endlocal
