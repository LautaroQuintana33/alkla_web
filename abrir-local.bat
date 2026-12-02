@echo off
title ALKLA Urbano - Servidor Local (http://localhost:8080)
echo Iniciando servidor local para ALKLA Urbano en http://localhost:8080/ ...
echo Mantene esta ventana abierta mientras probas la web (cerrala para detenerlo).
echo.
start "" "http://localhost:8080/"
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$root = (Get-Location).Path; ^
   $listener = New-Object System.Net.HttpListener; ^
   $listener.Prefixes.Add('http://localhost:8080/'); ^
   $listener.Start(); ^
   $mime = @{ '.html'='text/html; charset=utf-8'; '.css'='text/css; charset=utf-8'; '.js'='application/javascript; charset=utf-8'; '.png'='image/png'; '.jpg'='image/jpeg'; '.jpeg'='image/jpeg'; '.webp'='image/webp'; '.svg'='image/svg+xml'; '.json'='application/json'; '.ico'='image/x-icon' }; ^
   Write-Host 'Servidor activo en http://localhost:8080/ (Ctrl+C para salir)' -ForegroundColor Green; ^
   try { ^
     while ($listener.IsListening) { ^
       $ctx = $listener.GetContext(); ^
       $rel = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/')); ^
       if ([string]::IsNullOrEmpty($rel)) { $rel = 'index.html' }; ^
       $path = Join-Path $root ($rel -replace '/', '\'); ^
       if (Test-Path $path -PathType Leaf) { ^
         $ext = [System.IO.Path]::GetExtension($path).ToLower(); ^
         $ctx.Response.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { 'application/octet-stream' }; ^
         $bytes = [System.IO.File]::ReadAllBytes($path); ^
         $ctx.Response.ContentLength64 = $bytes.Length; ^
         $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length); ^
       } else { ^
         $ctx.Response.StatusCode = 404; ^
       }; ^
       $ctx.Response.Close(); ^
     } ^
   } finally { $listener.Stop(); $listener.Close(); }"
