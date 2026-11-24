param([string]$Message)
. "$PSScriptRoot/delivery-common.ps1"
try { Invoke-Delivery 'github' $Message; exit 0 } catch { exit 1 }
