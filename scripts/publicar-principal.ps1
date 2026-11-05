. "$PSScriptRoot/delivery-common.ps1"
try { Invoke-Delivery 'principal'; exit 0 } catch { exit 1 }
