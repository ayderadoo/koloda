# Рисует логотип бота 640x640 (JPG) в стиле значка приложения: две карты и звезда.
Add-Type -AssemblyName System.Drawing
$S = 640
$bmp = New-Object System.Drawing.Bitmap $S, $S
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = 'AntiAlias'

function C($hex, $a = 255) { $c = [System.Drawing.ColorTranslator]::FromHtml($hex); [System.Drawing.Color]::FromArgb($a, $c) }
function RoundRect([double]$x, [double]$y, [double]$w, [double]$h, [double]$r) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $p.AddArc($x, $y, 2*$r, 2*$r, 180, 90); $p.AddArc($x+$w-2*$r, $y, 2*$r, 2*$r, 270, 90)
  $p.AddArc($x+$w-2*$r, $y+$h-2*$r, 2*$r, 2*$r, 0, 90); $p.AddArc($x, $y+$h-2*$r, 2*$r, 2*$r, 90, 90)
  $p.CloseFigure(); $p
}
function Star4([double]$cx, [double]$cy, [double]$outer, [double]$inner) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $pts = @()
  for ($i = 0; $i -lt 8; $i++) { $a = [Math]::PI/4*$i - [Math]::PI/2; $rr = if ($i % 2) { $inner } else { $outer }; $pts += New-Object System.Drawing.PointF ($cx + $rr*[Math]::Cos($a)), ($cy + $rr*[Math]::Sin($a)) }
  $p.AddPolygon($pts); $p
}

# фон: глубокий фиолетовый с мягким свечением
$g.Clear((C '#120c2e'))
$glow = New-Object System.Drawing.Drawing2D.GraphicsPath
$glow.AddEllipse(-60, -40, 760, 720)
$pg = New-Object System.Drawing.Drawing2D.PathGradientBrush $glow
$pg.CenterColor = (C '#4a2fb0'); $pg.SurroundColors = @((C '#120c2e'))
$g.FillPath($pg, $glow)

# мелкие звёзды
$rnd = New-Object System.Random 7
for ($i = 0; $i -lt 40; $i++) { $x = $rnd.Next(30, 610); $y = $rnd.Next(30, 610); $s = $rnd.Next(2, 6); $g.FillRectangle((New-Object System.Drawing.SolidBrush (C '#ffffff' $rnd.Next(60, 200))), $x, $y, $s, $s) }

# задняя карта
$g.TranslateTransform(270, 340); $g.RotateTransform(-16)
$shadow = RoundRect -118 -168 236 336 34
$g.FillPath((New-Object System.Drawing.SolidBrush (C '#000000' 90)), $shadow)
$back = RoundRect -125 -178 236 336 34
$g.FillPath((New-Object System.Drawing.SolidBrush (C '#8066fc')), $back)
$g.ResetTransform()

# передняя карта
$g.TranslateTransform(370, 300); $g.RotateTransform(11)
$g.FillPath((New-Object System.Drawing.SolidBrush (C '#000000' 110)), (RoundRect -112 -152 236 336 34))
$front = RoundRect -118 -168 236 336 34
$lg = New-Object System.Drawing.Drawing2D.LinearGradientBrush (New-Object System.Drawing.PointF -118, -168), (New-Object System.Drawing.PointF 118, 168), (C '#e6deff'), (C '#a996ff')
$g.FillPath($lg, $front)
$g.DrawPath((New-Object System.Drawing.Pen (C '#100e25'), 7), $front)
$g.DrawPath((New-Object System.Drawing.Pen (C '#ffffff' 120), 3), (RoundRect -100 -150 200 300 24))
$g.FillPath((New-Object System.Drawing.SolidBrush (C '#4932ad')), (Star4 0 0 92 20))
$g.FillPath((New-Object System.Drawing.SolidBrush (C '#ffd65c')), (Star4 62 -104 26 6))
$g.ResetTransform()

$out = Join-Path $PSScriptRoot 'logo.jpg'
$enc = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$ep = New-Object System.Drawing.Imaging.EncoderParameters 1
$ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), 95L
$bmp.Save($out, $enc, $ep)
$g.Dispose(); $bmp.Dispose()
Write-Host "Логотип: $out"
