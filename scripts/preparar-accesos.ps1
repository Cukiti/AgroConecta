. "$PSScriptRoot/delivery-common.ps1"
try { Invoke-Delivery 'accesos'; exit 0 } catch { exit 1 }
