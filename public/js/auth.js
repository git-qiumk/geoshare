/**
 * GeoShare 认证状态管理
 */

const Auth = {
    currentUser: null,
    isLoggedIn: false,
    listeners: [],

    /**
     * 初始化认证状态
     */
    async init() {
        // 检查 localStorage 中是否有保存的登录状态
        const savedEmail = localStorage.getItem('geoshare_email');
        if (savedEmail) {
            try {
                const user = await API.getCurrentUser();
                this.setUser(user);
                return true;
            } catch (e) {
                // token 无效，清除保存的状态
                localStorage.removeItem('geoshare_email');
            }
        }
        return false;
    },

    /**
     * 登录
     */
    async login(email, nickname) {
        try {
            const result = await API.login(email, nickname);
            this.setUser(result.user);

            // 保存邮箱到 localStorage
            localStorage.setItem('geoshare_email', email);

            // 记录访客
            this.recordVisitor();

            // 触发登录成功回调
            if (result.isNew) {
                this.showToast(`🎉 欢迎 ${result.user.nickname}！已获得初始 5 地理币`, 'success');
            }

            return result;
        } catch (error) {
            this.showToast(error.message, 'error');
            throw error;
        }
    },

    /**
     * 登出
     */
    async logout() {
        try {
            await API.logout();
        } catch (e) {
            // 忽略错误
        }
        this.clearUser();
        localStorage.removeItem('geoshare_email');
    },

    /**
     * 领取每日奖励
     */
    async claimDailyBonus() {
        try {
            const result = await API.claimDailyBonus();
            this.updateCoins(result.coins);
            this.showToast(result.message, 'success');
            return result;
        } catch (error) {
            this.showToast(error.message, 'warning');
            throw error;
        }
    },

    /**
     * 更新用户余额显示
     */
    updateCoins(coins) {
        if (this.currentUser) {
            this.currentUser.coins = coins;
            const coinEl = document.getElementById('coinCount');
            if (coinEl) {
                const num = parseFloat(coins);
                coinEl.textContent = num % 1 !== 0 ? num.toFixed(1) : num;
            }
            this.notifyListeners();
        }
    },

    /**
     * 设置当前用户
     */
    setUser(user) {
        this.currentUser = user;
        this.isLoggedIn = true;
        this.notifyListeners();
    },

    /**
     * 清除用户状态
     */
    clearUser() {
        this.currentUser = null;
        this.isLoggedIn = false;
        this.notifyListeners();
    },

    /**
     * 添加状态变化监听器
     */
    addListener(callback) {
        this.listeners.push(callback);
    },

    /**
     * 通知监听器
     */
    notifyListeners() {
        this.listeners.forEach(callback => callback(this.currentUser, this.isLoggedIn));
    },

    /**
     * 记录访客访问
     */
    async recordVisitor() {
        try {
            const stats = await API.getVisitorStats();
            // 保存 visitorId
            if (stats.visitorId) {
                localStorage.setItem('geoshare_visitor_id', stats.visitorId);
            }
            return stats;
        } catch (e) {
            console.error('记录访客失败:', e);
        }
    },

    /**
     * 扣除地理币
     */
    async deductCoins(amount) {
        if (!this.currentUser) throw new Error('未登录');
        try {
            const result = await API.deductCoins(amount);
            this.updateCoins(result.coins);
            return result;
        } catch (error) {
            this.showToast(error.message, 'error');
            throw error;
        }
    },

    /**
     * 显示 Toast 通知
     */
    showToast(message, type = 'success') {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        container.appendChild(toast);

        // 3秒后移除
        setTimeout(() => {
            toast.style.animation = 'toastIn 0.3s ease reverse';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
};

// 导出到全局
window.Auth = Auth;
