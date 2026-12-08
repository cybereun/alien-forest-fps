$ErrorActionPreference='Stop'
$root=$PSScriptRoot
$url='http://127.0.0.1:8788/'
$healthy=$false
try { $state=Invoke-RestMethod ($url+'__xeno_health') -TimeoutSec 2; $healthy=$state.game -eq 'xeno-forest-vanguard' -and $state.root -eq $root } catch {}
if(!$healthy){
    $python=(Get-Command python.exe -ErrorAction SilentlyContinue).Source
    if(!$python){throw 'Python 3 is required. Install Python, then run this launcher again.'}
    $script=Join-Path $root 'tools\serve.py'
    Start-Process -FilePath $python -ArgumentList ('"'+$script+'"') -WorkingDirectory $root -WindowStyle Hidden
    for($i=0;$i -lt 30;$i++){
        Start-Sleep -Milliseconds 250
        try {$state=Invoke-RestMethod ($url+'__xeno_health') -TimeoutSec 1;if($state.game -eq 'xeno-forest-vanguard' -and $state.root -eq $root){$healthy=$true;break}}catch{}
    }
}
if(!$healthy){throw 'Port 8788 is occupied or the game server did not start.'}
Start-Process $url
