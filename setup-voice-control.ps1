# OpenScope Voice Control Setup Script
# This script helps set up the environment for voice control with Gemini API

Write-Host "================================================" -ForegroundColor Cyan
Write-Host "  OpenScope Voice Control Setup" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""

# Check if .env file exists
$envFile = ".env"
if (Test-Path $envFile) {
    Write-Host "[OK] .env file already exists" -ForegroundColor Green
    $overwrite = Read-Host "Do you want to update it? (y/n)"
    if ($overwrite -ne "y") {
        Write-Host "Setup cancelled." -ForegroundColor Yellow
        exit
    }
}

# Get API key from user
Write-Host ""
Write-Host "Please enter your Gemini API Key:" -ForegroundColor Yellow
Write-Host "(Get one from: https://aistudio.google.com/app/apikey)" -ForegroundColor Gray
Write-Host ""
$apiKey = Read-Host "API Key"

if ([string]::IsNullOrWhiteSpace($apiKey)) {
    Write-Host "[ERROR] No API key provided. Setup cancelled." -ForegroundColor Red
    exit
}

# Validate API key format (basic check)
if (-not ($apiKey -match "^AIza[A-Za-z0-9_-]{35}$")) {
    Write-Host "[WARNING] API key format looks unusual." -ForegroundColor Yellow
    Write-Host "Expected format: AIzaSy... with 39 characters total" -ForegroundColor Gray
    $continue = Read-Host "Continue anyway? (y/n)"
    if ($continue -ne "y") {
        Write-Host "Setup cancelled." -ForegroundColor Yellow
        exit
    }
}

# Create .env file
$envContent = @"
# Gemini API Key for Voice Control
GEMINI_API_KEY=$apiKey

# Server port (optional, default is 3003)
PORT=3003
"@

$envContent | Out-File -FilePath $envFile -Encoding utf8 -NoNewline

Write-Host ""
Write-Host "[OK] .env file created successfully!" -ForegroundColor Green
Write-Host ""

# Check if .gitignore includes .env
$gitignoreFile = ".gitignore"
if (Test-Path $gitignoreFile) {
    $gitignoreContent = Get-Content $gitignoreFile -Raw
    if ($gitignoreContent -notmatch "\.env") {
        Write-Host "[INFO] Adding .env to .gitignore..." -ForegroundColor Yellow
        Add-Content -Path $gitignoreFile -Value "`n.env"
        Write-Host "[OK] .env added to .gitignore" -ForegroundColor Green
    } else {
        Write-Host "[OK] .env is already in .gitignore" -ForegroundColor Green
    }
}

Write-Host ""
Write-Host "================================================" -ForegroundColor Cyan
Write-Host "  Next Steps:" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "1. Install dependencies:" -ForegroundColor White
Write-Host "   npm install --legacy-peer-deps" -ForegroundColor Gray
Write-Host ""
Write-Host "2. Build the application:" -ForegroundColor White
Write-Host "   npm run build:dev" -ForegroundColor Gray
Write-Host ""
Write-Host "3. Start the server:" -ForegroundColor White
Write-Host "   npm start" -ForegroundColor Gray
Write-Host ""
Write-Host "4. Open in browser:" -ForegroundColor White
Write-Host "   http://localhost:3003" -ForegroundColor Gray
Write-Host ""
Write-Host "5. Enable voice control:" -ForegroundColor White
Write-Host "   Settings → Control Method → Voice" -ForegroundColor Gray
Write-Host ""
Write-Host "For detailed instructions, see:" -ForegroundColor Yellow
Write-Host "   docs/GEMINI_INTEGRATION_GUIDE.md" -ForegroundColor Cyan
Write-Host ""
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""

