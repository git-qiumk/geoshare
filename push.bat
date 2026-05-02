@echo off
chcp 65001 >nul
echo ========================================
echo   GeoShare 推送到 GitHub
echo ========================================
echo.

cd /d "%~dp0"

:: 获取仓库地址
set /p REPO="请输入你的 GitHub 仓库地址 (例如: https://github.com/你的用户名/geoshare.git): "

:: 添加远程仓库
git remote add origin %REPO%

:: 推送
git branch -M main
git push -u origin main

echo.
echo ========================================
echo   推送完成！
echo ========================================
echo.
echo 下一步：
echo 1. 访问 https://railway.app
echo 2. 用 GitHub 登录
echo 3. 点击 "New Project" → "Deploy from GitHub"
echo 4. 选择你的 geoshare 仓库
echo 5. Railway 会自动检测 Node.js 并部署！
echo.
pause
