$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
New-Item -ItemType Directory -Force public | Out-Null
foreach($name in @('lessons-desktop.png','before-correction.png','after-correction.png','homework-desktop.png','play-A.wav')){Copy-Item "../evidence/repair/judging-live/$name" public -Force}
foreach($letter in @('C','D','E')){Copy-Item "../public/sample/$letter.wav" public -Force}
Copy-Item ../public/art/evaporation.jpg public -Force
Add-Type -AssemblyName System.Speech
$lines=@{
  opening='For students with dyslexia, copying homework while listening can mean missing a correction.'
  start='With permission, ClassCue listens. Here is the assignment.'
  result='Question two is optional. Only question three gets Friday.'
  reminder='One more thing to bring.'
  close='At home, the student can practise a private answer and mark the question complete.'
}
foreach($key in $lines.Keys){
  $voice=[System.Speech.Synthesis.SpeechSynthesizer]::new()
  try{
    $voice.SelectVoiceByHints([System.Speech.Synthesis.VoiceGender]::Female)
    $voice.Rate=0
    $voice.SetOutputToWaveFile((Join-Path $PWD "public/$key.wav"))
    $voice.Speak($lines[$key])
  }finally{$voice.Dispose()}
}

