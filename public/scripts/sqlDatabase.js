const mysql = require('mysql');

class SQLDatabase {
    constructor() {
        this.connection = null;
        this.dbConnected = false;

        this.dbConfig = {
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || 'ftp-soft-25',
            database: process.env.DB_NAME || 'cc_ofs'
        };
    }

    // Initialize DB connection
    initDb() {
        this.connection = mysql.createConnection(this.dbConfig);

        this.connection.connect((err) => {
            if (err) {
                this.dbConnected = false;
                console.error('[DB] Connection error:', err.code || '', err.message || err);
                return;
            }
            this.dbConnected = true;
            console.log('[DB] Connected to MySQL');
        });

        this.connection.on('error', (err) => {
            this.dbConnected = false;
            console.error('[DB] Connection error event:', err.code || '', err.message || err);
        });
    }

    // READ ------------------------------------------------
    readData(table, conditions = {}) {
        return new Promise((resolve, reject) => {
            let sql = `SELECT * FROM ??`;
            const values = [table];

            if (Object.keys(conditions).length > 0) {
                const whereClauses = [];
                for (let key in conditions) {
                    whereClauses.push(`${key} = ?`);
                    values.push(conditions[key]);
                }
                sql += ' WHERE ' + whereClauses.join(' AND ');
            }

            this.connection.query(sql, values, (err, results) => {
                if (err) return reject({ message: `Error reading data: ${err.message}`, data: [] });
                resolve({ message: '200', data: results });
            });
        });
    }

    // WRITE (INSERT) --------------------------------------
    writeData(table, data) {
        return new Promise((resolve, reject) => {
            this.connection.query(`INSERT INTO ?? SET ?`, [table, data], (err, result) => {
                if (err) return reject({ message: `Error writing data: ${err.message}`, data: [] });
                resolve({ message: '200', data: { id: result.insertId, ...data } });
            });
        });
    }

    // UPDATE ----------------------------------------------
    updateData(table, id, data) {
        return new Promise((resolve, reject) => {
            this.connection.query(`UPDATE ?? SET ? WHERE id = ?`, [table, data, id], (err) => {
                if (err) return reject({ message: `Error updating data: ${err.message}`, data: [] });
                resolve({ message: '200', data: { id, ...data } });
            });
        });
    }

    // DELETE ----------------------------------------------
    deleteItem(table, id) {
        return new Promise((resolve, reject) => {
            this.connection.query(`DELETE FROM ?? WHERE id = ?`, [table, id], (err) => {
                if (err) return reject({ message: `Error deleting data: ${err.message}` });
                resolve({ message: '200' });
            });
        });
    }
}

// Export single instance
module.exports = new SQLDatabase();