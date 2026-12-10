@echo off
rem KOTONOHA : lance le serveur local et ouvre l application. Se place a la racine du depot (dossier contenant tools\serve.mjs).
cd /d "%~dp0"
if not exist tools\serve.mjs (echo tools\serve.mjs introuvable : placez ETUDIER.cmd a la racine du le depot KOTONOHA. & pause & exit /b 1)
start "" "http://127.0.0.1:8790/index.html"
node tools/serve.mjs 8790
