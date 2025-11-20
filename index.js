const express = require('express');
const cors = require('cors');

const fileSystem = require('./public/scripts/fileSystem');

const app = express();
app.use(express.json());
app.use(cors());

const port = Number(process.env.PORT || 3000);

app.get('/', (req, res) => {
    res.send('SQL-backed CRUD server is running and database is connected');
});

app.route('/:rootPath')
    // READ all data
    .get(async (req, res) => {
        const { rootPath } = req.params;
        try {
            const data = await fileSystem.readData(rootPath);
            console.log('API response:', data);
            res.json(data.data);
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    })

    // CREATE / WRITE new data (replace or create file)
    .post(async (req, res) => {
        const { rootPath } = req.params;
        const newData = req.body;
        try {
            const response = await fileSystem.writeData(rootPath, newData);
            res.json(response);
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    })

    // UPDATE (add new item to existing data array)
    .put(async (req, res) => {
        const { rootPath } = req.params;
        const newItem = req.body;
        try {
            const response = await fileSystem.updateData(rootPath, newItem);
            res.json(response);
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    })

    // DELETE item by id
    .delete(async (req, res) => {
        const { rootPath } = req.params;
        const { id } = req.body; // you can also get id from query params
        if (!id) return res.status(400).json({ message: 'ID is required for delete' });

        try {
            const response = await fileSystem.deleteItem(rootPath, id);
            res.json(response);
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    });

app.route('/upload/:rootPath')
    .get(async (req, res) => {
        const { rootPath } = req.params;
        try {
            const data = await fileSystem.readData(rootPath);
            console.log('API response:', data);
            res.json(data);
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    })
    .post(fileSystem.uploadFile().single('uploadedFile'), async (req, res) => {
        const { rootPath } = req.params;
        if (!req.file) {
            return res.status(400).json({ message: 'No file uploaded' });
        }
        try {
            res.json({
                message: 'File uploaded successfully',
                fileInfo: req.file,
                uploadPath: rootPath
            });
        } catch (err) {
            if (req.file) {
                try {
                    await fileSystem.deleteFile(req.file.filename);
                } catch (cleanupErr) {
                    console.error('Failed to remove partial upload:', cleanupErr);
                }
            }
            res.status(500).json({ message: err.message });
        }
    })
    .put(async (req, res) => {
        const { rootPath } = req.params;
        const newItem = req.body;
        try {
            const response = await fileSystem.updateData(rootPath, newItem);
            res.json(response);
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    })
    .delete(async (req, res) => {
        const { rootPath } = req.params;
        const { filename } = req.body;
        if (!filename) {
            return res.status(400).json({ message: 'Filename is required for deletion' });
        }
        try {
            const response = await fileSystem.deleteFile(filename);
            res.json(response);
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    });


app.listen(port);