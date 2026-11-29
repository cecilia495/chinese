param(
    [string]$PublicUrl,
    [ValidateRange(1024, 65535)][int]$Port = 3000,
    [switch]$Setup,
    [switch]$LocalOnly
)

$ErrorActionPreference = 'Stop'
$app = $null
$tunnel = $null
Push-Location (Split-Path -Parent $PSScriptRoot)

function Run-Npm {
    & npm.cmd @args
    if ($LASTEXITCODE -ne 0) { throw "npm $($args -join ' ') failed." }
}

function Wait-Health([string]$BaseUrl, $Process) {
    for ($attempt = 0; $attempt -lt 12; $attempt++) {
        if ($Process.HasExited) { throw "The service for $BaseUrl exited." }
        try {
            $health = Invoke-RestMethod -Uri "$BaseUrl/api/health" -TimeoutSec 3 -Headers @{
                'ngrok-skip-browser-warning' = 'true'
            }
            if ($health.app -eq 'ok' -and $health.database -eq 'ok') { return }
        } catch {
            # The listener or tunnel may still be starting.
        }
        Start-Sleep -Seconds 1
    }
    throw "App and PostgreSQL health could not be verified at $BaseUrl."
}

try {
    if (-not (Test-Path -LiteralPath '.env.local' -PathType Leaf)) {
        throw 'Copy .env.example to .env.local and configure PostgreSQL, auth and speech services.'
    }
    $node = (Get-Command node.exe).Source
    & $node -e "if (+process.versions.node.split('.')[0] < 22) process.exit(1)"
    if ($LASTEXITCODE -ne 0) { throw 'Node.js 22 or later is required.' }

    $localUrl = "http://127.0.0.1:$Port"
    $env:BETTER_AUTH_URL = $localUrl
    if (-not $LocalOnly) {
        if ($PublicUrl -notmatch '^https://[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?(?:\.ngrok-free\.app|\.ngrok-free\.dev|\.ngrok\.app|\.ngrok\.dev)/?$') {
            throw 'Pass your assigned ngrok HTTPS origin using -PublicUrl.'
        }
        $PublicUrl = $PublicUrl.TrimEnd('/')
        $ngrok = (Get-Command ngrok.exe).Source
        $env:BETTER_AUTH_URL = $PublicUrl
        $env:AUTH_DISABLE_SIGNUP = 'true'
    }

    if ($Setup -or -not (Test-Path 'node_modules/next/dist/bin/next')) { Run-Npm ci }
    Run-Npm run db:migrate
    if ($LocalOnly) {
        Run-Npm run deploy:check -- --require-voice
    } else {
        Run-Npm run deploy:check -- --production --require-voice
    }
    if ($Setup -or -not (Test-Path '.next/BUILD_ID')) { Run-Npm run build }

    $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $Port)
    try { $listener.Start() } finally { $listener.Stop() }
    $app = Start-Process -FilePath $node -ArgumentList @(
        'node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', "$Port"
    ) -NoNewWindow -PassThru
    Wait-Health $localUrl $app

    if (-not $LocalOnly) {
        $tunnel = Start-Process -FilePath $ngrok -ArgumentList @(
            'http', $localUrl, "--url=$PublicUrl", '--inspect=false', '--log=stdout'
        ) -NoNewWindow -PassThru
        Wait-Health $PublicUrl $tunnel
        Write-Host "Pilot healthy: $PublicUrl/topics"
    } else {
        Write-Host "Local backend healthy: $localUrl/topics"
    }
    Write-Host 'Press Ctrl+C to stop the pilot.'
    while (-not $app.HasExited -and ($null -eq $tunnel -or -not $tunnel.HasExited)) {
        Start-Sleep -Seconds 1
    }
    throw 'A pilot process exited.'
} finally {
    foreach ($process in @($tunnel, $app)) {
        if ($null -ne $process -and -not $process.HasExited) {
            Stop-Process -Id $process.Id -ErrorAction SilentlyContinue
        }
    }
    Pop-Location
}
