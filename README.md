# GeoShare - 地理数据共建共享平台 + 3D 娃娃机游戏

![GeoShare Logo](https://via.placeholder.com/400x100/0A1628/00D9FF?text=GeoShare)

GeoShare 是一个融合游戏化体验的地理数据共建共享平台。用户通过简单的邮箱登录即可参与，通过上传地理数据获得"地理币"，在充满趣味的 3D 娃娃机游戏中消耗地理币来抓取数据文件。

## 功能特性

### 🎮 3D 娃娃机游戏
- 使用 Three.js 构建的精美 3D 娃娃机场景
- 透明玻璃柜内漂浮着代表数据文件的"数据娃娃"
- 简单的抓取动画（下降、合拢、上升）
- **普通模式**: 消耗 1 地理币，有 70% 成功率
- **作弊模式**: 消耗 3 地理币，可直接选择任意娃娃
- **摇一摇**: 免费重新排列娃娃位置

### 👤 用户系统
- 极简邮箱登录（无需密码）
- 首次登录获得 5 初始地理币
- 每日登录奖励 1 地理币
- 保持登录状态

### 📤 数据上传与地理币经济
- 支持 .geojson, .csv, .zip 等地理数据格式
- 每上传一个有效文件获得 1 地理币
- 自动检测重复文件，防止刷币
- 文件存储在本地 uploads 目录

### 💾 数据下载
- 在"我的资产"中查看抓取到的数据
- 下载文件消耗 3 地理币

### 📊 访问统计
- 今日访问人数（每日重置）
- 本周访问人数
- 总访问人数

### 🛡️ 后台管理
- 管理员账号登录 (admin@geoshare.com / admin123)
- 查看所有用户及地理币余额
- 管理所有上传的数据文件
- 编辑/删除数据

## 技术栈

- **前端**: HTML5 + CSS3 + JavaScript (原生)
- **3D 引擎**: Three.js r128
- **后端**: Node.js + Express
- **数据库**: SQLite (better-sqlite3)
- **文件存储**: 本地 uploads 目录

## 快速开始

### 环境要求
- Node.js 18+
- npm

### 安装步骤

1. **克隆或下载项目**
```bash
cd geoshare
```

2. **安装依赖**
```bash
npm install
```

3. **启动服务器**
```bash
npm start
```

4. **访问应用**
- 主应用: http://localhost:3000
- 管理后台: http://localhost:3000/admin

### 默认账号
- **管理员邮箱**: admin@geoshare.com
- **管理员密码**: admin123

## 项目结构

```
geoshare/
├── app.js              # Express 服务器主程序
├── database.js         # SQLite 数据库初始化及操作
├── package.json        # 项目配置
├── SPEC.md             # 设计规范文档
├── README.md           # 项目说明
├── deploy.sh           # 部署脚本
├── geoshare.db        # SQLite 数据库文件（自动生成）
├── public/
│   ├── index.html     # 主页面
│   ├── admin.html     # 管理后台
│   ├── css/
│   │   └── style.css  # 主样式
│   └── js/
│       ├── api.js      # API 调用封装
│       ├── auth.js     # 认证状态管理
│       ├── game.js     # 3D 娃娃机游戏
│       └── main.js     # 主程序逻辑
└── uploads/            # 上传文件存储目录（自动创建）
```

## API 接口

### 认证相关
| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/auth/login` | POST | 用户登录/注册 |
| `/api/auth/me` | GET | 获取当前用户信息 |
| `/api/auth/logout` | POST | 用户登出 |

### 用户相关
| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/user/profile` | GET | 获取用户个人资料 |
| `/api/user/daily-bonus` | POST | 领取每日奖励 |

### 数据相关
| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/data/upload` | POST | 上传数据文件 |
| `/api/data/pool` | GET | 获取公共数据池 |
| `/api/data/my-assets` | GET | 获取用户资产 |
| `/api/data/grab` | POST | 抓取数据 |
| `/api/data/shake` | GET | 摇一摇 |
| `/api/data/:id/download` | GET | 下载数据文件 |

### 统计相关
| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/stats/visitors` | GET | 获取访问统计 |

### 管理后台
| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/admin/login` | POST | 管理员登录 |
| `/api/admin/users` | GET | 获取所有用户 |
| `/api/admin/data` | GET | 获取所有数据文件 |
| `/api/admin/data/:id` | PUT | 更新数据文件 |
| `/api/admin/data/:id` | DELETE | 删除数据文件 |

## 部署到腾讯云

### 方案一：手动部署

1. **购买腾讯云服务器**
   - 推荐配置: 2核2G Ubuntu 20.04
   - 开放 80 和 443 端口

2. **连接服务器**
```bash
ssh root@your_server_ip
```

3. **安装必要软件**
```bash
# 安装 Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt install -y nodejs

# 安装 Nginx
apt install -y nginx

# 安装 PM2
npm install -g pm2
```

4. **上传项目文件**
```bash
# 使用 scp 上传
scp -r ./geoshare root@your_server_ip:/var/www/
```

5. **配置并启动**
```bash
cd /var/www/geoshare
npm install
mkdir uploads && chmod 777 uploads

# 使用 PM2 启动
pm2 start app.js --name geoshare
pm2 startup
pm2 save
```

6. **配置 Nginx 反向代理**
```nginx
server {
    listen 80;
    server_name your_domain.com;

    client_max_body_size 100M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

7. **配置 SSL（可选但推荐）**
```bash
# 安装 Certbot
apt install -y certbot python3-certbot-nginx

# 获取 SSL 证书
certbot --nginx -d your_domain.com
```

### 方案二：使用部署脚本

```bash
# 下载项目到服务器
git clone <your_repo_url> /var/www/geoshare
cd /var/www/geoshare

# 运行部署脚本
chmod +x deploy.sh
./deploy.sh
```

### 防火墙配置

```bash
# 开放端口
ufw allow 22/tcp    # SSH
ufw allow 80/tcp    # HTTP
ufw allow 443/tcp   # HTTPS

# 启用防火墙
ufw enable
```

## 游戏规则

### 经济系统
| 操作 | 地理币变化 |
|------|-----------|
| 首次注册 | +5 |
| 上传数据 | +1 |
| 普通抓取 | -1 |
| 作弊抓取 | -3 |
| 下载数据 | -3 |
| 每日登录 | +1 |

### 抓取成功率
- 普通模式: 70%
- 作弊模式: 100%

## 环境变量

| 变量名 | 默认值 | 说明 |
|--------|--------|------|
| `PORT` | 3000 | 服务器端口 |
| `NODE_ENV` | development | 运行环境 |

## 常见问题

### Q: 上传文件大小限制是多少？
A: 默认限制 50MB，可在 multer 配置中修改。

### Q: 如何重置管理员密码？
A: 直接修改数据库中的 `password_hash` 字段，或使用 bcrypt 重新生成。

### Q: 数据库文件丢失怎么办？
A: 重新运行 `npm start`，数据库会自动创建。

## 许可证

MIT License

## 贡献

欢迎提交 Issue 和 Pull Request！
