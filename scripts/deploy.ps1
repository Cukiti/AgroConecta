# Same commit/CI/snapshot flow used by the double-click launcher.
. "$PSScriptRoot/delivery-common.ps1"
try { Invoke-Delivery 'principal'; exit 0 } catch { exit 1 }
