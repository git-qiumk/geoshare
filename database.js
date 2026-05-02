/**
 * 数据库初始化模块
 * 使用 sql.js (WebAssembly) 数据库
 */

const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');

const DB_PATH = path.join(__dirname, 'geoshare.db');

let db = null;
let SQL = null;

async function initDatabase() {
    SQL = await initSqlJs();

    if (fs.existsSync(DB_PATH)) {
        try {
            const buffer = fs.readFileSync(DB_PATH);
            db = new SQL.Database(buffer);
        } catch (e) {
            db = new SQL.Database();
        }
    } else {
        db = new SQL.Database();
    }

    // 用户表
    db.run(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            nickname TEXT,
            coins REAL DEFAULT 5,
            is_admin INTEGER DEFAULT 0,
            password_hash TEXT,
            created_at TEXT DEFAULT (datetime('now')),
            last_login TEXT,
            today_login TEXT
        )
    `);

    // 数据文件表
    db.run(`
        CREATE TABLE IF NOT EXISTS data_files (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            filename TEXT NOT NULL,
            description TEXT,
            file_type TEXT,
            file_size INTEGER DEFAULT 0,
            uploader_id INTEGER,
            uploader_email TEXT,
            netdisk_link TEXT,
            netdisk_pwd TEXT,
            status TEXT DEFAULT 'approved',
            created_at TEXT DEFAULT (datetime('now')),
            FOREIGN KEY (uploader_id) REFERENCES users(id)
        )
    `);

    // 用户资产表
    db.run(`
        CREATE TABLE IF NOT EXISTS user_assets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            data_id INTEGER NOT NULL,
            obtained_at TEXT DEFAULT (datetime('now')),
            has_downloaded INTEGER DEFAULT 0,
            FOREIGN KEY (user_id) REFERENCES users(id),
            FOREIGN KEY (data_id) REFERENCES data_files(id),
            UNIQUE(user_id, data_id)
        )
    `);

    // 访问统计表
    db.run(`
        CREATE TABLE IF NOT EXISTS visitors (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            visitor_id TEXT UNIQUE NOT NULL,
            visited_at TEXT DEFAULT (datetime('now'))
        )
    `);

    // 系统设置表
    db.run(`
        CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT
        )
    `);

    // 初始化默认设置
    const initCoinsCheck = db.exec("SELECT value FROM settings WHERE key = 'init_coins'");
    if (initCoinsCheck.length === 0 || initCoinsCheck[0].values.length === 0) {
        db.run("INSERT INTO settings (key, value) VALUES ('init_coins', '5')");
    }

    // 链接提交表（待审核）
    db.run(`
        CREATE TABLE IF NOT EXISTS link_submissions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            user_email TEXT,
            data_name TEXT NOT NULL,
            description TEXT,
            netdisk_link TEXT NOT NULL,
            netdisk_pwd TEXT,
            status TEXT DEFAULT 'pending',
            reviewed_at TEXT,
            reviewed_by INTEGER,
            created_at TEXT DEFAULT (datetime('now')),
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    `);

    // 管理员账号
    const adminExists = db.exec("SELECT id FROM users WHERE is_admin = 1");
    if (adminExists.length === 0 || adminExists[0].values.length === 0) {
        const hashedPassword = bcrypt.hashSync('admin123', 10);
        db.run(`INSERT INTO users (email, nickname, is_admin, password_hash, coins)
                VALUES ('admin666@geoshare.com', '管理员', 1, ?, 9999)`, [hashedPassword]);
        console.log('管理员账号已创建: admin666@geoshare.com / admin123');
    } else {
        // 更新旧的管理员邮箱，但先处理可能的邮箱冲突
        const existingAdminEmailResult = db.exec("SELECT email FROM users WHERE is_admin = 1");
        const existingAdminEmail = existingAdminEmailResult[0]?.values[0]?.[0];
        const targetEmail = 'admin666@geoshare.com';
        
        if (existingAdminEmail && existingAdminEmail !== targetEmail) {
            // 检查目标邮箱是否已被非管理员用户占用
            const conflictResult = db.exec("SELECT id FROM users WHERE email = '" + targetEmail.replace(/'/g, "''") + "' AND is_admin = 0");
            if (conflictResult.length > 0 && conflictResult[0].values.length > 0) {
                // 删除冲突的非管理员账号
                db.run("DELETE FROM users WHERE id = " + conflictResult[0].values[0][0]);
                console.log('已删除邮箱冲突的非管理员用户 ID:', conflictResult[0].values[0][0]);
            }
            // 更新管理员邮箱
            db.run("UPDATE users SET email = '" + targetEmail.replace(/'/g, "''") + "' WHERE email = '" + existingAdminEmail.replace(/'/g, "''") + "' AND is_admin = 1");
        }
    }

    // 注意：不再自动创建示例数据，数据完全由管理员管理

    // 批量添加初始数据
    const initialData = [
        { filename: '2022年中国城市用地类型数据', link: 'https://pan.baidu.com/s/1WwwKfp3nrMyE3SUJjmBNVA', pwd: 'k664' },
        { filename: '2017-2024年全国土地利用分类数据', link: 'https://pan.baidu.com/s/1IIE72FkEuWswSVTXac24Hg', pwd: '2nnr' },
        { filename: '1985-2025年土地利用类型面积数据', link: 'https://pan.baidu.com/s/1v8yIXN3irBlC5Y94-rnJCw', pwd: 'mhsr' },
        { filename: '1985-2025年全国土地利用数据', link: 'https://pan.baidu.com/s/1ehydd3YNNGogyYqpgkwRaA', pwd: 'sxeq' },
        { filename: '全国路网数据_202305', link: 'https://pan.baidu.com/s/15TQGIlB2zTQatg1tDIad_Q', pwd: '4dzr' },
        { filename: '全国路网数据', link: 'https://pan.baidu.com/s/1SBe9S2LRZEGylB8DUf-9lg', pwd: 'gkgq' },
        { filename: '2025年全国公交路线及站点数据', link: 'https://pan.baidu.com/s/1OmpExSq3CwCbDuhGUnEnmw', pwd: 'sc6g' },
        { filename: '2025年全国地铁路线及站点数据', link: 'https://pan.baidu.com/s/1y2VVEqH-mQye2zMm2Rc6Ig', pwd: 'war4' },
        { filename: '2025年12月全国路网数据', link: 'https://pan.baidu.com/s/1E43lp-fManIZVpF4vrXxWg', pwd: 'r4y6' },
        { filename: '2025年5月全国路网数据', link: 'https://pan.baidu.com/s/1J7bIPuSetMK-f6ooaV3euA', pwd: 'u65p' },
        { filename: '2024年12月全国路网数据', link: 'https://pan.baidu.com/s/1eDr0Zr5kFkoKdqCdklxtYA', pwd: '4rxi' },
        { filename: '2024年12月全国路网数据', link: 'https://pan.baidu.com/s/1LF439K_D8Ve9YiErnvCa6w', pwd: '64r3' },
        { filename: '2024年5月全国路网数据', link: 'https://pan.baidu.com/s/16I8cAT1d0UyR6MBtQZQkkQ', pwd: '39yu' },
        { filename: '2023年11月全国路网数据', link: 'https://pan.baidu.com/s/1C2sMRAzKVa0BW-1R2WGJMQ', pwd: 'f7qb' },
        { filename: '2023年4月公交站点与线路数据', link: 'https://pan.baidu.com/s/1zcPfpJNHyiRJiPwjvkwNsA', pwd: 'hwk9' },
        { filename: '2022年10月全国路网数据', link: 'https://pan.baidu.com/s/1cndnMQi_5oo6AKag0CXlew', pwd: '6u26' },
        { filename: '2022年10月轨道交通数据', link: 'https://pan.baidu.com/s/1K36LPds9Xb3ovGKRX4Q11g', pwd: '759u' },
        { filename: '2000-2024年人口分布数据', link: 'https://pan.baidu.com/s/1kkemjbqYyGG_rX5x6XvuGQ', pwd: 'ttbt' },
        { filename: '2000-2020年全国100米分辨率人口分布栅格数据', link: 'https://pan.baidu.com/s/1qRxUSs_aWh8OcNxqzbnmgw', pwd: 'm7cv' },
        { filename: '2000-2023全国行政区划人口数据', link: 'https://pan.baidu.com/s/1n3EN-o28R0ysBBFWzQBpUA', pwd: 'nq7j' },
        { filename: '【150】七普人口数据', link: 'https://pan.baidu.com/s/1bxW3T4Uq2DVDOIhDmhuHtg', pwd: 'uzcs' }
    ];

    const adminUserResult = db.exec("SELECT id FROM users WHERE is_admin = 1");
    const adminId = adminUserResult[0]?.values[0]?.[0] || null;
    const adminEmail = 'admin666@geoshare.com';

    let addedCount = 0;
    initialData.forEach(item => {
        const existsResult = db.exec("SELECT id FROM data_files WHERE filename = '" + item.filename.replace(/'/g, "''") + "'");
        if (existsResult.length === 0 || existsResult[0].values.length === 0) {
            db.run(`INSERT INTO data_files (filename, description, file_type, uploader_id, uploader_email, netdisk_link, netdisk_pwd, status)
                    VALUES (?, ?, ?, ?, ?, ?, ?, 'approved')`,
                [item.filename, '', '', adminId, adminEmail, item.link, item.pwd]);
            addedCount++;
        }
    });
    if (addedCount > 0) {
        console.log(`已添加 ${addedCount} 条数据`);
    }

    saveDatabase();
    console.log('数据库初始化完成');
}

function saveDatabase() {
    if (db) {
        const data = db.export();
        const buffer = Buffer.from(data);
        fs.writeFileSync(DB_PATH, buffer);
    }
}

function query(sql, params = []) {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    const results = [];
    while (stmt.step()) {
        results.push(stmt.getAsObject());
    }
    stmt.free();
    return results;
}

function queryOne(sql, params = []) {
    const results = query(sql, params);
    return results.length > 0 ? results[0] : null;
}

function run(sql, params = []) {
    db.run(sql, params);
    saveDatabase();
    return { lastInsertRowid: db.exec("SELECT last_insert_rowid()")[0]?.values[0]?.[0] || 0 };
}

// ============ 用户操作 ============

function findUserByEmail(email) {
    return queryOne('SELECT * FROM users WHERE email = ?', [email]);
}

function createUser(email, nickname, customCoins = null) {
    const coins = customCoins !== null ? customCoins : parseInt(getSetting('init_coins') || '5');
    const result = run('INSERT INTO users (email, nickname, coins) VALUES (?, ?, ?)',
        [email, nickname || email.split('@')[0], coins]);
    return result.lastInsertRowid;
}

function updateUser(id, updates) {
    const fields = [];
    const values = [];

    if (updates.nickname !== undefined) {
        fields.push('nickname = ?');
        values.push(updates.nickname);
    }
    if (updates.coins !== undefined) {
        fields.push('coins = ?');
        values.push(updates.coins);
    }
    if (updates.last_login !== undefined) {
        fields.push('last_login = ?');
        values.push(updates.last_login);
    }
    if (updates.today_login !== undefined) {
        fields.push('today_login = ?');
        values.push(updates.today_login);
    }

    if (fields.length === 0) return false;

    values.push(id);
    run(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);
    return true;
}

function addCoins(userId, amount) {
    const user = queryOne('SELECT coins FROM users WHERE id = ?', [userId]);
    if (!user) return null;
    const newCoins = user.coins + amount;
    run('UPDATE users SET coins = ? WHERE id = ?', [newCoins, userId]);
    return { coins: newCoins };
}

function deductCoins(userId, amount) {
    const user = queryOne('SELECT coins FROM users WHERE id = ?', [userId]);
    if (!user || user.coins < amount) return false;
    const newCoins = user.coins - amount;
    run('UPDATE users SET coins = ? WHERE id = ?', [newCoins, userId]);
    return { coins: newCoins };
}

function getUserCoins(userId) {
    const user = queryOne('SELECT coins FROM users WHERE id = ?', [userId]);
    return user ? user.coins : 0;
}

// ============ 数据文件操作 ============

function createDataFile(file) {
    const result = run(`
        INSERT INTO data_files (filename, description, file_type, uploader_id, uploader_email, netdisk_link, netdisk_pwd, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
        file.filename,
        file.description || '',
        file.fileType || '',
        file.uploaderId,
        file.uploaderEmail,
        file.netdisk_link || '',
        file.netdisk_pwd || '',
        file.status || 'approved'
    ]);
    return result.lastInsertRowid;
}

function getPublicDataPool(limit = 12) {
    // 直接使用数字插值，避免 sql.js 参数化查询 LIMIT 的问题
    return query(`
        SELECT df.*, '管理员' as uploader_name
        FROM data_files df
        WHERE df.status = 'approved'
        ORDER BY RANDOM()
        LIMIT ${parseInt(limit) || 12}
    `);
}

function getDataFile(id) {
    return queryOne(`
        SELECT df.*, '管理员' as uploader_name
        FROM data_files df
        WHERE df.id = ?
    `, [id]);
}

function getAllDataFiles() {
    return query(`
        SELECT df.*, u.nickname as uploader_name
        FROM data_files df
        LEFT JOIN users u ON df.uploader_id = u.id
        WHERE df.status = 'approved'
        ORDER BY df.created_at DESC
    `);
}

function getUserAssets(userId) {
    return query(`
        SELECT df.*, ua.obtained_at, ua.has_downloaded
        FROM user_assets ua
        JOIN data_files df ON ua.data_id = df.id
        WHERE ua.user_id = ? AND df.status = 'approved'
        ORDER BY ua.obtained_at DESC
    `, [userId]);
}

function addUserAsset(userId, dataId) {
    try {
        run('INSERT INTO user_assets (user_id, data_id) VALUES (?, ?)', [userId, dataId]);
        return true;
    } catch (e) {
        return false;
    }
}

function markDataDownloaded(userId, dataId) {
    run('UPDATE user_assets SET has_downloaded = 1 WHERE user_id = ? AND data_id = ?', [userId, dataId]);
}

function checkUserOwnsData(userId, dataId) {
    const asset = queryOne('SELECT * FROM user_assets WHERE user_id = ? AND data_id = ?', [userId, dataId]);
    return !!asset;
}

// ============ 链接提交操作 ============

function submitLink(userId, userEmail, dataName, description, netdiskLink, netdiskPwd) {
    const result = run(`
        INSERT INTO link_submissions (user_id, user_email, data_name, description, netdisk_link, netdisk_pwd, status)
        VALUES (?, ?, ?, ?, ?, ?, 'pending')
    `, [userId, userEmail, dataName, description, netdiskLink, netdiskPwd]);
    return result.lastInsertRowid;
}

function getPendingSubmissions() {
    return query(`
        SELECT ls.*, u.nickname as user_nickname, u.email as user_email
        FROM link_submissions ls
        LEFT JOIN users u ON ls.user_id = u.id
        WHERE ls.status = 'pending'
        ORDER BY ls.created_at DESC
    `);
}

function getUserSubmissions(userId) {
    return query(`
        SELECT * FROM link_submissions WHERE user_id = ? ORDER BY created_at DESC
    `, [userId]);
}

function approveSubmission(submissionId, adminId) {
    console.log('approveSubmission 被调用, id:', submissionId);
    
    const submission = queryOne('SELECT * FROM link_submissions WHERE id = ?', [submissionId]);
    console.log('查询到的提交:', submission);
    
    if (!submission) return { error: 'not_found' };
    if (submission.status !== 'pending') return { error: 'already_processed', status: submission.status };

    // 创建数据文件
    const dataId = createDataFile({
        filename: submission.data_name,
        description: submission.description,
        fileType: submission.data_name.split('.').pop(),
        uploaderId: submission.user_id,
        uploaderEmail: submission.user_email,
        netdisk_link: submission.netdisk_link,
        netdisk_pwd: submission.netdisk_pwd,
        status: 'approved'
    });

    console.log('创建的数据ID:', dataId);

    // 给用户加地理币
    addCoins(submission.user_id, 2);

    // 更新提交状态
    run('UPDATE link_submissions SET status = ?, reviewed_at = datetime("now"), reviewed_by = ? WHERE id = ?',
        ['approved', adminId, submissionId]);

    return dataId;
}

function rejectSubmission(submissionId, adminId) {
    run('UPDATE link_submissions SET status = ?, reviewed_at = datetime("now"), reviewed_by = ? WHERE id = ?',
        ['rejected', adminId, submissionId]);
}

function getAllSubmissions() {
    return query(`
        SELECT ls.*, u.nickname as user_nickname, u.email as user_email,
               r.nickname as reviewer_nickname
        FROM link_submissions ls
        LEFT JOIN users u ON ls.user_id = u.id
        LEFT JOIN users r ON ls.reviewed_by = r.id
        ORDER BY ls.created_at DESC
    `);
}

// ============ 访问统计 ============

function recordVisitor(visitorId) {
    const today = new Date().toISOString().split('T')[0];
    const existing = queryOne(
        "SELECT id FROM visitors WHERE visitor_id = ? AND date(visited_at) = date(?)",
        [visitorId, today]
    );

    if (!existing) {
        run('INSERT INTO visitors (visitor_id, visited_at) VALUES (?, ?)', [visitorId, new Date().toISOString()]);
    }
}

function getVisitorStats() {
    const today = new Date().toISOString().split('T')[0];
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

    const todayResult = query(
        "SELECT COUNT(DISTINCT visitor_id) as count FROM visitors WHERE date(visited_at) = date(?)",
        [today]
    );
    const weekResult = query(
        "SELECT COUNT(DISTINCT visitor_id) as count FROM visitors WHERE visited_at >= ?",
        [weekAgo]
    );
    const totalResult = query("SELECT COUNT(DISTINCT visitor_id) as count FROM visitors");

    return {
        today: todayResult[0]?.count || 0,
        week: weekResult[0]?.count || 0,
        total: totalResult[0]?.count || 0
    };
}

// ============ 管理操作 ============

function getAllUsers() {
    return query(`
        SELECT u.id, u.email, u.nickname, u.coins, u.created_at, u.last_login,
               (SELECT COUNT(*) FROM user_assets WHERE user_id = u.id) as asset_count,
               (SELECT COUNT(*) FROM link_submissions WHERE user_id = u.id AND status = 'approved') as contribution_count
        FROM users u
        WHERE u.is_admin = 0
        ORDER BY u.created_at DESC
    `);
}

function validateAdmin(username, password) {
    const user = queryOne('SELECT * FROM users WHERE email = ? AND is_admin = 1', [username]);
    if (!user) return null;
    if (bcrypt.compareSync(password, user.password_hash)) {
        return user;
    }
    return null;
}

// ============ 系统设置 ============

function getSetting(key) {
    const result = queryOne("SELECT value FROM settings WHERE key = ?", [key]);
    return result ? result.value : null;
}

function updateSetting(key, value) {
    const existing = queryOne("SELECT key FROM settings WHERE key = ?", [key]);
    if (existing) {
        run("UPDATE settings SET value = ? WHERE key = ?", [value, key]);
    } else {
        run("INSERT INTO settings (key, value) VALUES (?, ?)", [key, value]);
    }
    return true;
}

function getAdminStats() {
    const today = new Date().toISOString().split('T')[0];

    const totalUsers = query("SELECT COUNT(*) as count FROM users WHERE is_admin = 0")[0]?.count || 0;
    const totalData = query("SELECT COUNT(*) as count FROM data_files WHERE status = 'approved'")[0]?.count || 0;
    const totalAssets = query("SELECT COUNT(*) as count FROM user_assets")[0]?.count || 0;
    const pendingSubmissions = query("SELECT COUNT(*) as count FROM link_submissions WHERE status = 'pending'")[0]?.count || 0;
    const todaySubmissions = query("SELECT COUNT(*) as count FROM link_submissions WHERE date(created_at) = date(?)", [today])[0]?.count || 0;
    const todayDownloads = query("SELECT COUNT(*) as count FROM user_assets WHERE date(obtained_at) = date(?)", [today])[0]?.count || 0;

    return { totalUsers, totalData, totalAssets, pendingSubmissions, todaySubmissions, todayDownloads };
}

module.exports = {
    initDatabase,
    saveDatabase,
    query,
    queryOne,
    run,
    // 用户操作
    findUserByEmail,
    createUser,
    updateUser,
    addCoins,
    deductCoins,
    getUserCoins,
    // 数据文件操作
    createDataFile,
    getPublicDataPool,
    getDataFile,
    getAllDataFiles,
    getUserAssets,
    addUserAsset,
    markDataDownloaded,
    checkUserOwnsData,
    // 链接提交
    submitLink,
    getPendingSubmissions,
    getUserSubmissions,
    approveSubmission,
    rejectSubmission,
    getAllSubmissions,
    // 访问统计
    recordVisitor,
    getVisitorStats,
    // 系统设置
    getSetting,
    updateSetting,
    // 管理操作
    getAllUsers,
    validateAdmin,
    getAdminStats
};
