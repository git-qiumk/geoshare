/**
 * GeoShare 主程序
 * 初始化应用并绑定事件
 */

document.addEventListener('DOMContentLoaded', async () => {
    const isLoggedIn = await Auth.init();
    initUI();

    // 延迟初始化游戏，确保 DOM 完全加载
    setTimeout(() => {
        if (typeof Game !== 'undefined' && Game.init) {
            Game.init();
        }
    }, 100);

    if (isLoggedIn) {
        showUserPanel();
    }

    loadVisitorStats();
});

// ============ UI 初始化 ============

function initUI() {
    // 上传按钮
    const btnShowUpload = document.getElementById('btnShowUpload');
    if (btnShowUpload) btnShowUpload.addEventListener('click', () => {
        // 检查是否已登录，未登录则提示先登记
        if (!Auth.isLoggedIn) {
            document.getElementById('loginModal').classList.remove('hidden');
            Auth.showToast('请先登记后再上传数据', 'warning');
            return;
        }
        document.getElementById('uploadModal').classList.remove('hidden');
    });

    // 关闭上传弹窗
    const closeUpload = document.getElementById('closeUpload');
    if (closeUpload) closeUpload.addEventListener('click', () => {
        document.getElementById('uploadModal').classList.add('hidden');
    });

    // 关闭抓取结果弹窗
    const closeGrabbedLink = document.getElementById('closeGrabbedLink');
    if (closeGrabbedLink) closeGrabbedLink.addEventListener('click', () => {
        document.getElementById('grabbedLinkModal').classList.add('hidden');
    });

    // 上传表单
    const uploadForm = document.getElementById('uploadForm');
    if (uploadForm) uploadForm.addEventListener('submit', handleUpload);

    // 登录表单
    const loginForm = document.getElementById('loginForm');
    if (loginForm) loginForm.addEventListener('submit', handleLogin);

    // 登录按钮
    const btnShowLogin = document.getElementById('btnShowLogin');
    if (btnShowLogin) btnShowLogin.addEventListener('click', () => {
        document.getElementById('loginModal').classList.remove('hidden');
    });

    // 登出按钮
    const btnLogout = document.getElementById('btnLogout');
    if (btnLogout) btnLogout.addEventListener('click', handleLogout);

    // 关闭登录弹窗
    const closeLogin = document.getElementById('closeLogin');
    if (closeLogin) closeLogin.addEventListener('click', () => {
        document.getElementById('loginModal').classList.add('hidden');
    });

    // 监听认证状态变化
    Auth.addListener((user, isLoggedIn) => {
        if (isLoggedIn) {
            showUserPanel();
        } else {
            hideUserPanel();
        }
    });
}

// ============ 上传数据 ============

async function handleUpload(e) {
    e.preventDefault();

    // 检查是否已登录
    if (!Auth.isLoggedIn) {
        document.getElementById('uploadModal').classList.add('hidden');
        document.getElementById('loginModal').classList.remove('hidden');
        Auth.showToast('请先登记后再上传数据', 'warning');
        return;
    }

    const dataName = document.getElementById('uploadDataName').value.trim();
    const netdiskLink = document.getElementById('uploadNetdiskLink').value.trim();
    const netdiskPwd = document.getElementById('uploadNetdiskPwd').value.trim();
    const resultDiv = document.getElementById('uploadResult');
    const submitBtn = document.querySelector('#uploadForm .btn-submit');

    if (!dataName || !netdiskLink) {
        Auth.showToast('请填写数据名称和网盘链接', 'warning');
        return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = '提交中...';

    try {
        const response = await fetch('/api/link/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dataName, description: '', netdiskLink, netdiskPwd })
        });

        const result = await response.json();

        if (response.ok) {
            resultDiv.className = 'upload-result success';
            resultDiv.textContent = '✓ 提交成功！审核通过后将获得 +2 地理币';
            document.getElementById('uploadForm').reset();
            setTimeout(() => {
                document.getElementById('uploadModal').classList.add('hidden');
                resultDiv.textContent = '';
            }, 2000);
        } else {
            resultDiv.className = 'upload-result error';
            resultDiv.textContent = result.message || '提交失败';
        }
    } catch (error) {
        resultDiv.className = 'upload-result error';
        resultDiv.textContent = '网络错误，请重试';
    }

    submitBtn.disabled = false;
    submitBtn.textContent = '提交';
}

// ============ 标签页 ============

function switchTab(tabId) {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabId);
    });

    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.toggle('active', content.id === `tab-${tabId}`);
    });

    if (tabId === 'assets') {
        loadUserAssets();
    }
}

// ============ 认证相关 ============

async function handleLogin(e) {
    e.preventDefault();

    const email = document.getElementById('loginEmail').value.trim();
    const nickname = document.getElementById('loginNickname').value.trim();

    if (!email) {
        Auth.showToast('请输入邮箱地址', 'warning');
        return;
    }

    try {
        await Auth.login(email, nickname);
        document.getElementById('loginModal').classList.add('hidden');
        showUserPanel();
    } catch (error) {
        // 错误已在 Auth.login 中处理
    }
}

async function handleLogout() {
    await Auth.logout();
    hideUserPanel();
    document.getElementById('loginModal').classList.remove('hidden');
}

function showUserPanel() {
    document.getElementById('btnShowLogin').classList.add('hidden');
    document.getElementById('userInfo').classList.remove('hidden');

    const user = Auth.currentUser;
    if (user) {
        document.getElementById('userName').textContent = user.nickname || user.email.split('@')[0];
        const coins = parseFloat(user.coins);
        document.getElementById('coinCount').textContent = coins % 1 !== 0 ? coins.toFixed(1) : coins;
    }
}

function hideUserPanel() {
    document.getElementById('btnShowLogin').classList.remove('hidden');
    document.getElementById('userInfo').classList.add('hidden');
}

// ============ 链接提交 ============

async function handleLinkSubmit(e) {
    e.preventDefault();

    if (!Auth.isLoggedIn) {
        document.getElementById('loginModal').classList.remove('hidden');
        return;
    }

    const dataName = document.getElementById('dataName').value.trim();
    const description = document.getElementById('dataDesc').value.trim();
    const netdiskLink = document.getElementById('netdiskLink').value.trim();
    const netdiskPwd = document.getElementById('netdiskPwd').value.trim();

    if (!dataName || !netdiskLink) {
        Auth.showToast('请填写完整信息', 'warning');
        return;
    }

    const resultDiv = document.getElementById('linkSubmitResult');
    const submitBtn = document.querySelector('#linkForm .btn-submit');

    submitBtn.disabled = true;
    submitBtn.innerHTML = '提交中...';

    try {
        const response = await fetch('/api/link/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dataName, description, netdiskLink, netdiskPwd })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || '提交失败');
        }

        resultDiv.className = 'submit-result success';
        resultDiv.textContent = result.message;

        // 清空表单
        document.getElementById('linkForm').reset();

        Auth.showToast('提交成功！等待审核', 'success');

    } catch (error) {
        resultDiv.className = 'submit-result error';
        resultDiv.textContent = error.message;
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="22" y1="2" x2="11" y2="13"/>
                <polygon points="22 2 15 22 11 13 2 9 22 2"/>
            </svg>
            提交审核
        `;
    }
}

// ============ 资产列表 ============

let allAssets = [];

async function loadUserAssets() {
    const grid = document.getElementById('assetsGrid');

    try {
        const result = await API.getMyAssets();
        allAssets = result.items || [];
        renderAssets(allAssets);
    } catch (error) {
        grid.innerHTML = `
            <div class="empty-state">
                <p>加载失败</p>
                <span>${error.message}</span>
            </div>
        `;
    }
}

function renderAssets(assets) {
    const grid = document.getElementById('assetsGrid');

    if (assets.length === 0) {
        grid.innerHTML = `
            <div class="empty-state">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
                    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
                    <line x1="12" y1="11" x2="12" y2="17"/>
                    <line x1="9" y1="14" x2="15" y2="14"/>
                </svg>
                <p>还没有数据资产</p>
                <span>去抓取娃娃获得数据吧！</span>
            </div>
        `;
        return;
    }

    grid.innerHTML = assets.map(asset => `
        <div class="asset-card" data-filename="${escapeHtml(asset.filename)}">
            <div class="asset-header">
                <span class="asset-icon">${getFileIcon(asset.filename)}</span>
                <div>
                    <div class="asset-name">${escapeHtml(asset.filename)}</div>
                    <div class="asset-uploader">来源: ${escapeHtml(asset.uploader_name || '管理员')}</div>
                </div>
            </div>
            ${asset.description ? `<div class="asset-description">${escapeHtml(asset.description)}</div>` : ''}
            <div class="asset-meta">
                <span>📅 ${formatDate(asset.obtained_at)}</span>
            </div>
            <div class="asset-actions">
                <button class="btn-download" onclick="showDownloadLink(${asset.id})">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
                    </svg>
                    获取链接
                </button>
            </div>
        </div>
    `).join('');
}

function filterAssets(e) {
    const keyword = e.target.value.toLowerCase();
    const filtered = allAssets.filter(asset =>
        asset.filename.toLowerCase().includes(keyword)
    );
    renderAssets(filtered);
}

// 获取下载链接
window.showDownloadLink = async function(dataId) {
    if (!Auth.isLoggedIn) {
        document.getElementById('loginModal').classList.remove('hidden');
        return;
    }

    try {
        const response = await fetch(`/api/data/${dataId}/download`, {
            headers: { 'Accept': 'application/json' }
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || '获取链接失败');
        }

        // 显示网盘链接
        let message = `📦 ${result.data.filename}\n\n`;
        message += `🔗 链接: ${result.data.netdisk_link}\n`;
        if (result.data.netdisk_pwd) {
            message += `🔑 提取码: ${result.data.netdisk_pwd}`;
        }

        alert(message);

    } catch (error) {
        Auth.showToast(error.message, 'error');
    }
};

window.refreshAssets = loadUserAssets;

// ============ 访问统计 ============

async function loadVisitorStats() {
    try {
        const stats = await API.getVisitorStats();
        document.getElementById('statToday').textContent = stats.today;
        document.getElementById('statWeek').textContent = stats.week;
        document.getElementById('statTotal').textContent = stats.total;
    } catch (error) {
        console.error('加载访问统计失败:', error);
    }
}

// ============ 工具函数 ============

function getFileIcon(filename) {
    const ext = filename.split('.').pop().toLowerCase();
    const icons = {
        'geojson': '🌐',
        'json': '📄',
        'csv': '📊',
        'zip': '📦',
        'shp': '🗺️',
        'dbf': '📋',
        'shx': '📋',
        'prj': '🗂️'
    };
    return icons[ext] || '📁';
}

function formatDate(dateStr) {
    if (!dateStr) return '未知';
    const date = new Date(dateStr);
    return date.toLocaleDateString('zh-CN');
}

function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// 复制链接
function copyLink(btn) {
    const input = btn.previousElementSibling;
    input.select();
    document.execCommand('copy');
    const original = btn.textContent;
    btn.textContent = '已复制';
    setTimeout(() => btn.textContent = original, 1500);
}
window.copyLink = copyLink;
