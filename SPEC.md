# GeoShare - 地理数据共享网站 + 3D 娃娃机游戏

## 1. Concept & Vision

GeoShare 是一个融合游戏化体验的地理数据共建共享平台。用户通过简单的邮箱登录即可参与，通过上传地理数据获得"地理币"，在充满趣味的 3D 娃娃机游戏中消耗地理币来抓取数据文件。整体风格融合科技感与游戏感，让数据共享变得像玩游戏一样有趣。

## 2. Design Language

### 2.1 Aesthetic Direction
赛博朋克风格 + 透明玻璃质感，呼应娃娃机的玻璃柜设计。深邃的深蓝色夜空背景配合霓虹发光效果，营造科技感游戏厅氛围。

### 2.2 Color Palette
```
Primary:      #00D9FF (电光蓝 - 主色调)
Secondary:    #FF6B9D (樱花粉 - 强调色)
Accent:       #FFD93D (金币黄 - 货币/奖励)
Background:   #0A1628 (深空蓝)
Surface:      #1A2744 (卡片背景)
Glass:        rgba(255,255,255,0.05) (玻璃效果)
Text Primary: #FFFFFF
Text Secondary: #8B9DC3
Success:      #00FF88
Warning:      #FF9F43
Error:        #FF6B6B
```

### 2.3 Typography
- 主标题: 'Orbitron', sans-serif (科技感)
- 正文: 'Rajdhani', sans-serif (现代几何)
- 中文回退: 'Noto Sans SC', sans-serif

### 2.4 Spatial System
- 基础单位: 8px
- 间距序列: 8, 16, 24, 32, 48, 64px
- 圆角: 小元素 4px, 卡片 12px, 按钮 8px
- 阴影: 多层发光阴影营造霓虹效果

### 2.5 Motion Philosophy
- 入场动画: 从下方滑入 + 淡入，stagger 100ms
- 悬停效果: 轻微上浮 + 发光增强
- 按钮点击: 缩放 0.95 + 发光脉冲
- 3D 娃娃机: 平滑的爪子升降动画，抓取时的物理摆动

### 2.6 Visual Assets
- 图标: Lucide Icons (线性风格)
- 3D 模型: Three.js 几何体 + 发光材质
- 装饰: CSS 网格背景、粒子效果、扫描线动画

## 3. Layout & Structure

### 3.1 页面结构

```
┌─────────────────────────────────────────────────────┐
│  Header: Logo + 地理币余额 + 用户信息 + 管理入口    │
├─────────────────────────────────────────────────────┤
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │                                             │   │
│  │           3D 娃娃机游戏区域                  │   │
│  │         (占据主视觉区域 60%)                 │   │
│  │                                             │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐           │
│  │ 摇一摇   │ │ 普通抓取  │ │ 作弊模式  │           │
│  │  (免费)  │ │  (1币)   │ │  (3币)   │           │
│  └──────────┘ └──────────┘ └──────────┘           │
│                                                     │
├─────────────────────────────────────────────────────┤
│  Tab 导航: [游戏] [我的资产] [排行榜]               │
├─────────────────────────────────────────────────────┤
│  底部: 访问统计 | 版权信息                          │
└─────────────────────────────────────────────────────┘
```

### 3.2 响应式策略
- Desktop (>1024px): 娃娃机居中，UI 悬浮于两侧
- Tablet (768-1024px): 娃娃机上方，控件下方排列
- Mobile (<768px): 娃娃机缩小，控件堆叠

## 4. Features & Interactions

### 4.1 用户系统

#### 登录流程
1. 首次访问弹出模态框要求输入邮箱
2. 可选输入昵称（默认使用邮箱前缀）
3. 点击确认后：
   - 检查邮箱是否已存在
   - 存在则登录，不存在则创建新用户
   - 分配访客 ID，记录首次访问
4. Session 存储登录状态

#### 每日登录奖励
- 每天首次登录奖励 1 地理币
- 奖励记录到数据库

### 4.2 地理数据上传

#### 支持格式
- `.geojson` - GeoJSON 地理数据
- `.csv` - CSV 表格数据
- `.zip` - 打包的 shapefile (.shp, .dbf, .shx, .prj)

#### 上传流程
1. 用户点击"上传数据"按钮
2. 选择文件或拖拽文件到上传区
3. 前端验证文件类型和大小（最大 50MB）
4. 上传到服务器
5. 服务器验证：
   - 检查同名同大小文件是否已存在（防止重复上传）
   - 验证文件格式
6. 存入数据库，返回成功
7. 用户获得 1 地理币

#### 重复文件检测
- 根据 `filename + filesize` 生成 hash
- 数据库查询是否已存在
- 存在则提示用户，拒绝重复上传

### 4.3 3D 娃娃机游戏

#### 场景组成
```
- 透明玻璃柜 (BoxGeometry + MeshPhysicalMaterial)
- 底部网格地板 (GridHelper)
- 娃娃展示区 (3D 空间)
- 爪子机构 (3根爪子 + 连接杆)
- 灯光系统 (环境光 + 聚光灯)
```

#### 娃娃（数据娃娃）
- 外观: 发光的多面体球体 (IcosahedronGeometry)
- 颜色: 随机从预设颜色表中选择
- 标签: 显示数据文件名 (CSS2DRenderer 或 Sprite)
- 数量: 每次显示 8-15 个（从公共池随机选取）
- 状态: 正常 / 目标高亮 / 被抓取中

#### 抓取流程（普通模式 - 1币）
1. 点击"开始抓取"按钮
2. 判断余额 >= 1
3. 消耗 1 地理币
4. 爪子从顶部下降（2秒）
5. 下降到娃娃位置时，检测是否对准目标
   - 目标娃娃高亮显示
   - 瞄准精度判定（基于爪子位置和娃娃位置）
6. 如果对准：
   - 爪子合拢（0.5秒）
   - 抓起娃娃
   - 爪子上升（2秒）
   - 判断成功率（70%）
   - 成功：娃娃消失，用户获得数据
   - 失败：娃娃掉落回原位
7. 如果没对准：
   - 爪子合拢
   - 空抓上升
8. 重置爪子位置

#### 作弊模式（3币一抓）
1. 开启作弊模式按钮
2. 消耗 3 地理币
3. 鼠标悬停娃娃显示"选择抓取"提示
4. 点击任意娃娃
5. 直接抓取成功，无需判定
6. 关闭作弊模式

#### 摇一摇功能
1. 点击"摇一摇"按钮
2. 动画效果：娃娃快速旋转/交换位置
3. 随机重新排列娃娃位置
4. 免费使用，不限次数

### 4.4 我的资产

#### 页面展示
- 卡片列表显示用户获得的所有数据
- 每张卡片显示：
  - 文件名
  - 上传者
  - 上传时间
  - 文件大小
  - 下载按钮（消耗 3 币）

#### 下载流程
1. 点击下载按钮
2. 检查余额 >= 3
3. 消耗 3 地理币
4. 开始下载文件
5. 下载记录存入数据库

### 4.5 后台管理

#### 访问条件
- 仅管理员账号 (admin / admin123)
- 独立的登录入口

#### 功能列表
- **用户管理**: 查看所有用户邮箱、昵称、地理币余额、注册时间
- **数据管理**: 
  - 查看所有上传数据列表
  - 编辑文件名和描述
  - 删除数据（同时删除文件）
- **数据统计**: 上传数量、下载数量、今日新增

### 4.6 访问统计

#### 统计维度
- 今日访问: 独立 visitor_id，当日去重
- 本周访问: 过去 7 天去重
- 总访问: 累计独立 visitor_id

#### 实现方式
- 首次访问生成 visitor_id (UUID)
- 存入 cookie 或 localStorage
- 每次访问记录日期到数据库

## 5. Component Inventory

### 5.1 登录模态框 (LoginModal)
- 状态: 初始 / 验证中 / 错误 / 成功
- 邮箱输入 + 昵称输入
- 提交按钮（带加载状态）

### 5.2 地理币显示 (CoinDisplay)
- 币图标 + 数字
- 余额变化动画（增加/减少）
- 余额不足时的警告样式

### 5.3 数据娃娃 (DataDoll)
- 3D 模型 + 发光效果
- 悬停: 放大 + 增强发光
- 选中: 高亮边框 + 目标指示
- 被抓取: 跟随爪子移动

### 5.4 控制按钮组 (GameControls)
- 普通抓取: 主按钮样式
- 作弊模式: 切换按钮（开/关）
- 摇一摇: 次要按钮样式

### 5.5 资产卡片 (AssetCard)
- 文件信息展示
- 下载按钮（禁用/可用状态）
- 余额不足提示

### 5.6 上传区域 (UploadZone)
- 拖拽状态样式
- 进度条
- 上传成功/失败反馈

### 5.7 Toast 通知 (Toast)
- 成功/警告/错误三种类型
- 自动消失（3秒）
- 右上角定位

## 6. Technical Approach

### 6.1 技术栈
- **前端**: 原生 HTML/CSS/JavaScript
- **3D 引擎**: Three.js (r150+)
- **后端**: Node.js + Express
- **数据库**: SQLite (better-sqlite3)
- **文件存储**: 本地 uploads/ 目录

### 6.2 API 设计

#### 认证相关
```
POST /api/auth/login
  Body: { email, nickname }
  Response: { success, user: { id, email, nickname, coins } }
```

#### 用户相关
```
GET /api/user/profile
  Response: { id, email, nickname, coins, assets: [...] }
  
POST /api/user/daily-bonus
  Response: { success, coins }
```

#### 数据相关
```
POST /api/data/upload
  Body: multipart/form-data (file)
  Response: { success, data: {...}, coins }

GET /api/data/pool
  Response: { items: [...] } (公共数据池)

GET /api/data/my-assets
  Response: { items: [...] } (用户拥有的数据)

POST /api/data/grab
  Body: { dollId, cheatMode }
  Response: { success, dataId, data: {...} }

GET /api/data/:id/download
  Response: 文件流
```

#### 统计相关
```
GET /api/stats/visitors
  Response: { today, week, total }
```

#### 管理相关
```
POST /api/admin/login
  Body: { username, password }
  
GET /api/admin/users
GET /api/admin/data
PUT /api/admin/data/:id
DELETE /api/admin/data/:id
```

### 6.3 数据库模型

#### users
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键 |
| email | TEXT | 邮箱（唯一） |
| nickname | TEXT | 昵称 |
| coins | INTEGER | 地理币余额 |
| is_admin | INTEGER | 是否管理员 |
| created_at | TEXT | 创建时间 |
| last_login | TEXT | 最后登录时间 |
| today_login | TEXT | 今日是否已领奖励 |

#### data_files
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键 |
| filename | TEXT | 原始文件名 |
| stored_name | TEXT | 存储文件名 |
| file_path | TEXT | 存储路径 |
| file_size | INTEGER | 文件大小 |
| file_hash | TEXT | 文件hash |
| uploader_id | INTEGER | 上传者ID |
| description | TEXT | 文件描述 |
| created_at | TEXT | 上传时间 |

#### user_assets
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键 |
| user_id | INTEGER | 所属用户 |
| data_id | INTEGER | 数据文件ID |
| obtained_at | TEXT | 获得时间 |
| has_downloaded | INTEGER | 是否已下载 |

#### visitors
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键 |
| visitor_id | TEXT | 访客标识（唯一） |
| visited_at | TEXT | 访问日期 |

### 6.4 文件结构
```
geoshare/
├── app.js                 # Express 主程序
├── package.json
├── database.js            # SQLite 数据库初始化
├── public/
│   ├── index.html         # 主页面
│   ├── admin.html         # 管理后台
│   ├── css/
│   │   └── style.css      # 主样式
│   ├── js/
│   │   ├── main.js        # 主逻辑
│   │   ├── game.js        # 3D 娃娃机游戏
│   │   ├── auth.js        # 认证逻辑
│   │   └── api.js         # API 调用封装
│   └── assets/
│       └── logo.svg       # Logo
├── uploads/               # 文件存储目录
├── deploy.sh              # 部署脚本
└── README.md              # 项目说明
```

### 6.5 部署方案

#### 开发环境
```bash
npm install
npm start
```

#### 生产环境（腾讯云）
1. 安装 Node.js 18+
2. 使用 PM2 管理进程
3. Nginx 反向代理
4. 配置防火墙 80/443 端口

### 6.6 安全考虑
- 文件上传验证（类型、大小）
- SQL 注入防护（参数化查询）
- 管理员密码加密存储
- API 请求频率限制
- CORS 配置

## 7. Game Balance

### 7.1 经济系统
- 上传数据: +1 币
- 普通抓取: -1 币
- 作弊抓取: -3 币
- 下载数据: -3 币
- 每日登录: +1 币

### 7.2 抓取成功率
- 普通模式: 70% 成功率
- 作弊模式: 100% 成功率

### 7.3 娃娃刷新
- 每次进入游戏或点击摇一摇刷新
- 显示数量: 8-15 个随机
