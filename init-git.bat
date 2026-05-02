@echo off
chcp 65001 >nul
echo ========================================
echo   GeoShare Git 初始化脚本
echo ========================================
echo.

cd /d "%~dp0"

:: 检查 Git
where git >nul 2>&1
if errorlevel 1 (
    echo [错误] 未找到 Git，请确保已安装并重启电脑
    pause
    exit /b 1
)

:: 初始化仓库
git init

:: 添加所有文件
git add .

:: 初始提交
git commit -m "Initial commit: GeoShare 项目"

echo.
echo ========================================
echo   初始化完成！
echo ========================================
echo.
echo 下一步：
echo 1. 访问 https://github.com/new 创建仓库
echo 2. 仓库名填写: geoshare
echo 3. 不要勾选任何选项，直接点 "Create repository"
echo 4. 回来运行 push.bat
echo.
pause
