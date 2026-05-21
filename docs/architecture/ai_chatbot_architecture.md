# Tài Liệu Kiến Trúc AI & Chatbot - Research Helper

> **Cập nhật lần cuối:** 2026-05-07  
> **Mục đích:** Ghi lại đầy đủ các công nghệ AI đang hoạt động thực tế trên máy, phục vụ việc học tập, debug và phỏng vấn.

---

## Tổng Quan Hệ Thống (System Map)

Hệ thống gồm **3 tiến trình** chạy song song:

```
┌─────────────────────────────────────────────────────────────┐
│  Trình duyệt (React / Vite - port 5173)                     │
│  └── ChatWidget.jsx          ← UI chat của người dùng       │
└─────────────────────┬───────────────────────────────────────┘
                      │ POST /api/chat
                      ▼
┌─────────────────────────────────────────────────────────────┐
│  Node.js Express Server (port 3001)                         │
│  ├── server.js               ← API Hub, Chat Proxy          │
│  ├── tools.js                ← 8 AI Tools định nghĩa        │
│  ├── vectorUtils.js          ← RAG Embedding (Xenova)       │
│  └── mcp-server.js           ← MCP Server cho Claude        │
└─────────────────────┬───────────────────────────────────────┘
     │ Tool call proxy │ POST /api/evaluate_risk
     │                 │ POST /api/query_graph
                       ▼
┌─────────────────────────────────────────────────────────────┐
│  Python FastAPI AI Backend (port 8000)                      │
│  ├── main.py                 ← FastAPI entrypoint           │
│  ├── vector_store.py         ← Hybrid RAG (FAISS + BM25)   │
│  ├── graph_rag.py            ← GraphRAG (NetworkX + LLM)   │
│  ├── agents/                 ← LangGraph Multi-Agent        │
│  └── mcp_service.py          ← MCP Server (Python)         │
└─────────────────────────────────────────────────────────────┘
```

---

## 1. Chatbot UI (Frontend)

**File:** `src/components/ChatWidget.jsx`

### Mô tả
Widget chat nằm góc phải màn hình (fixed position). Người dùng nhập câu hỏi và nhận phản hồi từ AI. Hỗ trợ Markdown rendering thông qua `react-markdown`.

### Tính năng chính
- **Multi-turn conversation**: Gửi toàn bộ `history` (lịch sử hội thoại) mỗi lần gửi, giúp AI nhớ ngữ cảnh.
- **Model Selector**: Người dùng chọn model Gemini qua UI Settings (⚙️).
- **API Key Management**: API key lưu trong `localStorage` (nếu không có trong `.env`). Ưu tiên: Header Key > `.env` Key.
- **Markdown Rendering**: Phản hồi từ AI được render bằng `react-markdown`.

### Models có thể chọn
| Model | Ghi chú |
|---|---|
| `gemini-2.5-flash` | Mới nhất, mạnh nhất |
| `gemini-2.0-flash` | Nhanh, cân bằng |
| `gemini-2.0-flash-lite` | **Mặc định** - Tốt nhất cho Free Tier |
| `gemini-2.0-pro-exp` | Advanced, tốn quota hơn |

### Luồng hoạt động
```
User nhập → Enter/Send
  → fetch('POST /api/chat', { message, history, model })
  → Nhận { response } → Render Markdown → Hiển thị
```

---

## 2. Node.js Chat API - Bộ não xử lý

**File:** `server.js` (endpoint `POST /api/chat`)

### Mô tả
Đây là lớp Proxy AI trung gian. Nó nhận request từ Frontend, gọi Gemini API với danh sách Tool đính kèm, và xử lý Tool Calls (Function Calling).

### Cơ chế Function Calling (Agentic Loop)
```
Frontend → POST /api/chat
  ↓
server.js khởi tạo Gemini với danh sách 8 Tools
  ↓
Gemini quyết định: Có cần gọi Tool không?
  ├── Không → Trả lời text bình thường
  └── Có → Gọi handleToolCall(name, args)
               ↓
           handleToolCall thực thi Tool
               ↓
           Kết quả Tool → Gửi lại Gemini (turn 2)
               ↓
           Gemini tổng hợp câu trả lời cuối
               ↓
           Trả về Frontend
```

### API Key Resolution Logic
```javascript
// Ưu tiên: Header > .env
let apiKey = process.env.GEMINI_API_KEY;     // .env
if (headerKey && headerKey.trim() !== '') {
    apiKey = headerKey;                        // Từ UI Settings
}
```

---

## 3. Gemini API - LLM Engine

**Provider:** Google AI  
**Package:** `@google/generative-ai`  
**API:** Google Generative AI (Gemini)

### Cách khởi tạo (từ `server.js`)
```javascript
const client = new GoogleGenerativeAI(apiKey);
const aiModel = client.getGenerativeModel({
    model: "gemini-2.0-flash-lite",  // hoặc model do user chọn
    tools: [{ functionDeclarations: geminiTools }]
});
const chat = aiModel.startChat({ history: history || [] });
```

### Cách lấy API Key
1. Vào https://aistudio.google.com/
2. Click **"Get API Key"** → **"Create API key"**
3. Thêm vào `.env`: `GEMINI_API_KEY=AIzaSy...`

### Free Tier Limits (2026)
- `gemini-2.0-flash-lite`: 1500 requests/day, 1M tokens/day
- `gemini-2.0-flash`: 1500 requests/day
- Rate limit: 15 requests/phút

---

## 4. AI Tools (Function Calling System)

**File:** `tools.js`

Hệ thống có **8 Tools** mà AI có thể tự động gọi khi cần:

### Tool 1: `add_log`
- **Mục đích:** Thêm log nghiên cứu vào project
- **Input:** `projectName` (fuzzy match), `content`
- **Cách dùng:** *"Add a log to my NFST project: today I fixed the CORS bug"*

### Tool 2: `get_projects_nearing_completion`
- **Mục đích:** Lấy danh sách tất cả projects và trạng thái
- **Input:** Không có
- **Cách dùng:** *"Which projects are near completion?"*

### Tool 3: `analyze_recent_logs`
- **Mục đích:** Đọc 5 logs gần nhất để phân tích xu hướng
- **Input:** Không có
- **Cách dùng:** *"What have I been working on recently?"*

### Tool 4: `get_project_details`
- **Mục đích:** Lấy metadata đầy đủ của một project (pipeline, objectives...)
- **Input:** `projectName`
- **Cách dùng:** *"Tell me about my Vision Transformer project"*

### Tool 5: `search_knowledge_base` ⭐ (Vector RAG)
- **Mục đích:** Tìm kiếm ngữ nghĩa trong toàn bộ logs
- **Input:** `query`, `topK` (default 5)
- **Cơ chế:** Dùng **Xenova `all-MiniLM-L6-v2`** để embed query → Cosine similarity với `vectors.json`
- **Cách dùng:** *"How did we solve the CORS error in the API?"*

### Tool 6: `extract_lessons_learned`
- **Mục đích:** Tổng hợp bài học từ toàn bộ logs của 1 project
- **Input:** `projectName`
- **Cách dùng:** *"Extract lessons learned from my ResearchHelper project"*

### Tool 7: `evaluate_project_risk` 🐍 (Python A2A)
- **Mục đích:** Đánh giá Novelty Risk và Feasibility Risk của một ý tưởng
- **Input:** `idea`
- **Cơ chế:** Gọi `POST http://localhost:8000/api/evaluate_risk` → Python LangGraph chạy A2A
- **Cách dùng:** *"Evaluate the risk of building a multi-modal RAG system"*

### Tool 8: `query_knowledge_graph` 🐍 (Python GraphRAG)
- **Mục đích:** Truy vấn mạng lưới thực thể và quan hệ trong Knowledge Graph
- **Input:** `query`
- **Cơ chế:** Gọi `POST http://localhost:8000/api/query_graph` → Python NetworkX subgraph query
- **Cách dùng:** *"What relationships does 'Transformer' have in the knowledge graph?"*

---

## 5. Vector RAG (Node.js Layer)

**File:** `vectorUtils.js`  
**Package:** `@xenova/transformers`

### Mô tả
Hệ thống RAG (Retrieval-Augmented Generation) chạy **hoàn toàn local** trên Node.js, không cần server bên ngoài.

### Embedding Model
| Thuộc tính | Giá trị |
|---|---|
| Model Name | `Xenova/all-MiniLM-L6-v2` |
| Dimensions | 384 |
| Quantized | Có (nhỏ hơn, nhanh hơn) |
| Chạy ở | Node.js process (CPU) |
| Download lần đầu | ~25 MB (tự động) |

### Cơ chế hoạt động

#### Khi viết Log mới:
```
POST /api/storage/research_logs
  → Lưu vào logs.json
  → asyncSyncVectors() (background, không block)
    → Xenova embed log content
    → Lưu vector vào data/vectors.json
```

#### Khi search (`search_knowledge_base`):
```
Query string
  → Xenova embed query → queryVector (384 dims)
  → Đọc vectors.json (tất cả stored vectors)
  → Tính cosineSimilarity(queryVector, storedVector) cho mọi log
  → Sắp xếp giảm dần → Lấy top K
  → Lấy text từ logs.json theo IDs tìm được
  → Trả về cho Gemini để tổng hợp câu trả lời
```

### Similarity Formula
```javascript
// Cosine Similarity
dotProduct / (Math.sqrt(normA) * Math.sqrt(normB))
// Range: [-1, 1], càng gần 1 càng tương đồng ngữ nghĩa
```

### Files liên quan
- `data/vectors.json`: Lưu trữ tất cả embeddings (map: logId → vector)
- Cấu trúc mỗi entry:
```json
{
  "log-id-xyz": {
    "id": "log-id-xyz",
    "projectId": "project-id-abc",
    "hash": "base64-of-content",
    "vector": [0.023, -0.041, ..., 0.017]  // 384 numbers
  }
}
```

---

## 6. Python AI Backend (FastAPI)

**File:** `python-backend/main.py`  
**Port:** 8000  
**Package:** `fastapi`, `uvicorn`

### Endpoints
| Endpoint | Method | Mô tả |
|---|---|---|
| `/` | GET | Health check |
| `/api/evaluate_risk` | POST | Chạy LangGraph A2A Risk Assessment |
| `/api/query_graph` | POST | Query GraphRAG Knowledge Graph |

### Khởi động
```bash
cd python-backend
.\venv\Scripts\activate
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

---

## 7. GraphRAG - Knowledge Graph

**File:** `python-backend/graph_rag.py`  
**Packages:** `networkx`, `langchain-google-genai`

### Mô tả
Thay vì chỉ tìm kiếm theo vector similarity, GraphRAG **trích xuất Entities và Relationships** từ logs bằng LLM, xây dựng một mạng lưới kiến thức (Knowledge Graph).

### Cơ chế xây dựng Graph
```python
# Với mỗi log, gọi Gemini để extract:
# Entities: Author, Concept, Method, Dataset, Issue
# Relationships: "uses", "solves", "related_to", "mentions"
# → Thêm vào NetworkX Graph
# → Serialize thành data/knowledge_graph.json
```

### Cơ chế truy vấn
```python
def query_graph(query, depth=1):
    # 1. Tìm nodes khớp với từ khóa
    # 2. Mở rộng ra neighbors (depth hops)
    # 3. Trả về subgraph dạng JSON
```

### Storage
- `data/knowledge_graph.json`: Serialized NetworkX graph (node_link format)

---

## 8. Hybrid Vector Store (Python)

**File:** `python-backend/vector_store.py`  
**Packages:** `langchain-community`, `faiss-cpu`, `sentence-transformers`

### Mô tả
Kết hợp 2 kỹ thuật tìm kiếm:

| Kỹ thuật | Package | Tìm được |
|---|---|---|
| **Dense (FAISS)** | `faiss-cpu` + HuggingFace | Ngữ nghĩa (semantic) |
| **Sparse (BM25)** | `langchain-community` | Từ khóa chính xác (keyword) |

### EnsembleRetriever
```python
ensemble = EnsembleRetriever(
    retrievers=[bm25_retriever, faiss_retriever],
    weights=[0.4, 0.6]   # 40% BM25, 60% Dense
)
```

### Embedding Model (Python side)
- Model: `all-MiniLM-L6-v2` (HuggingFace SentenceTransformers)
- Dimensions: 384
- Chạy local, không cần API

---

## 9. LangGraph Multi-Agent (A2A)

**Files:** `python-backend/agents/`, `python-backend/workflows/`  
**Package:** `langgraph`, `langchain-google-genai`

### Agents

#### Researcher Agent (`agents/research_agent.py`)
- **Vai trò:** Phân tích, tổng hợp thông tin từ GraphRAG + Vector Store
- **LLM:** `gemini-2.0-flash` (temperature 0.2)
- **Tools:** `query_graph()`, `vector_store.search()`

#### Critic Agent (`agents/critic_agent.py`)
- **Vai trò:** Đánh giá rủi ro, phản biện
- **LLM:** `gemini-2.0-flash` (temperature 0, nghiêm ngặt)
- **Output format:**
```json
{
  "novelty_risk": 7,
  "feasibility_risk": 4,
  "status": "REJECTED",
  "feedback": "The idea overlaps with existing work on..."
}
```

### State Machine (LangGraph)
```
START
  │
  ▼
[Researcher Node] ──────────────────────┐
  │                                     │ (nếu REJECTED & iter < 3)
  ▼                                     │
[Critic Node] ──── route_next_step() ───┘
  │
  │ (nếu APPROVED hoặc iter >= 3)
  ▼
END
```

**State Schema:**
```python
class GraphState(TypedDict):
    idea: str          # Ý tưởng ban đầu
    analysis: str      # Bản phân tích của Researcher
    feedback: str      # Phản hồi của Critic
    status: str        # "PENDING" | "APPROVED" | "REJECTED"
    iterations: int    # Số vòng lặp (max 3)
```

---

## 10. MCP Server - Kết Nối Claude Desktop

**File:** `mcp-server.js` (Node.js), `python-backend/mcp_service.py` (Python)  
**Protocol:** Model Context Protocol (Anthropic)  
**Package:** `@modelcontextprotocol/sdk`

### MCP Node.js (mcp-server.js)
Expose toàn bộ 8 Tools (giống chatbot) dưới dạng MCP Server cho Claude Desktop.

**Resources:**
- `research://logs/all` - Toàn bộ logs
- `research://projects/all` - Toàn bộ projects

**Cách kết nối với Claude Desktop:**
```json
// Trong claude_desktop_config.json
{
  "mcpServers": {
    "research-helper": {
      "command": "node",
      "args": ["d:/UIT/Research/Tools/research-helper/mcp-server.js"]
    }
  }
}
```

### MCP Python (mcp_service.py)
Expose 2 Tools nặng về AI:
- `evaluate_project_risk` → Chạy LangGraph A2A
- `query_knowledge_graph` → Query NetworkX

---

## 11. Database & Storage

### Hiện tại (JSON Files - Mặc định)

| File | Nội dung | Size |
|---|---|---|
| `data/projects.json` | Tất cả projects | ~35 KB |
| `data/logs.json` | Tất cả research logs | ~8.5 MB |
| `data/vectors.json` | Vector embeddings (Node.js RAG) | ~520 KB |
| `data/stats.json` | Stats, progress tracking | Nhỏ |
| `data/global.json` | Cheatsheet, notes, achievements | ~3 KB |
| `data/knowledge_graph.json` | GraphRAG Knowledge Graph | Sinh khi cần |

### Sắp tới (MongoDB Atlas - T5)
- **Thay thế JSON** bằng MongoDB Atlas Cloud
- **Vector Search**: Atlas Vector Search thay FAISS
- **Migration script**: `scripts/migrate_to_mongo.js`
- **Setup guide**: `docs/architecture/mongodb_atlas_setup.md`

---

## 12. Tóm Tắt Package & Phiên Bản

### Node.js Packages (AI-liên quan)
| Package | Version | Dùng cho |
|---|---|---|
| `@google/generative-ai` | ^0.24.1 | Gọi Gemini API |
| `@xenova/transformers` | ^2.17.2 | Local embedding (RAG) |
| `@modelcontextprotocol/sdk` | ^1.25.1 | MCP Server |
| `mongodb` | latest | MongoDB Atlas driver |

### Python Packages (AI-liên quan)
| Package | Dùng cho |
|---|---|
| `langchain` | LLM chaining |
| `langgraph` | Multi-Agent State Machine |
| `langchain-google-genai` | Gemini trong Python |
| `langchain-mongodb` | Atlas Vector Search |
| `langchain-community` | FAISS, BM25 |
| `sentence-transformers` | Local embedding |
| `faiss-cpu` | Vector similarity (local) |
| `networkx` | Knowledge Graph |
| `pymongo` | MongoDB driver |
| `fastapi` + `uvicorn` | API Server |
| `mcp` | MCP Server (Python) |

---

## 13. Biến Môi Trường Cần Thiết

File `.env` trong thư mục gốc:

```env
# BẮT BUỘC: Gemini API Key
GEMINI_API_KEY=AIzaSy...

# TÙY CHỌN: MongoDB Atlas (T5)
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/
MONGODB_DB_NAME=research_helper
```

**Lấy Gemini API Key:** https://aistudio.google.com/app/apikey

---

## 14. Câu Hỏi Thường Gặp (FAQ)

**Q: AI dùng model gì mặc định?**  
A: `gemini-2.0-flash-lite` - nhanh, miễn phí.

**Q: Vector embedding chạy ở đâu?**  
A: Hoàn toàn local trên máy, dùng `Xenova/all-MiniLM-L6-v2`. Không gửi data ra ngoài.

**Q: Khi nào AI tự động gọi Tool?**  
A: Khi câu hỏi đòi hỏi data thực tế (VD: "logs của project X" → gọi `search_knowledge_base`, "thêm log" → gọi `add_log`).

**Q: Python backend có bắt buộc không?**  
A: Không. Chatbot cơ bản chạy với Node.js và Gemini là đủ. Python backend chỉ cần khi dùng `evaluate_project_risk` hoặc `query_knowledge_graph`.

**Q: MCP và Chatbot khác nhau như thế nào?**  
A: Chatbot (web UI) dành cho Sếp. MCP Server dành cho Claude Desktop - cho phép Claude sử dụng toàn bộ tools của Research Helper như một plugin.
