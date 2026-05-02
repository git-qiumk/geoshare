const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

async function insertData() {
    const SQL = await initSqlJs();
    const dbPath = path.join(__dirname, 'geoshare.db');
    let db;
    
    if (fs.existsSync(dbPath)) {
        const fileBuffer = fs.readFileSync(dbPath);
        db = new SQL.Database(fileBuffer);
    } else {
        db = new SQL.Database();
    }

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

    let addedCount = 0;
    initialData.forEach(item => {
        const exists = db.exec(`SELECT id FROM data_files WHERE filename = '${item.filename.replace(/'/g, "''")}'`);
        if (exists.length === 0 || exists[0].values.length === 0) {
            db.run(`INSERT INTO data_files (filename, description, file_type, uploader_id, uploader_email, netdisk_link, netdisk_pwd, status)
                    VALUES (?, ?, ?, ?, ?, ?, ?, 'approved')`,
                [item.filename, '', '', 1, 'admin666@geoshare.com', item.link, item.pwd]);
            console.log(`添加: ${item.filename}`);
            addedCount++;
        } else {
            console.log(`已存在: ${item.filename}`);
        }
    });

    const data = db.export();
    fs.writeFileSync(dbPath, Buffer.from(data));
    console.log(`\n完成! 共添加 ${addedCount} 条数据`);
}

insertData().catch(console.error);
