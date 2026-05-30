@echo off
REM Double-click launcher for BranchShop. Bypasses PS execution policy.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start.ps1"
