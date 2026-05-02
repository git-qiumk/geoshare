#!/bin/bash

echo "========================================"
echo "  GeoShare Docker 部署脚本"
echo "========================================"
echo ""

# 创建必要的目录
mkdir -p data uploads

# 构建并启动容器
docker-compose up -d --build

echo ""
echo "========================================"
echo "  部署完成！"
echo "========================================"
echo ""
echo "访问地址: http://localhost:3000"
echo "管理后台: http://localhost:3000/admin"
echo ""
echo "常用命令:"
echo "  查看日志: docker-compose logs -f"
echo "  停止服务: docker-compose down"
echo "  重启服务: docker-compose restart"
echo "  更新部署: docker-compose up -d --build"
echo ""
