# Practice backend analysis

## Overview
- Lightweight Express app (CommonJS, Node 18+ assumed) that demonstrates file-backed CRUD operations instead of a SQL database.
- The entry point is `practice/index.js`, which wires routes to the `FileSystem` helper in `public/scripts/fileSystem.js`.
- CORS and JSON body parsing are enabled, but there is no authentication or rate limiting, making it ideal for local prototyping.

## Dependencies and scripts
- `express` 5.x powers routing and middleware handling.
- `cors` enables cross-origin requests from browsers during development (no origin restrictions configured).
- `mysql` is installed but currently unused; the focus stays on filesystem IO.
- `multer` supports file uploads/deletions in the `/upload/:rootPath` routes.
- `nodemon` is listed as a dependency, implying the repo favors fast local iteration via `nodemon index.js` (no `package.json` scripts defined though).

## Directory structure
```
practice/
├── index.js                # Express router wiring
├── package.json
├── public/
│   ├── database/           # Json data store for read/write/update/delete operations (e.g., site.json)
│   ├── uploads/            # Disk destination for multer uploads
│   └── scripts/
│       └── fileSystem.js   # Helper providing CRUD + upload helper methods
```

## FileSystem responsibilities
- `readData(filename)` loads `public/database/<filename>.json`, returns `{ message, data }` with graceful error handling.
- `writeData(filename, data)` ensures the directory exists before serializing the payload to disk (overwrites the file).
- `updateData()` fetches current array data, appends the new item, and rewrites the file (acts as append-by-replace).
- `deleteItem()` filters array entries by `id` once `readData()` returns an array.
- File uploads go into `public/uploads`; helpers `uploadFile()` (multer) and `deleteFile()` manage that directory.

## Express routes (defined in `index.js`)
| Route | Method | Purpose |
| --- | --- | --- |
| `/:rootPath` | `GET` | `fileSystem.readData(rootPath)` — returns JSON data for `<rootPath>.json`. |
| `/:rootPath` | `POST` | `fileSystem.writeData(rootPath, body)` — overwrites/creates the JSON file with the request body. |
| `/:rootPath` | `PUT` | `fileSystem.updateData(rootPath, body)` — appends `body` to existing array data. |
| `/:rootPath` | `DELETE` | `fileSystem.deleteItem(rootPath, body.id)` — removes entry by `id`. |
| `/upload/:rootPath` | `GET` | Proxy to `readData`, reusing the same helper (mostly for previewing upload metadata). |
| `/upload/:rootPath` | `POST` | Accepts multipart file, stores it via multer, and returns `req.file` info. |
| `/upload/:rootPath` | `PUT` | Same as `/:rootPath` `PUT`, reusing `updateData`. |
| `/upload/:rootPath` | `DELETE` | Deletes a file from `public/uploads` using `fileSystem.deleteFile(filename)`.

Each route logs errors and returns a JSON `{ message, data }` or error message. DELETE/PUT routes require request bodies and respond with HTTP 400 if they are missing required inputs.

## Environment & runtime notes
- Listens on `process.env.PORT || 3000`; no `.env` file is checked in, so defaults to port 3000 for local development.
- Because `cors()` is unconfigured, the API accepts requests from any origin by default.
- The `FileSystem` class creates the upload directory at startup and operates entirely synchronously (via async/await), so there are no raw callbacks beyond multer.

## Suggestions / Observations (addressed)
1. Update paths now validate `newItem`, assign deterministic `id`/timestamp values, and replace duplicates instead of blindly pushing new objects.
2. Writes now merge with existing payloads when appropriate, reducing the risk of clients clobbering each other's data when multiple writes happen quickly.
3. The `mysql` dependency has been removed so the repo stays focused on the filesystem-based practice surface.
4. Upload handlers wrap multer in `try/catch` and automatically delete any partially stored file on failure so uploads stay clean.
5. See “Available data files” below for the stock JSON resources you can target with the `/:rootPath` APIs.

## Available data files
- `public/database/site.json` – contains hero/metadata metrics that pulse through the marketing pages (examples added earlier).
- `public/database/entries.json` – serves as an appendable array for experimentation with writing, updating, and deleting records.
- Add any other `<name>.json` under `public/database`; the CRUD layer handles JSON objects or arrays, storing them by filename without further config.

## How to exercise
to run the server:
```bash
cd practice
node index.js
```
Use HTTP clients (curl/Postman) to hit `http://localhost:3000/site` or `http://localhost:3000/upload/site` and inspect `/public/database/site.json` for persisted data.
