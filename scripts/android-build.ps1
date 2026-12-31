<#
Construit l’APK Android. Sans option : APK release signé pour téléphones arm64.
  -Dev     APK debug, installable à côté de la version release
  -Target  aarch64 (défaut), armv7, x86_64, i686 ; plusieurs valeurs possibles
Les réglages mémoire passent par GRADLE_OPTS : ceux de ~/.gradle/gradle.properties l’emportent sur
ceux du projet, et R8 échoue en dessous de 512 Mo de Metaspace.
#>
param(
    [switch]$Dev,
    [string[]]$Target = @('aarch64'),
    [string[]]$TauriArgs = @()
)

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$previous = $env:GRADLE_OPTS
$env:GRADLE_OPTS = "$previous `"-Dorg.gradle.jvmargs=-Xmx4g -XX:MaxMetaspaceSize=1g -Dfile.encoding=UTF-8`"".Trim()
Push-Location $root
try {
    # Le manifeste d’un paquet porte sa version : une mise à jour compare plutôt ces copies (Shell.kt).
    $app = 'src-tauri/gen/android/app/src/main'
    $manifests = @{
        app    = "$app/AndroidManifest.xml"
        device = 'crates/tauri-plugin-device/android/src/main/AndroidManifest.xml'
    }
    New-Item "$app/assets/manifests" -ItemType Directory -Force | Out-Null
    foreach ($name in $manifests.Keys) {
        $text = (Get-Content $manifests[$name] -Raw).Replace("`r`n", "`n")
        Set-Content "$app/assets/manifests/$name.xml" $text -NoNewline
    }

    $mode = @(if ($Dev) { '--debug' })
    pnpm tauri android build --apk --split-per-abi @mode --target @Target @TauriArgs
    if ($LASTEXITCODE -ne 0) { throw 'Construction Android en échec.' }
    $variant = if ($Dev) { 'debug' } else { 'release' }
    Get-ChildItem "src-tauri/gen/android/app/build/outputs/apk/*/$variant/*.apk" |
        ForEach-Object { '{0}  {1:N1} Mo' -f $_.FullName, ($_.Length / 1MB) }
} finally {
    Pop-Location
    $env:GRADLE_OPTS = $previous
}
