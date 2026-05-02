@echo off
chcp 65001 >nul
echo ========================================
echo   GeoShare Docker 打包脚本
echo ========================================
echo.

:: 检查 Docker 是否安装
docker --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未检测到 Docker，请先安装 Docker Desktop
    echo 下载地址: https://www.docker.com/products/docker-desktop
    pause
    exit /b 1
)

echo [1/3] 正在构建 Docker 镜像...
docker build -t geoshare:latest .

if errorlevel 1 (
    echo [错误] Docker 构建失败！
    pause
    exit /b 1
)

echo.
echo [2/3] 正在标记镜像...
docker tag geoshare:latest geoshare:1.0.0

echo.
echo [3/3] 保存镜像为文件...
docker save -o geoshare-docker.tar geoshare:latest

echo.
echo ========================================
echo   打包完成！
echo ========================================
echo.
echo 生成的文件:
echo   - geoshare-docker.tar  (Docker 镜像文件)
echo   - Dockerfile           (镜像构建文件)
echo   - docker-compose.yml  (docker-compose 配置)
echo.
echo 部署到服务器:
echo   1. 上传 geoshare-docker.tar 到服务器
echo   2. 运行: docker load -i geoshare-docker.tar
echo   3. 运行: docker run -d -p 3000:3000 --name geoshare geoshare:latest
echo.
echo 或使用 docker-compose:
echo   1. 上传所有文件到服务器
echo   2. 运行: docker-compose up -d
echo.
pause
