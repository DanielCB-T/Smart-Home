<#
  Prepara SmartHome para usarse desde otros dispositivos de la misma red local (LAN).
  Ejecutar en PowerShell como administrador, en la carpeta del proyecto:
      .\scripts\acceso-lan.ps1
  Puede ejecutarse en cada red nueva: solo crea reglas de firewall si faltan y muestra la IP actual.
#>
$ErrorActionPreference = 'Stop'

$reglas = @(
  @{ Nombre = 'SmartHome frontend'; Puerto = 5173 },
  @{ Nombre = 'SmartHome API';      Puerto = 3001 },
  @{ Nombre = 'SmartHome Mailpit';  Puerto = 8025 }
)
foreach ($r in $reglas) {
  if (-not (Get-NetFirewallRule -DisplayName $r.Nombre -ErrorAction SilentlyContinue)) {
    New-NetFirewallRule -DisplayName $r.Nombre -Direction Inbound -Protocol TCP `
      -LocalPort $r.Puerto -Action Allow -Profile Any | Out-Null
    Write-Host "Regla creada: $($r.Nombre) (puerto $($r.Puerto))"
  }
}

# IP de la red activa (la que tiene puerta de enlace predeterminada).
$ip = (Get-NetIPConfiguration |
  Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up' } |
  Select-Object -First 1).IPv4Address.IPAddress

Write-Host ''
Write-Host "Esta computadora:    http://localhost:5173"
Write-Host "Otros dispositivos:  http://${ip}:5173   (misma red Wi-Fi o cable)"
Write-Host "Documentación API:   http://${ip}:3001/docs"
Write-Host "Correos (Mailpit):   http://${ip}:8025"
