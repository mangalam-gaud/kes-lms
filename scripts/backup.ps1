# KES LMS Backup Script
param(
    [string]$BackupDir = "..\backups",
    [string]$DbName = "kes_lms",
    [string]$DbUser = "kes_lms",
    [string]$UploadsDir = "..\uploads"
)

$Date = Get-Date -Format "yyyyMMdd_HHmmss"
$Timestamp = Get-Date -Format "yyyyMMdd"

Write-Host "[Backup] Starting backup at $(Get-Date)"

# Create backup directory
New-Item -ItemType Directory -Path $BackupDir -Force | Out-Null

# Database backup
Write-Host "[Backup] Creating database backup..."
$DbFile = "$BackupDir\db_$Date.sql"
pg_dump -U $DbUser -d $DbName --no-owner > $DbFile
if ($LASTEXITCODE -eq 0) {
    Write-Host "[Backup] Database backup created: $DbFile"
} else {
    Write-Host "[ERROR] Database backup failed"
}

# Uploads backup
Write-Host "[Backup] Creating uploads backup..."
7z a -tzip "$BackupDir\uploads_$Date.zip" $UploadsDir -r
if ($LASTEXITCODE -eq 0) {
    Write-Host "[Backup] Uploads backup created"
} else {
    Write-Host "[ERROR] Uploads backup failed"
}

# Cleanup old backups (keep 30 days)
Get-ChildItem -Path $BackupDir -Filter "*.sql" | Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-30) } | Remove-Item
Get-ChildItem -Path $BackupDir -Filter "*.zip" | Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-30) } | Remove-Item

Write-Host "[Backup] Backup completed at $(Get-Date)"
