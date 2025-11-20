const fs = require('fs').promises;
const path = require('path');
const multer = require('multer');
const crypto = require('crypto');

class FileSystem {
    constructor() {
        this.basePath = path.join(__dirname, '..', 'database');
        this.uploadPath = path.join(__dirname, '..', 'uploads');
        fs.mkdir(this.uploadPath, { recursive: true });

    }

    getFilePath(filename) {
        return path.join(this.basePath, `${filename}.json`);
    }

    ensureEntry(item) {
        const entry = { ...(item || {}) };
        if (!entry.id) {
            entry.id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        }
        const now = new Date().toISOString();
        entry.createdAt = entry.createdAt || now;
        entry.updatedAt = now;
        return entry;
    }

    mergeArray(existing = [], incoming = []) {
        const map = new Map();
        existing.forEach((entry) => {
            const normalized = this.ensureEntry(entry);
            map.set(normalized.id, normalized);
        });
        incoming.forEach((entry) => {
            const normalized = this.ensureEntry(entry);
            if (map.has(normalized.id)) {
                map.set(normalized.id, {
                    ...map.get(normalized.id),
                    ...normalized,
                    updatedAt: new Date().toISOString()
                });
            } else {
                map.set(normalized.id, normalized);
            }
        });
        return Array.from(map.values());
    }

    async mergeData(existing, incoming) {
        if (!existing) {
            if (Array.isArray(incoming)) {
                return incoming.map((item) => this.ensureEntry(item));
            }
            return this.ensureEntry(incoming);
        }
        if (Array.isArray(existing)) {
            return this.mergeArray(existing, Array.isArray(incoming) ? incoming : [incoming]);
        }
        if (Array.isArray(incoming)) {
            return this.mergeArray([], incoming);
        }
        if (typeof existing === 'object' && typeof incoming === 'object') {
            return { ...existing, ...incoming, updatedAt: new Date().toISOString() };
        }
        return incoming;
    }

    // READ ------------------------------------------------
    async readData(filename) {
        const filePath = this.getFilePath(filename);

        try {
            const data = await fs.readFile(filePath, "utf8");
            return {
                message: "200",
                data: JSON.parse(data)
            };
        }
        catch (error) {
            return {
                message: `Error reading data: ${error.message}`,
                data: []
            };
        }
    }

    // WRITE ------------------------------------------------
    async writeData(filename, data) {
        const filePath = this.getFilePath(filename);

        try {
            await fs.mkdir(this.basePath, { recursive: true });  // ensure folder exists
            let existing;
            try {
                const content = await fs.readFile(filePath, "utf8");
                existing = JSON.parse(content);
            } catch (readErr) {
                if (readErr.code !== 'ENOENT') throw readErr;
            }
            const normalized = await this.mergeData(existing, data);
            await fs.writeFile(filePath, JSON.stringify(normalized, null, 2), "utf8");
            return {
                message: "200",
                data: normalized
            };
        }
        catch (error) {
            return {
                message: `Error writing data: ${error.message}`,
                data: []
            };
        }
    }

    // UPDATE ------------------------------------------------
    async updateData(filename, newItem) {
        if (!newItem || typeof newItem !== 'object') {
            return {
                message: 'Invalid payload: item must be an object',
                data: []
            };
        }

        const current = await this.readData(filename);
        const existingArray = Array.isArray(current.data) ? current.data : [];
        const normalized = this.ensureEntry(newItem);
        const index = existingArray.findIndex(entry => entry.id === normalized.id);
        if (index >= 0) {
            existingArray[index] = {
                ...existingArray[index],
                ...normalized,
                updatedAt: new Date().toISOString()
            };
        } else {
            existingArray.push(normalized);
        }

        return this.writeData(filename, existingArray);
    }

    // DELETE ------------------------------------------------
    async deleteItem(filename, id) {
        const current = await this.readData(filename);

        if (!Array.isArray(current.data)) {
            return { message: "Data is not an array", data: [] };
        }

        const filtered = current.data.filter(item => item.id !== id);

        return this.writeData(filename, filtered);
    }

    // ------------------- File Upload -------------------

    uploadFile() {
        const storage = multer.diskStorage({
            destination: (req, file, cb) => cb(null, this.uploadPath),
            filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
        });
        return multer({ storage });
    }

    // Delete uploaded file
    async deleteFile(filename) {
        const filePath = path.join(this.uploadPath, filename);
        try {
            await fs.unlink(filePath);
            return { message: "File deleted successfully" };
        } catch (error) {
            return { message: `Error deleting file: ${error.message}` };
        }
    }

    // List all uploaded files
    async listFiles() {
        try {
            const files = await fs.readdir(this.uploadPath);
            return { message: "200", files };
        } catch (error) {
            return { message: `Error reading files: ${error.message}`, files: [] };
        }
    }

}

module.exports = new FileSystem();
