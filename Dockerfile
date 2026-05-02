# Node.js 基础镜像
FROM node:18-alpine

# 设置工作目录
WORKDIR /app

# 先复制 package.json
COPY package*.json ./

# 安装依赖
RUN npm install --production

# 复制其他文件
COPY . .

# 暴露端口
EXPOSE 3000

# 健康检查
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/ || exit 1

# 启动命令
CMD ["node", "app.js"]
