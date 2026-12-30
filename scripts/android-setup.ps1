<#
Configure le projet généré par « pnpm tauri android init ». À relancer après chaque init.
  -JavaHome     JDK 21 utilisé par Gradle (par défaut : BAIBOLY_JAVA_HOME, puis JAVA_HOME)
  -KeystoreFile fichier de propriétés de signature : storeFile, storePassword, keyAlias, keyPassword
                (par défaut : BAIBOLY_KEYSTORE_PROPERTIES ; sans lui, l’APK release n’est pas signé)
  -Suffix       fin d’identifiant d’un APK d’essai, qui s’installe alors à côté de l’app publiée
#>
param(
    [string]$JavaHome = ($env:BAIBOLY_JAVA_HOME ?? $env:JAVA_HOME),
    [string]$KeystoreFile = $env:BAIBOLY_KEYSTORE_PROPERTIES,
    [string]$Suffix = ''
)

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$android = Join-Path $root 'src-tauri/gen/android'
$app = Join-Path $android 'app'
$res = Join-Path $app 'src/main/res'

if (-not (Test-Path $app)) { throw 'Projet Android absent : lancer « pnpm tauri android init ».' }
if (-not $JavaHome -or -not (Test-Path (Join-Path $JavaHome 'bin'))) {
    throw 'JDK 21 introuvable : passer -JavaHome ou définir BAIBOLY_JAVA_HOME.'
}

function Save-Text([string]$Path, [string]$Text) {
    [IO.File]::WriteAllText($Path, $Text)
}

function Set-GradleProperty([string]$Name, [string]$Value) {
    $path = Join-Path $android 'gradle.properties'
    $lines = @(Get-Content $path | Where-Object { $_ -notlike "$Name=*" })
    Save-Text $path ((($lines + "$Name=$Value") -join "`n") + "`n")
}

function Add-Block([string]$Text, [string]$Marker, [string]$Anchor, [string]$Block) {
    if ($Text.Contains($Marker)) { return $Text }
    $index = $Text.IndexOf($Anchor)
    if ($index -lt 0) { throw "Repère absent du projet Android : $Anchor" }
    return $Text.Insert($index + $Anchor.Length, $Block)
}

$escapedJavaHome = $JavaHome.TrimEnd('\', '/').Replace('\', '\\').Replace(':', '\:')
Set-GradleProperty 'org.gradle.java.home' $escapedJavaHome
Set-GradleProperty 'org.gradle.jvmargs' '-Xmx4g -XX:MaxMetaspaceSize=1g -Dfile.encoding=UTF-8'

if ($KeystoreFile) {
    Copy-Item $KeystoreFile (Join-Path $android 'keystore.properties') -Force
}

$gradlePath = Join-Path $app 'build.gradle.kts'
$gradle = (Get-Content $gradlePath -Raw).Replace("`r`n", "`n")
$gradle = Add-Block $gradle 'val keystoreProperties' "id(`"rust`")`n}`n" @'

val keystoreProperties = Properties().apply {
    val propFile = rootProject.file("keystore.properties")
    if (propFile.exists()) {
        propFile.inputStream().use { load(it) }
    }
}

'@
$gradle = Add-Block $gradle 'signingConfigs {' "namespace = `"mg.fihirana.baiboly`"`n" @'
    signingConfigs {
        if (!keystoreProperties.isEmpty) {
            create("release") {
                storeFile = file(keystoreProperties.getProperty("storeFile"))
                storePassword = keystoreProperties.getProperty("storePassword")
                keyAlias = keystoreProperties.getProperty("keyAlias")
                keyPassword = keystoreProperties.getProperty("keyPassword")
            }
        }
    }

'@
$gradle = Add-Block $gradle 'signingConfigs.findByName' "getByName(`"release`") {`n" @'
            signingConfig = signingConfigs.findByName("release")

'@
if ($Suffix) {
    $gradle = Add-Block $gradle "applicationIdSuffix = `".$Suffix`"" "getByName(`"release`") {`n" @"
            applicationIdSuffix = ".$Suffix"

"@
}
Save-Text $gradlePath $gradle

$manifestPath = Join-Path $app 'src/main/AndroidManifest.xml'
$manifest = (Get-Content $manifestPath -Raw).Replace("`r`n", "`n")
$manifest = Add-Block $manifest 'android:dataExtractionRules' "<application`n" @'
        android:dataExtractionRules="@xml/data_extraction_rules"
        android:fullBackupContent="@xml/backup_rules"

'@
Save-Text $manifestPath $manifest

foreach ($template in 'drawable/ic_launcher_background.xml', 'drawable-v24/ic_launcher_foreground.xml') {
    Remove-Item (Join-Path $res $template) -ErrorAction Ignore
}
Get-ChildItem $res -Recurse -Filter 'ic_launcher_foreground.png' | Remove-Item
Copy-Item (Join-Path $root 'src-tauri/icons/android/*') $res -Recurse -Force
Copy-Item (Join-Path $PSScriptRoot 'android/res/*') $res -Recurse -Force

Write-Output "Projet Android configuré (signature release : $([bool](Test-Path (Join-Path $android 'keystore.properties'))))."
