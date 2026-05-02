/**
 * GeoShare 黄金矿工 2D 游戏
 * 版本: 7 - 老头 + 暖色主题
 */

const DEMO_DATA_POOL = [];

const Game = {
    canvas: null,
    ctx: null,
    width: 0,
    height: 0,
    dolls: [],
    isGrabbing: false,
    targetDoll: null,
    allDataPool: [],
    fullDataList: [], // 保存完整数据列表用于显示
    dataPool: [],
    hookAngle: 0,
    hookSpeed: 0.02,
    hookDirection: 1,
    hookExtending: false,
    hookExtended: 0,
    hookMaxLength: 840,
    hookRetracting: false,
    hookGrabbed: null,
    grabSuccess: false,
    animationId: null,
    // 老头动画
    shakeAnim: 0,
    isShaking: false,

    init() {
        const canvasEl = document.getElementById('gameCanvas');
        if (!canvasEl) {
            console.error('gameCanvas element not found');
            return;
        }
        this.canvas = canvasEl;
        this.ctx = this.canvas.getContext('2d');

        this.resize();
        this.initHook();
        this.loadDataPool();
        this.bindEvents();
        this.animate();
        this.startRealtimeUpdate();
        console.log('Game initialized successfully');
    },

    startRealtimeUpdate() {
        // 每 30 秒自动更新数据数量和地理币
        setInterval(async () => {
            try {
                const response = await fetch('/api/stats/realtime');
                const data = await response.json();
                
                // 更新数据数量（使用完整列表的数量）
                document.getElementById('dataCount').textContent = this.fullDataList.length;
                
                // 更新地理币（如果用户已登录）
                if (data.userCoins !== null) {
                    const coins = parseFloat(data.userCoins);
                    document.getElementById('coinCount').textContent = coins % 1 !== 0 ? coins.toFixed(1) : coins;
                }
            } catch (e) {
                console.error('实时更新失败', e);
            }
        }, 30000);
    },

    resize() {
        const container = document.getElementById('gameCanvas');
        this.width = container.clientWidth;
        this.height = container.clientHeight;
        this.canvas.width = this.width;
        this.canvas.height = this.height;
    },

    initHook() {
        this.hookX = this.width / 2;
        this.hookY = 105;
        this.hookAngle = 0; // 初始垂直向下，不摇摆
        this.hookExtending = false;
        this.hookExtended = 40;
        this.hookRetracting = false;
        this.hookGrabbed = null;
        this.grabSuccess = false;
        this.shakeAnim = 0;
        this.isShaking = false;
    },

    loadDataPool() {
        console.log('开始加载数据...');
        
        // 同时加载游戏池和完整列表
        Promise.all([
            API.getDataPool(),
            API.getAllDataList()
        ]).then(([poolResult, allResult]) => {
            console.log('游戏池数据:', poolResult);
            console.log('完整列表数据:', allResult);
            
            // 使用 API 返回的数据，不再使用 fallback
            const allItems = (poolResult.items || []).concat(allResult.items || []);
            const uniqueItems = allItems.filter((item, index, self) => 
                index === self.findIndex(t => t.id === item.id)
            );
            
            // 按ID排序并添加序号
            uniqueItems.sort((a, b) => (parseInt(a.id) || 0) - (parseInt(b.id) || 0));
            uniqueItems.forEach((item, index) => {
                item.seq = index + 1;
            });
            
            this.allDataPool = uniqueItems;
            this.fullDataList = uniqueItems;
            
            console.log('显示列表数量:', uniqueItems.length);
            this.updateDataList(uniqueItems);
            this.refreshGamePool();
        }).catch((err) => {
            console.error('加载数据失败:', err);
            this.allDataPool = [];
            this.fullDataList = [];
            this.updateDataList([]);
            this.refreshGamePool();
        });
    },

    refreshGamePool() {
        const shuffled = [...this.allDataPool].sort(() => Math.random() - 0.5);
        // 游戏区域最多显示10个宝石，避免过于拥挤
        const count = Math.min(10, shuffled.length);
        const selected = shuffled.slice(0, count);

        this.dataPool = selected;
        this.dolls = [];
        const areaTop = 200;
        const areaBottom = this.height - 80;
        const areaLeft = 60;
        const areaRight = this.width - 60;

        selected.forEach((data, index) => {
            let x, y, attempts = 0;
            do {
                x = areaLeft + Math.random() * (areaRight - areaLeft);
                y = areaTop + Math.random() * (areaBottom - areaTop);
                attempts++;
            } while (this.checkCollision(x, y) && attempts < 50);

            this.dolls.push({
                x: x,
                y: y,
                size: 28 + Math.random() * 8,
                color: this.getColor(index),
                data: data,
                seq: data.seq || (index + 1),
                highlighted: false,
                floatOffset: Math.random() * Math.PI * 2,
                rotation: Math.random() * Math.PI * 0.1,
                rotationSpeed: (Math.random() - 0.5) * 0.01
            });
        });

        if (this.dolls.length > 0) {
            this.targetDoll = this.dolls[Math.floor(Math.random() * this.dolls.length)];
            this.targetDoll.highlighted = true;
        }

        this.updateDataList();
    },

    setDataPool(items) {
        this.allDataPool = items;
        this.refreshGamePool();
    },

    getColor(index) {
        const colors = [
            { main: '#FF6B6B', glow: '#FF8E8E', name: '红宝石' },
            { main: '#4ECDC4', glow: '#7EDDD6', name: '绿宝石' },
            { main: '#45B7D1', glow: '#72C9E1', name: '蓝宝石' },
            { main: '#96CEB4', glow: '#B0DBC9', name: '祖母绿' },
            { main: '#DDA0DD', glow: '#E6B8E6', name: '紫水晶' },
            { main: '#F7DC6F', glow: '#F9E4A6', name: '黄玉' },
            { main: '#FF8C00', glow: '#FFAB40', name: '橙玉' },
            { main: '#98D8C8', glow: '#B5E5D8', name: '海蓝宝' },
            { main: '#F08080', glow: '#F5A0A0', name: '粉晶' },
            { main: '#87CEEB', glow: '#A8D8F0', name: '天河石' },
            { main: '#DDA0DD', glow: '#E8B8E8', name: '芙蓉石' },
            { main: '#77DD77', glow: '#99EB99', name: '翠玉' }
        ];
        return colors[index % colors.length];
    },

    checkCollision(x, y) {
        for (const doll of this.dolls) {
            const dist = Math.sqrt(Math.pow(x - doll.x, 2) + Math.pow(y - doll.y, 2));
            if (dist < 70) return true;
        }
        return false;
    },

    bindEvents() {
        document.getElementById('btnGrab').addEventListener('click', () => this.startGrab());
        document.getElementById('btnShake').addEventListener('click', () => this.shake());
        document.getElementById('btnCheat').style.display = 'none';
        window.addEventListener('resize', () => this.resize());
    },

    startGrab() {
        if (this.isGrabbing) {
            Auth.showToast('正在抓取中...', 'warning');
            return;
        }

        if (!Auth.isLoggedIn) {
            document.getElementById('loginModal').classList.remove('hidden');
            return;
        }

        if (Auth.currentUser.coins < 1) {
            Auth.showToast('地理币不足！需要 1 币', 'error');
            return;
        }

        // 开始摇晃动画
        this.isShaking = true;
        this.shakeAnim = 0;

        console.log('开始抓取，宝石数量:', this.dolls.length);
        this.isGrabbing = true;
        this.hookExtending = true;
        this.hookRetracting = false;
        this.hookGrabbed = null;
        this.grabSuccess = false;

        Auth.deductCoins(1).catch(err => {
            Auth.showToast('扣费失败', 'error');
        });
    },

    async executeGrab() {
        this.isShaking = false;
        
        if (this.grabSuccess && this.hookGrabbed) {
            try {
                await API.grabData(this.hookGrabbed.data.id, false);
            } catch (e) {}
            Auth.showToast(`🎉 获得: ${this.hookGrabbed.data.filename}`, 'success');
            this.showGrabbedLink(this.hookGrabbed.data);
            const index = this.dolls.indexOf(this.hookGrabbed);
            if (index > -1) this.dolls.splice(index, 1);
            this.loadDataPool();
            if (window.refreshAssets) window.refreshAssets();
        } else {
            Auth.showToast('抓取失败！宝石溜走了...', 'warning');
        }
        this.hookExtending = false;
        this.hookRetracting = false;
        this.hookGrabbed = null;
        this.isGrabbing = false;
        this.hookExtended = 40;
    },

    async showGrabbedLink(data) {
        try {
            const resp = await API.request(`/data/${data.id}/download`);
            if (resp.success) {
                const d = resp.data;
                let content = `<div class="grabbed-link-box">
                    <div class="grabbed-title">🎉 恭喜获得数据</div>
                    <div class="grabbed-name">${d.filename}</div>
                    <div class="grabbed-desc">${d.description || ''}</div>
                    <div class="grabbed-row">
                        <label>网盘链接:</label>
                        <input type="text" value="${d.netdisk_link}" readonly onclick="this.select()">
                        <button onclick="copyLink(this)">复制</button>
                    </div>`;
                if (d.netdisk_pwd) {
                    content += `<div class="grabbed-row">
                        <label>提取码:</label>
                        <input type="text" value="${d.netdisk_pwd}" readonly onclick="this.select()">
                        <button onclick="copyLink(this)">复制</button>
                    </div>`;
                }
                content += `<div class="grabbed-note">* 请保存数据，该界面仅显示一次</div></div>`;
                document.getElementById('grabbedLinkContent').innerHTML = content;
                document.getElementById('grabbedLinkModal').classList.remove('hidden');
            }
        } catch (e) {
            console.error('获取下载链接失败', e);
        }
    },

    shake() {
        if (!Auth.isLoggedIn) {
            document.getElementById('loginModal').classList.remove('hidden');
            return;
        }

        if (this.allDataPool.length > 0) {
            this.refreshGamePool();
            Auth.showToast('刷新宝藏成功！', 'success');
        } else {
            const container = document.getElementById('gameCanvas');
            container.classList.add('shaking');
            setTimeout(() => container.classList.remove('shaking'), 500);

            const areaTop = 200;
            const areaBottom = this.height - 80;
            const areaLeft = 60;
            const areaRight = this.width - 60;

            this.dolls.forEach(doll => {
                doll.x = areaLeft + Math.random() * (areaRight - areaLeft);
                doll.y = areaTop + Math.random() * (areaBottom - areaTop);
            });

            if (this.dolls.length > 0) {
                if (this.targetDoll) this.targetDoll.highlighted = false;
                this.targetDoll = this.dolls[Math.floor(Math.random() * this.dolls.length)];
                this.targetDoll.highlighted = true;
            }

            Auth.showToast('位置已打乱！', 'success');
        }
    },

    updateDataList(items) {
        const listEl = document.getElementById('dataList');
        const countEl = document.getElementById('dataCount');
        if (!listEl) return;

        // 按ID排序显示所有数据项（确保ID是数字进行比较）
        const sorted = (items || this.allDataPool).sort((a, b) => {
            const idA = parseInt(a.id) || 0;
            const idB = parseInt(b.id) || 0;
            return idA - idB;
        });
        console.log('排序后的数据:', sorted);
        if (countEl) countEl.textContent = sorted.length;

        listEl.innerHTML = sorted.map((item, index) => `
            <div class="data-item" data-id="${item.id}">
                <span class="data-id">${item.seq || (index + 1)}</span>
                <span class="data-name" data-full="${item.filename}" 
                    onmouseenter="this.classList.add('marquee')" 
                    onmouseleave="this.classList.remove('marquee')"
                    title="${item.filename}">${item.filename}</span>
            </div>
        `).join('');
    },

    update() {
        const time = Date.now() * 0.001;

        // 钩子摆动（只有不抓取时）
        if (!this.hookExtending && !this.hookRetracting) {
            this.hookAngle += this.hookSpeed * this.hookDirection;
            if (Math.abs(this.hookAngle) > Math.PI / 3) {
                this.hookDirection *= -1;
            }
        }

        // 老头摇晃动画
        if (this.isShaking) {
            this.shakeAnim += 0.3;
        }

        // 伸展
        if (this.hookExtending) {
            this.hookExtended += 10;

            const endX = this.hookX + Math.sin(this.hookAngle) * this.hookExtended;
            const endY = this.hookY + Math.cos(this.hookAngle) * this.hookExtended;

            for (const doll of this.dolls) {
                const dist = Math.sqrt(Math.pow(endX - doll.x, 2) + Math.pow(endY - doll.y, 2));
                if (dist < doll.size + 15) {
                    this.hookGrabbed = doll;
                    this.grabSuccess = Math.random() < 0.7;
                    this.hookExtending = false;
                    this.hookRetracting = true;
                    break;
                }
            }

            if (this.hookExtended >= this.hookMaxLength) {
                this.hookExtending = false;
                this.hookRetracting = true;
            }
        }

        // 收回
        if (this.hookRetracting) {
            this.hookExtended -= 8;

            if (this.hookExtended <= 0) {
                this.hookExtended = 0;
                this.hookRetracting = false;
                this.executeGrab();
            }
        }

        // 更新浮动和旋转
        this.dolls.forEach(doll => {
            doll.displayY = doll.y + Math.sin(time * 2 + doll.floatOffset) * 4;
            doll.rotation += doll.rotationSpeed;
        });
    },

    draw() {
        const ctx = this.ctx;

        // 暖色背景
        const bgGrad = ctx.createLinearGradient(0, 0, 0, this.height);
        bgGrad.addColorStop(0, '#2d1f1a');
        bgGrad.addColorStop(0.5, '#3d2a20');
        bgGrad.addColorStop(1, '#1a1210');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, this.width, this.height);

        // 地面
        const groundGrad = ctx.createLinearGradient(0, this.height - 60, 0, this.height);
        groundGrad.addColorStop(0, '#4a3728');
        groundGrad.addColorStop(1, '#2a1f18');
        ctx.fillStyle = groundGrad;
        ctx.fillRect(0, this.height - 60, this.width, 60);

        // 矿区边框
        ctx.strokeStyle = 'rgba(255, 215, 0, 0.4)';
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 5]);
        ctx.strokeRect(40, 180, this.width - 80, this.height - 260);
        ctx.setLineDash([]);

        // 标题
        ctx.fillStyle = '#FFD700';
        ctx.font = 'bold 18px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('💎 宝石矿区 💎', this.width / 2, 210);

        // 绘制老头
        this.drawOldMan();

        // 绘制上半部分绳子
        this.drawUpperRope();

        // 绘制宝石
        this.dolls.forEach(doll => {
            this.drawGem(doll);
        });

        // 绘制机械臂
        this.drawMachine();
    },

    drawOldMan() {
        const ctx = this.ctx;
        const centerX = this.hookX;
        const baseY = 70;
        
        // 摇晃效果
        let offsetX = 0;
        if (this.isShaking) {
            offsetX = Math.sin(this.shakeAnim) * 8;
        }

        ctx.save();
        ctx.translate(centerX + offsetX, baseY);

        // 身体
        ctx.fillStyle = '#8B4513';
        ctx.beginPath();
        ctx.ellipse(0, 30, 25, 30, 0, 0, Math.PI * 2);
        ctx.fill();

        // 头
        ctx.fillStyle = '#DEB887';
        ctx.beginPath();
        ctx.arc(0, -5, 20, 0, Math.PI * 2);
        ctx.fill();

        // 帽子
        ctx.fillStyle = '#654321';
        ctx.beginPath();
        ctx.moveTo(-25, -15);
        ctx.lineTo(25, -15);
        ctx.lineTo(0, -40);
        ctx.closePath();
        ctx.fill();

        // 帽子边
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(-28, -18, 56, 6);

        // 胡子
        ctx.fillStyle = '#CCCCCC';
        ctx.beginPath();
        ctx.moveTo(-10, 10);
        ctx.quadraticCurveTo(0, 35, 10, 10);
        ctx.quadraticCurveTo(0, 15, -10, 10);
        ctx.fill();

        // 眼睛
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(-7, -8, 3, 0, Math.PI * 2);
        ctx.arc(7, -8, 3, 0, Math.PI * 2);
        ctx.fill();

        // 手臂（抓着绳子）
        ctx.strokeStyle = '#DEB887';
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        
        // 左手
        ctx.beginPath();
        ctx.moveTo(-20, 15);
        ctx.lineTo(-30, 35);
        ctx.stroke();
        
        // 右手
        ctx.beginPath();
        ctx.moveTo(20, 15);
        ctx.lineTo(30, 35);
        ctx.stroke();

        // 手套
        ctx.fillStyle = '#DAA520';
        ctx.beginPath();
        ctx.arc(-30, 38, 8, 0, Math.PI * 2);
        ctx.arc(30, 38, 8, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    },

    drawUpperRope() {
        const ctx = this.ctx;
        const centerX = this.hookX;
        const topY = 70;

        // 计算摇晃
        let offsetX = 0;
        if (this.isShaking) {
            offsetX = Math.sin(this.shakeAnim) * 8;
        }

        // 上半部分绳子（从老头手到滑轮）
        ctx.beginPath();
        
        // 从老头手开始
        const leftHandX = centerX - 30 + offsetX;
        const leftHandY = 108;
        const rightHandX = centerX + 30 + offsetX;
        const rightHandY = 108;
        const pulleyX = centerX + offsetX;
        const pulleyY = 105;

        // 画两条绳子（左右手各一条到滑轮）
        ctx.strokeStyle = '#8B7355';
        ctx.lineWidth = 3;
        
        ctx.beginPath();
        ctx.moveTo(leftHandX, leftHandY);
        ctx.quadraticCurveTo(pulleyX, 85, pulleyX, pulleyY);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(rightHandX, rightHandY);
        ctx.quadraticCurveTo(pulleyX, 85, pulleyX, pulleyY);
        ctx.stroke();

        // 滑轮
        ctx.fillStyle = '#4a4a4a';
        ctx.beginPath();
        ctx.arc(pulleyX, pulleyY, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth = 2;
        ctx.stroke();
    },

    drawMachine() {
        const ctx = this.ctx;
        const centerX = this.hookX;

        // 计算摇晃
        let offsetX = 0;
        if (this.isShaking) {
            offsetX = Math.sin(this.shakeAnim) * 8;
        }

        // 支架
        ctx.fillStyle = '#5D4E37';
        ctx.fillRect(centerX - 50, 0, 100, 20);
        
        // 装饰
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(centerX - 50, 18, 100, 4);

        // 滑轮位置（加上摇晃偏移）
        const pulleyX = centerX + offsetX;
        const pulleyY = 105;

        // 计算钩子末端位置
        const endX = pulleyX + Math.sin(this.hookAngle) * this.hookExtended;
        const endY = pulleyY + Math.cos(this.hookAngle) * this.hookExtended;

        // 绳子（从滑轮到钩端）
        ctx.beginPath();
        ctx.moveTo(pulleyX, pulleyY);
        ctx.lineTo(endX, endY);
        ctx.strokeStyle = '#8B7355';
        ctx.lineWidth = 4;
        ctx.stroke();

        // 抓子（从钩端沿绳子方向）
        ctx.save();
        ctx.translate(endX, endY);
        ctx.rotate(-this.hookAngle);

        ctx.fillStyle = '#888';
        ctx.strokeStyle = '#555';
        ctx.lineWidth = 2;

        // 抓子头部（圆形底座）
        ctx.beginPath();
        ctx.arc(0, 10, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 三根爪子
        const clawLength = 25;
        const clawSpread = 0.4;

        // 左爪
        ctx.beginPath();
        ctx.moveTo(-8, 10);
        ctx.lineTo(-8 - Math.sin(clawSpread) * clawLength, 10 + Math.cos(clawSpread) * clawLength);
        ctx.lineWidth = 4;
        ctx.stroke();

        // 中爪
        ctx.beginPath();
        ctx.moveTo(0, 10);
        ctx.lineTo(0, 10 + clawLength);
        ctx.lineWidth = 4;
        ctx.stroke();

        // 右爪
        ctx.beginPath();
        ctx.moveTo(8, 10);
        ctx.lineTo(8 + Math.sin(clawSpread) * clawLength, 10 + Math.cos(clawSpread) * clawLength);
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.restore();

        // 抓到的宝石
        if (this.hookGrabbed && this.grabSuccess) {
            ctx.fillStyle = this.hookGrabbed.color.main;
            ctx.beginPath();
            ctx.arc(endX, endY + 35, 15, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 10px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(this.hookGrabbed.seq || this.hookGrabbed.data.id, endX, endY + 36);
        }
    },

    drawGem(doll) {
        const ctx = this.ctx;
        const x = doll.x;
        const y = doll.displayY || doll.y;
        const size = doll.size;
        const color = doll.color;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(doll.rotation);

        // 外发光
        const glowGrad = ctx.createRadialGradient(0, 0, size * 0.5, 0, 0, size * 2);
        glowGrad.addColorStop(0, color.glow + '40');
        glowGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = glowGrad;
        ctx.beginPath();
        ctx.arc(0, 0, size * 2, 0, Math.PI * 2);
        ctx.fill();

        // 高亮边框
        if (doll.highlighted) {
            ctx.strokeStyle = '#FFD700';
            ctx.lineWidth = 3;
            ctx.shadowColor = '#FFD700';
            ctx.shadowBlur = 15;
            ctx.beginPath();
            this.drawGemShape(ctx, size + 4);
            ctx.stroke();
            ctx.shadowBlur = 0;
        }

        // 宝石主体
        const grad = ctx.createLinearGradient(-size, -size, size, size);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.3, color.main);
        grad.addColorStop(0.7, color.main);
        grad.addColorStop(1, this.darkenColor(color.main, 30));
        
        ctx.fillStyle = grad;
        ctx.beginPath();
        this.drawGemShape(ctx, size);
        ctx.fill();

        // 宝石边框
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // 高光
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.beginPath();
        ctx.ellipse(-size * 0.3, -size * 0.3, size * 0.3, size * 0.15, -Math.PI / 4, 0, Math.PI * 2);
        ctx.fill();

        // 编号
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(0,0,0,0.5)';
        ctx.shadowBlur = 3;
        ctx.fillText(doll.seq || doll.data.id, 0, 0);
        ctx.shadowBlur = 0;

        ctx.restore();
    },

    drawGemShape(ctx, size) {
        ctx.moveTo(0, -size);
        ctx.lineTo(size * 0.8, -size * 0.3);
        ctx.lineTo(size, size * 0.5);
        ctx.lineTo(0, size);
        ctx.lineTo(-size, size * 0.5);
        ctx.lineTo(-size * 0.8, -size * 0.3);
        ctx.closePath();
    },

    darkenColor(hex, percent) {
        const num = parseInt(hex.replace('#', ''), 16);
        const amt = Math.round(2.55 * percent);
        const R = Math.max((num >> 16) - amt, 0);
        const G = Math.max((num >> 8 & 0x00FF) - amt, 0);
        const B = Math.max((num & 0x0000FF) - amt, 0);
        return '#' + (0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1);
    },

    animate() {
        this.update();
        this.draw();
        this.animationId = requestAnimationFrame(() => this.animate());
    }
};

window.Game = Game;
