@echo off
title QASRGO Backend
cd /d C:\OSPanel\home\QASRGO

echo ========================================
echo        QASRGO BACKENDNI ISHGA TUSHIRISH
echo ========================================
echo.

if not exist ".venv\Scripts\python.exe" (
    echo XATO: .venv topilmadi.
    echo Loyiha papkasi: C:\OSPanel\home\QASRGO
    pause
    exit /b 1
)

echo PostgreSQL ulanishi tekshirilmoqda...
".venv\Scripts\python.exe" manage.py check
if errorlevel 1 (
    echo.
    echo PostgreSQL ishlamayapti yoki ulanish sozlamasi xato.
    echo OSPanel-ni oddiy rejimda oching, keyin:
    echo PostgreSQL -^> PostgreSQL-16 -^> Switch on
    echo.
    pause
    exit /b 1
)

echo.
echo Backend ishga tushmoqda...
echo Frontend: http://127.0.0.1:8000/
echo Swagger:  http://127.0.0.1:8000/api/docs/
echo API:      http://127.0.0.1:8000/api/
echo Schema:   http://127.0.0.1:8000/api/schema/
echo.
start "QASRGO Frontend" http://127.0.0.1:8000/
".venv\Scripts\python.exe" manage.py runserver 127.0.0.1:8000

pause
