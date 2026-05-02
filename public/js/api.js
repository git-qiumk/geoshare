/**
 * GeoShare API 调用封装
 */

const API = {
    baseUrl: '/api',

    /**
     * 通用请求方法
     */
    async request(endpoint, options = {}) {
        const url = `${this.baseUrl}${endpoint}`;
        const config = {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            credentials: 'include',
            ...options
        };

        // 如果是 FormData，不要设置 Content-Type
        if (options.body instanceof FormData) {
            delete config.headers['Content-Type'];
        }

        try {
            const response = await fetch(url, config);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || '请求失败');
            }

            return data;
        } catch (error) {
            console.error(`API Error [${endpoint}]:`, error);
            throw error;
        }
    },

    // ============ 认证相关 ============

    /**
     * 用户登录/注册
     */
    async login(email, nickname) {
        return this.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, nickname })
        });
    },

    /**
     * 获取当前用户信息
     */
    async getCurrentUser() {
        return this.request('/auth/me');
    },

    /**
     * 用户登出
     */
    async logout() {
        return this.request('/auth/logout', { method: 'POST' });
    },

    // ============ 用户相关 ============

    /**
     * 获取用户个人资料
     */
    async getProfile() {
        return this.request('/user/profile');
    },

    /**
     * 领取每日奖励
     */
    async claimDailyBonus() {
        return this.request('/user/daily-bonus', { method: 'POST' });
    },

    /**
     * 扣除地理币
     */
    async deductCoins(amount) {
        return this.request('/user/deduct-coins', {
            method: 'POST',
            body: JSON.stringify({ amount })
        });
    },

    // ============ 数据文件相关 ============

    /**
     * 上传地理数据文件
     */
    async uploadFile(file, onProgress) {
        const formData = new FormData();
        formData.append('file', file);

        return new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();

            xhr.upload.addEventListener('progress', (e) => {
                if (e.lengthComputable && onProgress) {
                    const percent = Math.round((e.loaded / e.total) * 100);
                    onProgress(percent);
                }
            });

            xhr.addEventListener('load', () => {
                try {
                    const data = JSON.parse(xhr.responseText);
                    if (xhr.status >= 200 && xhr.status < 300) {
                        resolve(data);
                    } else {
                        reject(new Error(data.error || '上传失败'));
                    }
                } catch (e) {
                    reject(new Error('服务器响应解析失败'));
                }
            });

            xhr.addEventListener('error', () => {
                reject(new Error('网络错误'));
            });

            xhr.open('POST', `${this.baseUrl}/data/upload`);
            xhr.send(formData);
        });
    },

    /**
     * 获取公共数据池
     */
    async getDataPool() {
        return this.request('/data/pool');
    },

    /**
     * 获取所有数据列表（用于显示）
     */
    async getAllDataList() {
        return this.request('/data/all');
    },

    /**
     * 获取用户资产
     */
    async getMyAssets() {
        return this.request('/data/my-assets');
    },

    /**
     * 抓取数据
     */
    async grabData(dollId, cheatMode = false) {
        return this.request('/data/grab', {
            method: 'POST',
            body: JSON.stringify({ dollId, cheatMode })
        });
    },

    /**
     * 摇一摇 - 重新获取数据池
     */
    async shakeDataPool() {
        return this.request('/data/shake');
    },

    /**
     * 下载数据文件
     */
    downloadFile(dataId) {
        // 获取用户信息后获取下载权限
        this.getProfile().then(user => {
            const link = document.createElement('a');
            link.href = `${this.baseUrl}/data/${dataId}/download`;
            link.download = '';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }).catch(() => {
            // 如果未登录，先登录
            window.location.reload();
        });
    },

    // ============ 访问统计 ============

    /**
     * 获取访问统计
     */
    async getVisitorStats() {
        return this.request('/stats/visitors');
    },

    // ============ 管理员 API ============

    /**
     * 管理员登录
     */
    async adminLogin(username, password) {
        return this.request('/admin/login', {
            method: 'POST',
            body: JSON.stringify({ username, password })
        });
    },

    /**
     * 管理员登出
     */
    async adminLogout() {
        return this.request('/admin/logout', { method: 'POST' });
    },

    /**
     * 获取所有用户
     */
    async getAdminUsers() {
        return this.request('/admin/users');
    },

    /**
     * 获取所有数据文件
     */
    async getAdminData() {
        return this.request('/admin/data');
    },

    /**
     * 更新数据文件
     */
    async updateDataFile(id, updates) {
        return this.request(`/admin/data/${id}`, {
            method: 'PUT',
            body: JSON.stringify(updates)
        });
    },

    /**
     * 删除数据文件
     */
    async deleteDataFile(id) {
        return this.request(`/admin/data/${id}`, { method: 'DELETE' });
    },

    /**
     * 获取管理统计数据
     */
    async getAdminStats() {
        return this.request('/admin/stats');
    }
};

// 导出到全局
window.API = API;
