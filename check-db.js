const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

async function checkDB() {
    const SQL = await initSqlJs();
    const dbPath = path.join(__dirname, 'geoshare.db');
    
    let db;
    if (fs.existsSync(dbPath)) {
        const buffer = fs.readFileSync(dbPath);
        db = new SQL.Database(buffer);
        console.log('数据库文件大小:', buffer.length, 'bytes');
    } else {
        console.log('数据库文件不存在!');
        return;
    }

    // 检查表结构
    const tables = db.exec("SELECT name FROM sqlite_master WHERE type='table'");
    console.log('数据库中的表:', tables[0]?.values?.map(r => r[0]));

    // 检查 data_files 表
    const dataFiles = db.exec("SELECT id, filename FROM data_files ORDER BY id");
    console.log('\ndata_files 表记录数:', dataFiles[0]?.values?.length || 0);
    console.log('\n所有数据:');
    dataFiles[0]?.values?.forEach(row => {
        console.log(`  ID ${row[0]}: ${row[1]}`);
    });
}

checkDB().catch(console.error);
