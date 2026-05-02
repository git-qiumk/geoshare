@echo off
chcp 65001 >nul
echo ========================================
echo   设置 Git 用户信息
echo ========================================
echo.

set /p USERNAME="请输入你的 GitHub 用户名: "
set /p EMAIL="请输入你的 GitHub 邮箱: "

git config --global user.name "%USERNAME%"
git config --global user.email "%EMAIL%"

echo.
echo 设置完成！
echo.
echo 现在重新运行 init-git.bat
echo.
pause
