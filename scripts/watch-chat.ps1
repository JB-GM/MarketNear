[CmdletBinding()]
param(
  [Parameter(Mandatory)][ValidatePattern('^[a-fA-F0-9]{24}$')][string]$InteractionId,
  [Parameter(Mandatory)][string]$Token,
  [string]$BaseUrl = 'http://127.0.0.1:3000'
)
$ErrorActionPreference = 'Stop'
$targetUri = [uri]$BaseUrl
if (-not $targetUri.IsLoopback -or $targetUri.Scheme -ne 'http' -or $targetUri.Query -or $targetUri.Fragment -or $targetUri.UserInfo -or $targetUri.AbsolutePath -ne '/') {
  throw 'Usar una URL HTTP local sin ruta ni credenciales.'
}
$after = $null
$epoch = $null
$messages = @{}
$headers = @{ Authorization = "Bearer $Token" }
Write-Output 'Chat de texto: consultas cada 4 segundos. Ctrl+C para terminar.'
while ($true) {
  $query = '?limit=100'
  if ($after) { $query += '&after=' + [uri]::EscapeDataString($after) }
  if ($epoch) { $query += '&epoch=' + [uri]::EscapeDataString($epoch) }
  try {
    $page = Invoke-RestMethod -Uri ($BaseUrl.TrimEnd('/') + '/api/interactions/' + $InteractionId + '/messages' + $query) -Headers $headers -TimeoutSec 10
  } catch {
    Write-Warning 'No se pudo consultar el chat; revisar sesión, permisos y conexión.'
    break
  }
  if ($page.reset) {
    $messages.Clear()
    Write-Output 'Servidor reiniciado: sincronizando conversación.'
  }
  foreach ($message in $page.messages) {
    if (-not $messages.ContainsKey($message.id) -or $messages[$message.id].updatedAt -ne $message.updatedAt) {
      $messages[$message.id] = $message
      $text = if ($message.deletedAt) { '[Mensaje eliminado]' } else { $message.text }
      Write-Output ("[{0}] {1}: {2}" -f $message.updatedAt, $message.senderId, $text)
    }
  }
  # PowerShell puede convertir ISO JSON a DateTime; conservar UTC y milisegundos en la URL.
  $after = if ($page.nextAfter -is [datetime]) {
    $page.nextAfter.ToUniversalTime().ToString("yyyy-MM-dd'T'HH:mm:ss.fff'Z'", [cultureinfo]::InvariantCulture)
  } elseif ($page.nextAfter -is [datetimeoffset]) {
    $page.nextAfter.UtcDateTime.ToString("yyyy-MM-dd'T'HH:mm:ss.fff'Z'", [cultureinfo]::InvariantCulture)
  } else { $page.nextAfter }
  $epoch = $page.epoch
  if (-not $page.hasMore) { Start-Sleep -Milliseconds 4000 }
}

