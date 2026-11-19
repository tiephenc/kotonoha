@echo off
rem KOTONOHA V2 : lance le serveur local et ouvre l application. Se place a la racine du depot (dossier contenant tools\serve.mjs).
cd /d "%~dp0.."
if not exist tools\serve.mjs (echo tools\serve.mjs introuvable : placez v2\ETUDIER.cmd dans le depot KOTONOHA. & pause & exit /b 1)
start "" "http://127.0.0.1:8790/v2/index.html"
node tools/serve.mjs 8790
