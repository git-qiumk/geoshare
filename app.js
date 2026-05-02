/**
 * GeoShare 服务器主程序
 * 地理数据共建共享平台 + 3D娃娃机游戏
 */

const express = require('express');
const session = require('express-session');
const { v4: uuidv4 } = require('uuid');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');

const app = express();
const PORT = process.env.PORT || 3000;

// 安全中间件
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
            scriptSrcAttr: ["'unsafe-inline'"], // 允许内联事件处理器
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
            imgSrc: ["'self'", "data:", "blob:"],
            connectSrc: ["'self'"],
            fontSrc: ["'self'", "https://fonts.gstatic.com"],
            objectSrc: ["'none'"],
            mediaSrc: ["'self'", "blob:"],
            frameSrc: ["'none'"]
        }
    },
    crossOriginEmbedderPolicy: false
}));

// 速率限制 - 通用
const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15分钟
    max: 500, // 通用接口限制 500 请求
    message: { error: '请求过于频繁，请稍后再试' },
    standardHeaders: true,
    legacyHeaders: false
});

// 速率限制 - 登录
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15分钟
    max: 10, // 登录限制 10 次
    message: { error: '登录尝试过于频繁，请15分钟后再试' },
    standardHeaders: true,
    legacyHeaders: false
});

// 速率限制 - 提交数据
const submitLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1小时
    max: 10, // 1小时最多提交 10 次
    message: { error: '提交过于频繁，请稍后再试' },
    standardHeaders: true,
    legacyHeaders: false
});

app.use(generalLimiter);

let db = null;

async function init() {
    db = require('./database');
    await db.initDatabase();

    // 调试路由
    app.get('/debug/db', (req, res) => {
        const submissions = db.query('SELECT * FROM link_submissions');
        const dataFiles = db.query('SELECT * FROM data_files ORDER BY id ASC');
        res.json({
            submissions: submissions,
            dataFilesCount: dataFiles.length,
            dataFiles: dataFiles
        });
    });

    app.listen(PORT, () => {
        console.log(`
╔══════════════════════════════════════════════════════╗
║                                                      ║
║   🚀 GIS实践与应用 服务器已启动                        ║
║                                                      ║
║   📍 访问地址: http://localhost:${PORT}                  ║
║   🔧 管理后台: http://localhost:${PORT}/admin            ║
║                                                      ║
║   👤 管理员账号: admin@geoshare.com                    ║
║   🔑 管理员密码: admin123                             ║
║                                                      ║
╚══════════════════════════════════════════════════════╝
        `);
    });
}

// ============ 中间件 ============

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(__dirname + '/public'));
app.use(session({
    secret: 'geoshare-secret-key-2024',
    resave: false,
    saveUninitialized: true,
    cookie: { maxAge: 7 * 24 * 60 * 60 * 1000, httpOnly: true }
}));

// ============ 工具函数 ============

function getToday() {
    return new Date().toISOString().split('T')[0];
}

function requireAuth(req, res, next) {
    if (!req.session.userId) {
        return res.status(401).json({ error: '请先登录' });
    }
    next();
}

function requireAdmin(req, res, next) {
    if (!req.session.adminId) {
        return res.status(401).json({ error: '请先登录管理员账号' });
    }
    next();
}

// ============ API 路由 ============

// 认证相关
app.post('/api/auth/login', loginLimiter, (req, res) => {
    const { email, nickname } = req.body;

    if (!email || !email.includes('@')) {
        return res.status(400).json({ error: '请输入有效的邮箱地址' });
    }

    // 输入长度限制
    if (email.length > 100 || (nickname && nickname.length > 50)) {
        return res.status(400).json({ error: '输入内容过长' });
    }

    // SQL注入防护 - 清理输入
    const cleanEmail = email.trim().substring(0, 100);
    const cleanNickname = nickname ? nickname.trim().substring(0, 50).replace(/[<>'"]/g, '') : null;

    let user = db.findUserByEmail(cleanEmail);
    let isNew = false;

    if (!user) {
        const userId = db.createUser(cleanEmail, cleanNickname || cleanEmail.split('@')[0]);
        user = db.findUserByEmail(cleanEmail);
        isNew = true;
    }

    db.updateUser(user.id, {
        last_login: new Date().toISOString()
    });

    req.session.userId = user.id;
    req.session.userEmail = user.email;

    res.json({
        success: true,
        user: {
            id: user.id,
            email: user.email,
            nickname: user.nickname,
            coins: user.coins
        },
        isNew
    });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
    const user = db.findUserByEmail(req.session.userEmail);
    if (!user) {
        return res.status(404).json({ error: '用户不存在' });
    }
    res.json({
        id: user.id,
        email: user.email,
        nickname: user.nickname,
        coins: user.coins,
        is_admin: user.is_admin
    });
});

app.post('/api/auth/logout', (req, res) => {
    req.session.destroy();
    res.json({ success: true });
});

// 用户相关
app.get('/api/user/profile', requireAuth, (req, res) => {
    const user = db.findUserByEmail(req.session.userEmail);
    const assets = db.getUserAssets(user.id);
    const submissions = db.getUserSubmissions(user.id);

    res.json({
        id: user.id,
        email: user.email,
        nickname: user.nickname,
        coins: user.coins,
        assets: assets,
        submissions: submissions
    });
});

// 获取实时统计数据（用于前端自动更新）
app.get('/api/stats/realtime', (req, res) => {
    // 直接查询总数，避免 LIMIT 问题
    const result = db.query("SELECT COUNT(*) as count FROM data_files WHERE status = 'approved'");
    const dataCount = result[0]?.count || 0;
    let userCoins = null;
    
    if (req.session.userId) {
        const user = db.findUserByEmail(req.session.userEmail);
        userCoins = user ? user.coins : null;
    }
    
    res.json({
        dataCount,
        userCoins,
        timestamp: Date.now()
    });
});

app.post('/api/user/daily-bonus', requireAuth, (req, res) => {
    const user = db.findUserByEmail(req.session.userEmail);
    const today = getToday();

    if (user.today_login === today) {
        return res.status(400).json({ error: '今日奖励已领取', coins: user.coins });
    }

    const newCoins = db.addCoins(user.id, 0.3);
    db.updateUser(user.id, { today_login: today });

    res.json({
        success: true,
        message: '获得 0.3 地理币奖励！',
        coins: newCoins.coins
    });
});

// 扣除地理币
app.post('/api/user/deduct-coins', requireAuth, (req, res) => {
    const { amount } = req.body;
    const user = db.findUserByEmail(req.session.userEmail);

    if (!amount || amount < 0) {
        return res.status(400).json({ error: '无效的扣除数量' });
    }

    if (user.coins < amount) {
        return res.status(400).json({ error: '地理币不足', coins: user.coins });
    }

    const newCoins = db.deductCoins(user.id, amount);
    res.json({
        success: true,
        coins: newCoins.coins
    });
});

// ============ 链接提交 API ============

app.post('/api/link/submit', submitLimiter, requireAuth, (req, res) => {
    const { dataName, description, netdiskLink, netdiskPwd } = req.body;

    if (!dataName || !netdiskLink) {
        return res.status(400).json({ error: '请填写完整信息' });
    }

    // 输入长度限制
    if (dataName.length > 200 || (description && description.length > 500) || netdiskLink.length > 500 || (netdiskPwd && netdiskPwd.length > 50)) {
        return res.status(400).json({ error: '输入内容过长' });
    }

    // SQL注入防护 - 清理输入
    const cleanDataName = dataName.trim().replace(/[<>'"]/g, '');
    const cleanDescription = description ? description.trim().replace(/[<>'"]/g, '').substring(0, 500) : '';
    const cleanNetdiskLink = netdiskLink.trim().substring(0, 500);
    const cleanNetdiskPwd = netdiskPwd ? netdiskPwd.trim().replace(/[<>'"]/g, '').substring(0, 50) : '';

    // 验证链接格式
    try {
        new URL(cleanNetdiskLink);
    } catch {
        return res.status(400).json({ error: '请输入有效的链接' });
    }

    const user = db.findUserByEmail(req.session.userEmail);

    try {
        const submissionId = db.submitLink(
            user.id,
            user.email,
            cleanDataName,
            cleanDescription,
            cleanNetdiskLink,
            cleanNetdiskPwd
        );

        res.json({
            success: true,
            message: '提交成功！等待管理员审核，审核通过后获得 +2 地理币',
            submissionId: submissionId
        });
    } catch (error) {
        res.status(500).json({ error: '提交失败，请重试' });
    }
});

app.get('/api/link/my-submissions', requireAuth, (req, res) => {
    const user = db.findUserByEmail(req.session.userEmail);
    const submissions = db.getUserSubmissions(user.id);
    res.json({ submissions });
});

// ============ 数据娃娃 API ============

// 获取数据池（用于游戏，随机顺序）
app.get('/api/data/pool', (req, res) => {
    const pool = db.getPublicDataPool(100); // 获取最多100条数据
    res.json({ items: pool });
});

// 获取完整数据列表（用于显示，按添加时间排序）
app.get('/api/data/all', (req, res) => {
    const files = db.query(`
        SELECT id, filename, description, created_at, status, file_type
        FROM data_files
        ORDER BY id ASC
    `);
    console.log('data_files 表中的记录数:', files.length);
    console.log('所有数据:', files);
    res.json({ items: files, count: files.length });
});

app.get('/api/data/my-assets', requireAuth, (req, res) => {
    const user = db.findUserByEmail(req.session.userEmail);
    const assets = db.getUserAssets(user.id);
    res.json({ items: assets });
});

app.post('/api/data/grab', requireAuth, (req, res) => {
    const { dollId, cheatMode } = req.body;
    const user = db.findUserByEmail(req.session.userEmail);

    const cost = cheatMode ? 3 : 1;

    if (user.coins < cost) {
        return res.status(400).json({
            error: `地理币不足，需要 ${cost} 币`,
            coins: user.coins
        });
    }

    if (!db.deductCoins(user.id, cost)) {
        return res.status(400).json({ error: '扣费失败' });
    }

    const dataFile = db.getDataFile(dollId);
    if (!dataFile) {
        db.addCoins(user.id, cost);
        return res.status(404).json({ error: '数据文件不存在' });
    }

    const added = db.addUserAsset(user.id, dollId);

    res.json({
        success: true,
        message: cheatMode ? '作弊抓取成功！' : (added ? '抓取成功！' : '你已拥有该数据！'),
        data: dataFile,
        coins: db.getUserCoins(user.id)
    });
});

// 获取下载链接
app.get('/api/data/:id/download', requireAuth, (req, res) => {
    const dataId = parseInt(req.params.id);
    const user = db.findUserByEmail(req.session.userEmail);

    if (!db.checkUserOwnsData(user.id, dataId)) {
        return res.status(403).json({ error: '您尚未拥有该数据，请先抓取' });
    }

    const dataFile = db.getDataFile(dataId);
    if (!dataFile) {
        return res.status(404).json({ error: '数据不存在' });
    }

    db.markDataDownloaded(user.id, dataId);

    // 返回网盘链接
    res.json({
        success: true,
        data: {
            id: dataFile.id,
            filename: dataFile.filename,
            description: dataFile.description,
            netdisk_link: dataFile.netdisk_link,
            netdisk_pwd: dataFile.netdisk_pwd || '',
            uploader: dataFile.uploader_name || '管理员'
        }
    });
});

app.get('/api/data/shake', requireAuth, (req, res) => {
    const pool = db.getPublicDataPool(12);
    res.json({ items: pool });
});

// ============ 访问统计 ============

app.get('/api/stats/visitors', (req, res) => {
    let visitorId = req.cookies?.visitorId || req.headers['x-visitor-id'];

    if (!visitorId) {
        visitorId = uuidv4();
    }

    db.recordVisitor(visitorId);

    const stats = db.getVisitorStats();
    stats.visitorId = visitorId;

    res.json(stats);
});

// ============ 管理后台 API ============

app.post('/api/admin/login', (req, res) => {
    const { username, password } = req.body;
    const user = db.validateAdmin(username, password);

    if (!user) {
        return res.status(401).json({ error: '管理员账号或密码错误' });
    }

    req.session.adminId = user.id;
    res.json({ success: true, user: { id: user.id, email: user.email, nickname: user.nickname } });
});

app.post('/api/admin/logout', (req, res) => {
    req.session.destroy();
    res.json({ success: true });
});

// 用户管理
app.get('/api/admin/users', requireAdmin, (req, res) => {
    const users = db.getAllUsers();
    res.json({ users });
});

// 数据管理
app.get('/api/admin/data', requireAdmin, (req, res) => {
    const files = db.getAllDataFiles();
    res.json({ files });
});

app.delete('/api/admin/data/:id', requireAdmin, (req, res) => {
    const id = parseInt(req.params.id);
    db.run('DELETE FROM user_assets WHERE data_id = ?', [id]);
    db.run('DELETE FROM data_files WHERE id = ?', [id]);
    res.json({ success: true });
});

// 链接审核
app.get('/api/admin/submissions', requireAdmin, (req, res) => {
    const submissions = db.getAllSubmissions();
    res.json({ submissions });
});

app.get('/api/admin/pending', requireAdmin, (req, res) => {
    const pending = db.getPendingSubmissions();
    res.json({ pending });
});

app.post('/api/admin/submissions/:id/approve', requireAdmin, (req, res) => {
    const id = parseInt(req.params.id);
    
    try {
        // 直接在 API 里处理
        const submission = db.queryOne('SELECT * FROM link_submissions WHERE id = ?', [id]);
        
        if (!submission) {
            return res.status(404).json({ error: '提交不存在' });
        }
        
        if (submission.status !== 'pending') {
            return res.status(400).json({ error: '该提交已处理，状态: ' + submission.status });
        }
        
        // 创建数据文件
        const fileResult = db.run(`
            INSERT INTO data_files (filename, description, file_type, uploader_id, uploader_email, netdisk_link, netdisk_pwd, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            submission.data_name,
            submission.description || '',
            submission.data_name.split('.').pop() || '',
            submission.user_id,
            submission.user_email,
            submission.netdisk_link || '',
            submission.netdisk_pwd || '',
            'approved'
        ]);
        
        const dataId = fileResult.lastInsertRowid;
        
        // 给用户加地理币
        db.addCoins(submission.user_id, 2);
        
        // 更新提交状态
        db.run('UPDATE link_submissions SET status = ?, reviewed_at = datetime("now"), reviewed_by = ? WHERE id = ?',
            ['approved', req.session.adminId, id]);
        
        res.json({ success: true, message: '已通过审核，奖励已发放', dataId: dataId });
        
    } catch (err) {
        console.error('审核出错:', err);
        res.status(500).json({ error: '服务器错误: ' + err.message });
    }
});

app.post('/api/admin/submissions/:id/reject', requireAdmin, (req, res) => {
    const id = parseInt(req.params.id);
    
    // 检查提交是否存在
    const submission = db.queryOne('SELECT * FROM link_submissions WHERE id = ?', [id]);
    if (!submission) {
        return res.status(404).json({ error: '提交不存在' });
    }
    
    if (submission.status !== 'pending') {
        return res.status(400).json({ error: '该提交已处理，状态: ' + submission.status });
    }
    
    db.rejectSubmission(id, req.session.adminId);
    res.json({ success: true, message: '已拒绝' });
});

// 统计
app.get('/api/admin/stats', requireAdmin, (req, res) => {
    const stats = db.getAdminStats();
    res.json(stats);
});

// 修改密码
app.post('/api/admin/change-password', requireAdmin, (req, res) => {
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
        return res.status(400).json({ error: '请填写完整信息' });
    }

    if (newPassword.length < 6) {
        return res.status(400).json({ error: '新密码至少6位' });
    }

    const admin = db.queryOne('SELECT * FROM users WHERE id = ?', [req.session.adminId]);
    if (!admin) {
        return res.status(401).json({ error: '管理员不存在' });
    }

    // 检查原密码
    const bcrypt = require('bcryptjs');
    if (!bcrypt.compareSync(oldPassword, admin.password_hash)) {
        return res.status(401).json({ error: '原密码错误' });
    }

    // 更新密码
    const newHash = bcrypt.hashSync(newPassword, 10);
    db.run('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, req.session.adminId]);
    res.json({ success: true, message: '密码修改成功' });
});

// 获取系统设置
app.get('/api/admin/settings', requireAdmin, (req, res) => {
    const initCoins = db.getSetting('init_coins') || '5';
    res.json({
        init_coins: parseInt(initCoins)
    });
});

// 更新系统设置
app.post('/api/admin/settings', requireAdmin, (req, res) => {
    const { init_coins } = req.body;

    if (init_coins === undefined || init_coins === null) {
        return res.status(400).json({ error: '请提供设置值' });
    }

    const coinsValue = parseInt(init_coins);
    if (isNaN(coinsValue) || coinsValue < 0 || coinsValue > 1000) {
        return res.status(400).json({ error: '初始地理豆数量必须在 0-1000 之间' });
    }

    db.updateSetting('init_coins', coinsValue.toString());
    res.json({ success: true, message: '设置已更新', init_coins: coinsValue });
});

// 添加数据文件
app.post('/api/admin/data', requireAdmin, (req, res) => {
    const { filename, description, link, code } = req.body;

    if (!filename || !link) {
        return res.status(400).json({ error: '文件名和链接不能为空' });
    }

    try {
        const id = db.createDataFile({
            filename,
            description: description || '',
            fileType: filename.split('.').pop() || '',
            uploaderId: req.session.adminId,
            uploaderEmail: 'admin666@geoshare.com',
            netdisk_link: link,
            netdisk_pwd: code || '',
            status: 'approved'
        });

        res.json({ success: true, id });
    } catch (err) {
        console.error('添加数据失败:', err);
        res.status(500).json({ error: '添加失败' });
    }
});

// ============ 页面路由 ============

app.get('/', (req, res) => {
    res.sendFile(__dirname + '/public/index.html');
});

app.get('/admin', (req, res) => {
    res.sendFile(__dirname + '/public/admin.html');
});

// ============ 错误处理 ============

app.use((err, req, res, next) => {
    console.error('服务器错误:', err);
    res.status(500).json({ error: '服务器内部错误' });
});

app.use((req, res) => {
    res.status(404).json({ error: '页面不存在' });
});

// ============ 启动 ============

init().catch(err => {
    console.error('启动失败:', err);
    process.exit(1);
});

module.exports = app;
