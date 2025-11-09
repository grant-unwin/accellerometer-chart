@echo off
echo ========================================
echo Accelerometer Visualizer - Firewall Setup
echo ========================================
echo.
echo This script will add a Windows Firewall rule to allow
echo incoming connections on port 3000.
echo.
echo You need to run this as Administrator!
echo.
pause

netsh advfirewall firewall add rule name="Accelerometer Visualizer - Port 3000" dir=in action=allow protocol=TCP localport=3000

if %errorlevel% == 0 (
    echo.
    echo ========================================
    echo SUCCESS! Firewall rule added.
    echo ========================================
    echo.
    echo Port 3000 is now accessible on your local network.
    echo You can now run 'npm start' and connect from mobile devices.
    echo.
) else (
    echo.
    echo ========================================
    echo FAILED! Please run this script as Administrator.
    echo ========================================
    echo.
    echo Right-click this file and select "Run as administrator"
    echo.
)

pause
