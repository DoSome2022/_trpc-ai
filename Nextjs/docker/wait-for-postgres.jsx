const { Client } = require('pg');
const { exec } = require('child_process');
const util = require('util');

const execPromise = util.promisify(exec);

async function waitForPostgres(maxRetries = 30, delay = 1000) {
    console.log('⏳ 等待 PostgreSQL 資料庫連線...');
    
    const client = new Client({
        user: process.env.POSTGRES_USER,
        password: process.env.POSTGRES_PASSWORD,
        database: process.env.POSTGRES_DB,
        host: process.env.POSTGRES_HOST,
        port: parseInt(process.env.POSTGRES_PORT || '5432')
    });

    for (let i = 0; i < maxRetries; i++) {
        try {
            await client.connect();
            console.log('✅ PostgreSQL 資料庫已準備就緒!');
            
            // 執行 Prisma migration
            console.log('📦 執行 Prisma migration...');
            await execPromise('npx prisma migrate deploy');
            console.log('✅ Prisma migration 完成!');
            
            await client.end();
            return true;
        } catch (error) {
            console.log(`⏳ 等待 PostgreSQL 啟動... (${i + 1}/${maxRetries})`);
            if (error.code === 'ECONNREFUSED') {
                await new Promise(resolve => setTimeout(resolve, delay));
            } else {
                console.error('❌ 資料庫錯誤:', error.message);
                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }
    }
    
    console.error('❌ 無法連接至 PostgreSQL 資料庫!');
    process.exit(1);
}

// 執行等待函數
waitForPostgres()
    .then(() => {
        console.log('✅ 所有檢查通過，啟動應用...');
    })
    .catch(error => {
        console.error('❌ 啟動失敗:', error);
        process.exit(1);
    });