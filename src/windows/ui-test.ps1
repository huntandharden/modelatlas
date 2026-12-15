$ErrorActionPreference='Stop'
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes,System.Drawing
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public class WindowTest {
 [DllImport("user32.dll")] public static extern IntPtr GetDlgItem(IntPtr parent,int item);
 delegate bool Visitor(IntPtr h,IntPtr param);
 [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr h,Visitor cb,IntPtr p);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetClassName(IntPtr h,System.Text.StringBuilder n,int max);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern IntPtr SendMessage(IntPtr h,uint m,IntPtr w,System.Text.StringBuilder s);
 public static bool SetTarget(IntPtr dlg,string path){
   bool done=false;
   EnumChildWindows(dlg,delegate(IntPtr h,IntPtr p){
    var s=new System.Text.StringBuilder(512);GetClassName(h,s,512);
    if(s.ToString()=="Edit"){
     SendMessage(h,13,(IntPtr)512,s);
     if(s.ToString()=="ModelAtlas.json" || s.ToString()=="ModelAtlas"){
       done=SendMessage(h,12,IntPtr.Zero,new System.Text.StringBuilder(path))!=IntPtr.Zero;
       return false;
     }
    }
    return true;
   },IntPtr.Zero);
   return done;
 }
 [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hwnd,int type);
 [DllImport("user32.dll")] static extern IntPtr FindWindowEx(IntPtr parent,IntPtr child,string cls,string name);
 [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hwnd, out int id);
 public static IntPtr Owned(int pid){
   IntPtr h=IntPtr.Zero;int id;
   while((h=FindWindowEx(IntPtr.Zero,h,"ModelAtlasPortable",null))!=IntPtr.Zero){
    GetWindowThreadProcessId(h,out id);if(id==pid)return h;
   }
   return h;
 }
 [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr hwnd, IntPtr dc, uint flags);
 [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
 [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr hwnd,uint msg,IntPtr w,IntPtr l);
}
'@
[void][WindowTest]::SetProcessDPIAware()
$root=[System.Windows.Automation.AutomationElement]
$tree=[System.Windows.Automation.TreeScope]::Descendants
$inv=[System.Windows.Automation.InvokePattern]::Pattern
function FindControl($parent,$pattern){
 $deadline=(Get-Date).AddSeconds(5)
 do{
  $items=$parent.FindAll($tree,[System.Windows.Automation.Condition]::TrueCondition)
  foreach($item in $items){if($item.Current.Name -match $pattern -and $item.Current.ControlType.ProgrammaticName -eq 'ControlType.Button'){return $item}}
  Start-Sleep -Milliseconds 150
 }while((Get-Date) -lt $deadline)
 $items | Where-Object {$_.Current.ControlType.ProgrammaticName -eq 'ControlType.Button'} | ForEach-Object {$_.Current.Name} | Select-Object -First 25 | Out-Host
 throw "Not found $pattern"
}
function InvokeControl($parent,$pattern){
 $el=FindControl $parent $pattern
 Write-Host $pattern
 $patternObj=$null
 if($el.TryGetCurrentPattern($inv,[ref]$patternObj)){$patternObj.Invoke()}
 elseif($el.TryGetCurrentPattern([System.Windows.Automation.TogglePattern]::Pattern,[ref]$patternObj)){$patternObj.Toggle()}
 else{$el.GetCurrentPattern([System.Windows.Automation.LegacyIAccessiblePattern]::Pattern).DoDefaultAction()}
 Start-Sleep -Milliseconds 500
}
function TestConnections {
 $kids=Get-CimInstance Win32_Process -Filter "Name='msedgewebview2.exe'" -Property ProcessId,ParentProcessId
 $ids=@($p.Id)
 do {
  $last=$ids.Count
  foreach($child in $kids){if($child.ParentProcessId -in $ids -and $child.ProcessId -notin $ids) {$ids+=$child.ProcessId}}
 }while($last -lt $ids.Count)
 $script:webmax=[Math]::Max($script:webmax,($ids.Count-1))
 $script:states+=@(Get-NetTCPConnection | Where-Object {$_.OwningProcess -in $ids} | ForEach-Object {
  $name=if($_.OwningProcess -eq $p.Id){'host'}else{'WebView2'}
  $scope=if($_.RemoteAddress -in @('127.0.0.1','::1')){'loopback'}elseif($_.RemotePort -eq 0){'local'}else{'remote'}
  "$name/$($_.State)/$scope/$($_.RemotePort)"
 })
 $script:count++
}
$count=0;$webmax=0;$states=@()
$dir=Join-Path $PSScriptRoot ('isolated test '+[guid]::NewGuid().ToString('N'))
New-Item -Type Directory -Path $dir | Out-Null
$exe=Join-Path $dir 'ModelAtlas-2.0-RC1.exe'
Copy-Item (Join-Path $PSScriptRoot 'ModelAtlas-2.0-RC1.exe') $exe
$file=Join-Path $dir 'test.json'
$p=Start-Process -FilePath $exe -WorkingDirectory $dir -PassThru -WindowStyle Hidden
try{
 $h=[IntPtr]::Zero
 for($i=0;$i -lt 40 -and !$h.ToInt64();$i++){Start-Sleep -Milliseconds 200;$h=[WindowTest]::Owned($p.Id)}
 if(!$h.ToInt64()){throw 'No app window'}
 [void][WindowTest]::ShowWindow($h,4)
 $win=$root::FromHandle($h)
 TestConnections
 $example=FindControl $win 'Try the sample'
 Start-Sleep -Milliseconds 350
 $size=$win.Current.BoundingRectangle
 $bitmap=New-Object Drawing.Bitmap([int]$size.Width,[int]$size.Height)
 $graphics=[Drawing.Graphics]::FromImage($bitmap)
 $dc=$graphics.GetHdc()
 try{[void][WindowTest]::PrintWindow($h,$dc,2)}finally{$graphics.ReleaseHdc($dc)}
 $thumb=$bitmap.GetThumbnailImage(875,[int](875*$size.Height/$size.Width),$null,[intptr]::Zero)
 $thumb.Save((Join-Path $PSScriptRoot 'preview.png'),[Drawing.Imaging.ImageFormat]::Png)
 $graphics.Dispose();$thumb.Dispose();$bitmap.Dispose()
 $example.GetCurrentPattern($inv).Invoke()
 Start-Sleep -Milliseconds 500
 for($i=0;$i -lt 8;$i++){TestConnections;Start-Sleep -Milliseconds 400}
 InvokeControl $win 'All tools'
 TestConnections
 InvokeControl $win '^Reports'
 InvokeControl $win '^JSON$'
 $condition=New-Object System.Windows.Automation.PropertyCondition($root::ProcessIdProperty,$p.Id)
 $dialog=$null
 for($i=0;$i -lt 20 -and !$dialog;$i++){
  Start-Sleep -Milliseconds 200
  $dialog=$root::RootElement.FindAll([System.Windows.Automation.TreeScope]::Children,$condition) | Where-Object {$_.Current.ClassName -eq '#32770'} | Select-Object -First 1
  if(!$dialog){$dialog=$win.FindFirst($tree,(New-Object System.Windows.Automation.PropertyCondition($root::ClassNameProperty,'#32770')))}
 }
 if(!$dialog){throw 'Missing native Save dialog'}
 try{
  Start-Sleep -Milliseconds 650
  if(![WindowTest]::SetTarget([IntPtr]$dialog.Current.NativeWindowHandle,$file)){throw 'No matching native filename field'}
  $ok=[WindowTest]::GetDlgItem([IntPtr]$dialog.Current.NativeWindowHandle,1)
  if(!$ok.ToInt64()){throw 'No native confirmation button'}
  [void][WindowTest]::PostMessage($ok,245,[IntPtr]::Zero,[IntPtr]::Zero)
  Start-Sleep -Milliseconds 450
  Write-Host 'Dialog open' ([bool]$win.FindFirst($tree,(New-Object System.Windows.Automation.PropertyCondition($root::ClassNameProperty,'#32770'))))
  for($i=0;$i -lt 40 -and !(Test-Path -LiteralPath $file);$i++){Start-Sleep -Milliseconds 200}
  $saved=Get-Content -LiteralPath $file -Raw -Encoding UTF8 | ConvertFrom-Json
  if($saved.CPU -or $saved.GPU -or !$saved.Model -or !$saved.ModelAtlas){throw 'Bad export'}
  'Portable single file, sample profile and native JSON export PASS'
  TestConnections
  "TCP checks=$count max WebView2 children=$webmax states=$(($states | Sort-Object -Unique) -join ',')"
 }finally{try{$dialog.GetCurrentPattern([System.Windows.Automation.WindowPattern]::Pattern).Close()}catch{}}
}finally{
 if($h.ToInt64()){[void][WindowTest]::PostMessage($h,16,[IntPtr]::Zero,[IntPtr]::Zero)}
 'Exited='+$p.WaitForExit(3000)
}
