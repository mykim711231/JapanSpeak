param(
  [int]$MaxRuns = 40,
  [string]$Model = 'ollama-cloud/deepseek-v4.1-flash:1017',
  [switch]$ContinueSession
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

$state = Join-Path $root 'Doc\_autopilot.md'
$blocked = Join-Path $root 'Doc\_blocked.md'
$complete = Join-Path $root 'Doc\_complete.md'
$log = Join-Path $root 'autopilot.log'

if (-not (Test-Path $state)) { throw "상태 파일이 없습니다: $state" }
if (Test-Path $complete) { Write-Host '이미 완료 표시가 있습니다.'; exit 0 }

for ($run = 1; $run -le $MaxRuns; $run++) {
  if (Test-Path $blocked) { Write-Host '_blocked.md가 있어 중단합니다.'; break }
  if (Test-Path $complete) { Write-Host '완료 표시를 확인했습니다.'; break }

  $before = (Get-FileHash $state).Hash
  $prompt = @"
You are implementing JapanSpeak autonomously. Work only inside D:\_Git_PWA\JapanSpeak.
Read AGENTS.md, ../SPEAK_SERIES.md, Doc/_design.md, Doc/curriculum.md, Doc/Grammar/README.md, and Doc/_autopilot.md first.
Complete the next unchecked batch in Doc/_autopilot.md. Do not ask the user questions.
Use one batch of at most five lessons or one infrastructure slice per run.
Run npm run build and the relevant checks after the batch.
Do not commit or deploy. Do not modify ChinSpeak, ChinTalk, or EngSpeak.
Update Doc/_autopilot.md with the new state and next task before finishing.
If all completion criteria in Doc/_autopilot.md are met, write Doc/_complete.md.
If a decision, credential, or external review blocks progress, write Doc/_blocked.md with the exact blocker and stop.
Keep the response concise and report changed files and verification results.
"@

  $args = @('run', '--model', $Model, '--prompt', $prompt)
  if ($ContinueSession) { $args += '--continue' }

  Write-Host "autopilot run $run/$MaxRuns"
  & opencode @args 2>&1 | Tee-Object -FilePath $log -Append
  if ($LASTEXITCODE -ne 0) {
    Write-Host "opencode 실패: exit $LASTEXITCODE"
    break
  }

  $after = (Get-FileHash $state).Hash
  if ($before -eq $after) {
    Write-Host '상태 파일이 변경되지 않아 중단합니다.'
    break
  }
  Start-Sleep -Seconds 2
}

Write-Host "autopilot 종료. 로그: $log"
