<#
Publie sur GitHub la version de package.json, avec son APK : les apps installées la proposent alors.
  -Target  comme android-build.ps1 ; aarch64 par défaut
Le contenu n’est pas dans Git : l’APK se construit sur ce poste, à partir du commit déjà envoyé.
#>
param(
    [string[]]$Target = @('aarch64')
)

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$outgoing = Join-Path ([IO.Path]::GetTempPath()) "baiboly-release-$PID"
$notes = Join-Path $outgoing 'notes.txt'

Push-Location $root
try {
    $version = (Get-Content package.json -Raw | ConvertFrom-Json).version
    $tag = "v$version"
    if (git status --porcelain) { throw 'Des modifications ne sont pas enregistrées dans Git.' }
    git fetch --quiet --tags
    $commit = git rev-parse HEAD
    if ($commit -ne (git rev-parse '@{u}')) { throw "Le commit à publier n’est pas sur GitHub." }
    if (git tag --list $tag) { throw "La version $version est déjà publiée." }
    node (Join-Path $PSScriptRoot 'checked.mjs')
    if ($LASTEXITCODE -ne 0) { throw 'Ce commit n''a pas passé tous les contrôles.' }

    New-Item -ItemType Directory $outgoing | Out-Null
    node (Join-Path $PSScriptRoot 'notes.mjs') $version $notes
    if ($LASTEXITCODE -ne 0) { throw 'Nouveautés manquantes.' }

    & (Join-Path $PSScriptRoot 'android-build.ps1') -Target $Target
    $abis = @{ aarch64 = 'arm64'; armv7 = 'arm'; i686 = 'x86'; x86_64 = 'x86_64' }
    $packages = @(foreach ($name in $Target) {
        $abi = $abis[$name]
        $built = "src-tauri/gen/android/app/build/outputs/apk/$abi/release/app-$abi-release.apk"
        $package = Join-Path $outgoing "Baiboly-sy-Fihirana-$version-$abi.apk"
        Copy-Item $built $package
        $package
    })
    gh release create $tag @packages --target $commit --title "Baiboly sy Fihirana $version" --notes-file $notes
    if ($LASTEXITCODE -ne 0) { throw 'Publication en échec.' }
} finally {
    Pop-Location
    Remove-Item $outgoing -Recurse -ErrorAction Ignore
}
