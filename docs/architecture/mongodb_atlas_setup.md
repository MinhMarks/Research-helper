# Hướng Dẫn Cài Đặt MongoDB Atlas

Hướng dẫn từng bước để chuyển hệ thống Research Helper từ JSON files sang MongoDB Atlas với Atlas Vector Search.

## Yêu Cầu Hệ Thống
- Tài khoản MongoDB Atlas (free tier M0 là đủ): https://cloud.mongodb.com
- Python 3.11+ và Node.js 20+
- `MONGODB_URI` từ Atlas

---

## Bước 1: Tạo Cluster MongoDB Atlas Miễn Phí

1. Vào https://cloud.mongodb.com và đăng ký tài khoản.
2. Click **"Create"** -> Chọn **Free (M0)**.
3. Chọn Provider: **AWS**, Region gần nhất (Singapore).
4. Đặt tên Cluster (ví dụ: `ResearchHelperCluster`).
5. Chờ ~3 phút để cluster được tạo.

### Tạo Database User
1. Vào **Database Access** -> **Add New Database User**.
2. Đặt Username: `researchhelper`, Password mạnh.
3. Quyền: **Atlas Admin** (để script tạo index được).
4. Click **Add User**.

### Whitelist IP
1. Vào **Network Access** -> **Add IP Address**.
2. Click **"Allow Access from Anywhere"** (0.0.0.0/0) để dễ dùng lúc dev.
3. Click **Confirm**.

### Lấy Connection String
1. Vào Cluster -> Click **"Connect"**.
2. Chọn **"Drivers"** -> Language: **Node.js**.
3. Copy chuỗi kết nối, có dạng:
   ```
   mongodb+srv://researchhelper:<password>@researchhelpercluster.xxxxx.mongodb.net/
   ```
4. Thay `<password>` bằng mật khẩu vừa tạo.

---

## Bước 2: Cấu Hình `.env`

Mở file `.env` trong thư mục gốc của project và thêm:

```env
# MongoDB Atlas
MONGODB_URI=mongodb+srv://researchhelper:YourPassword@researchhelpercluster.xxxxx.mongodb.net/
MONGODB_DB_NAME=research_helper
```

> **Lưu ý**: Không bao giờ commit file `.env` lên GitHub!

---

## Bước 3: Migrate Data Từ JSON Lên Atlas

```powershell
# Chạy từ thư mục gốc của project
node scripts/migrate_to_mongo.js
```

**Output mong đợi:**
```
🚀 Starting migration to MongoDB Atlas: research_helper
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ Connected to MongoDB Atlas

📁 Migrating Projects...
   ✅ 8 projects migrated.

📝 Migrating Logs...
   Progress: 1200/1200
   ✅ 1200 active logs migrated.
   ✅ Indexes created on logs collection.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🎉 Migration COMPLETE!
```

---

## Bước 4: Setup Python Backend & Vector Embeddings

```powershell
# Vào thư mục python-backend
cd python-backend

# Kích hoạt virtual env (nếu chưa có)
python -m venv venv
.\venv\Scripts\activate

# Cài tất cả dependencies (bao gồm pymongo, langchain-mongodb)
pip install -r requirements.txt

# Chạy setup script (tạo indexes + generate embeddings cho toàn bộ logs)
python setup_atlas.py
```

Script này sẽ:
- ✅ Kết nối Atlas và tạo collections.
- ✅ Generate vector embeddings (384 dimensions) cho toàn bộ logs cũ.
- ✅ Lưu vào collection `logs_vectors`.
- 📋 Hướng dẫn bạn tạo Vector Search Index trên Atlas UI.

---

## Bước 5: Tạo Atlas Vector Search Index (Thủ công, 1 lần)

1. Vào https://cloud.mongodb.com -> Chọn Cluster.
2. Vào **Collections** -> Chọn database `research_helper` -> Collection `logs_vectors`.
3. Vào tab **"Atlas Search"** -> Click **"Create Search Index"**.
4. Chọn **"JSON Editor"** và nhập:

```json
{
  "name": "vector_index",
  "type": "vectorSearch",
  "fields": [
    {
      "type": "vector",
      "path": "embedding",
      "numDimensions": 384,
      "similarity": "cosine"
    },
    {
      "type": "filter",
      "path": "projectId"
    }
  ]
}
```

5. Click **"Create Search Index"**. Chờ 1-2 phút để index build xong (status: Active).

---

## Bước 6: Khởi Động Lại App

```powershell
# Từ thư mục gốc
.\Start-Research-Helper.bat
```

Hoặc chạy riêng lẻ để debug:
```powershell
# Terminal 1: Node.js Backend
node server.js

# Terminal 2: Python AI Backend
cd python-backend && .\venv\Scripts\activate && uvicorn main:app --reload --port 8000

# Terminal 3: Vite Frontend
npm run dev
```

---

## Kiểm Tra Hoạt Động

### Test Node.js kết nối MongoDB
```powershell
node -e "import('./lib/db.js').then(m => m.getProjects()).then(p => console.log('Projects:', p.length)).catch(console.error)"
```

### Test Python kết nối MongoDB
```powershell
cd python-backend
python -c "from mongo_utils import get_db; db = get_db(); print('DB:', db.name if db else 'JSON Fallback')"
```

### Test Vector Search
Mở chatbot trong app và hỏi: **"Can you search for logs about CORS error?"**
Hệ thống sẽ dùng Atlas Vector Search thay vì FAISS local.

---

## Fallback Mode (Không Cần Atlas)

Nếu `MONGODB_URI` không được set trong `.env`, hệ thống **tự động fallback** về JSON files như cũ. Không có thay đổi nào trong trải nghiệm người dùng.

---

## Cấu Trúc Collections Trên Atlas

| Collection | Mô tả | Indexes |
|---|---|---|
| `projects` | Project metadata | `id` (unique) |
| `logs` | Research logs | `projectId`, `timestamp` |
| `logs_vectors` | Logs + embeddings | `log_id`, Atlas Vector Search `vector_index` |
