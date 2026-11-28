@echo off
title BUNKER: Omon Qolish - Server
cd /d "%~dp0"
echo [BUNKER] O'yin serveri ishga tushirilmoqda...
echo Brauzerda http://localhost:3001 ochiladi (to'xtatish uchun bu oynani yoping).
start "" "http://localhost:3001"
npm start
pause
