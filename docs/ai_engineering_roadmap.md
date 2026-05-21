# AI Engineering Roadmap — Research Helper

> **Góc độ đánh giá:** AI Engineer đang build một hệ thống RAG + Multi-Agent phục vụ nghiên cứu cá nhân.  
> **Ngày đánh giá:** 2026-05-07  
> **Trạng thái hiện tại:** MVP Production-ready với MongoDB Atlas + Gemini.

---

## 🗺️ Bức Tranh Toàn Cảnh

```
[Frontend React]
      ↓ fetch /api/chat
[Node.js Express]  ←→  [Gemini API] ←→ [8 Function Calling Tools]
      ↓                      ↓
[JSON Files / MongoDB Atlas]  [Xenova RAG (Node.js)]
                              ↓
               [Python FastAPI :8000]
                   ├── FAISS + BM25 Hybrid Search
                   ├── GraphRAG (NetworkX)
                   └── LangGraph A2A (Researcher + Critic)
```

**Điểm mạnh hiện tại:**
- ✅ Dual-mode storage (Atlas / JSON fallback)
- ✅ Hybrid Search (Dense + Sparse)
- ✅ Function Calling với 8 tools
- ✅ Multi-Agent A2A với LangGraph
- ✅ MCP Server cho Claude Desktop
- ✅ GraphRAG với entity extraction

---

## 🚨 P0 — Quan Trọng Nhất (Ảnh Hưởng Chất Lượng Ngay)

### 1. Token Context Overflow — `server.js`

**Vấn đề:** Toàn bộ lịch sử chat được gửi lên Gemini mỗi lần, không có giới hạn.  
Khi chat dài 50-100 tin → **vượt context window → lỗi hoặc câu trả lời kém**.

```javascript
// Hiện tại: Gửi TOÀN BỘ history — nguy hiểm!
const history = messages.map(m => ({ role, parts }));

// Nên làm: Rolling window (giữ N tin gần nhất)
const MAX_HISTORY = 20;
const history = messages.slice(-MAX_HISTORY).map(...);
```

**Cách fix tốt hơn:** Summarization — sau 20 tin, gọi Gemini tóm tắt lịch sử cũ thành 1 đoạn ngắn.

---

### 2. Không Có Streaming Response

**Vấn đề:** Người dùng phải đợi 5-15 giây mới thấy phản hồi → UX tệ.  
Gemini SDK hỗ trợ streaming nhưng code chưa dùng.

```javascript
// Thêm vào server.js
const result = await chat.sendMessageStream(message);
res.setHeader('Content-Type', 'text/event-stream');
for await (const chunk of result.stream) {
    res.write(`data: ${chunk.text()}\n\n`);
}
res.end();
```

---

### 3. Knowledge Graph Không Tự Cập Nhật

**Vấn đề:** `knowledge_graph.json` chỉ build 1 lần từ 5 logs đầu tiên.  
Khi Sếp thêm logs mới, Graph **không tự biết**.

**Cần làm:** Trigger rebuild graph khi có log mới:
```python
# Trong main.py — endpoint mới
@app.post("/api/rebuild_graph")
def rebuild_graph():
    gr.build_graph_from_scratch()  # Đọc từ MongoDB, rebuild
    return {"status": "ok", "nodes": gr.graph.number_of_nodes()}
```

---

## 🔴 P1 — Ảnh Hưởng Lớn Đến AI Quality

### 4. Không Có RAG Evaluation Pipeline

**Vấn đề:** Không biết RAG đang tốt hay xấu. Tìm kiếm "CORS error" có trả về đúng log không?

**Cần implement:**
- **Faithfulness**: Câu trả lời có dựa trên context tìm được không?
- **Answer Relevancy**: Câu trả lời có liên quan đến câu hỏi không?
- **Context Recall**: Tìm được bao nhiêu % tài liệu liên quan?

```python
# Gợi ý: Dùng RAGAS để auto-evaluate
from ragas import evaluate
from ragas.metrics import faithfulness, answer_relevancy, context_recall
```

---

### 5. Không Có User Feedback Loop

**Vấn đề:** AI trả lời sai nhưng không có cách nào biết để cải thiện.  
**Thiếu:** Nút 👍/👎 sau mỗi câu trả lời → lưu vào DB → dùng để fine-tune prompt.

```jsx
// Thêm vào ChatWidget
<div>
    <button onClick={() => rateMsgGood(i)}>👍</button>
    <button onClick={() => rateMsgBad(i)}>👎</button>
</div>
```

---

### 6. Prompt Engineering Chưa Được Tối Ưu

**Vấn đề:** Gemini được gọi mà không có **System Prompt** nào định hướng vai trò.  
Khi không có system prompt, Gemini không biết ngữ cảnh = trợ lý nghiên cứu.

```javascript
// Thêm vào server.js
const aiModel = client.getGenerativeModel({
    model: chatModel,
    tools: [{ functionDeclarations: geminiTools }],
    systemInstruction: {
        parts: [{
            text: `You are a Research Assistant for an AI researcher.
You have access to their research logs, projects, and a knowledge graph.
Always search the knowledge base before answering from general knowledge.
When you find relevant logs, cite them with [Log: date].
Current date: ${new Date().toISOString().split('T')[0]}`
        }]
    }
});
```

---

### 7. Hybrid Search Weight Chưa Được Tuned

**Vấn đề:** `weights=[0.4, 0.6]` (BM25/FAISS) là con số ngẫu nhiên, chưa được đánh giá.

**Cần làm:** Tạo test set gồm 20-30 câu hỏi + expected documents, rồi sweep các weight:
```python
for bm25_w in [0.2, 0.3, 0.4, 0.5]:
    faiss_w = 1 - bm25_w
    # Đánh giá NDCG / MRR với từng combination
```

---

### 8. LangGraph Thiếu Parallel Tool Execution

**Vấn đề:** Khi Gemini muốn gọi nhiều tool cùng lúc (VD: search_knowledge_base + query_knowledge_graph), code xử lý tuần tự.

```javascript
// Hiện tại: Tuần tự — chậm
for (const c of call) {
    const toolResult = await handleToolCall(c.name, c.args);
}

// Nên: Song song — nhanh hơn 2-3x
const toolResults = await Promise.all(
    call.map(c => handleToolCall(c.name, c.args))
);
```

---

## 🟡 P2 — Tốt Cho Production

### 9. Không Có Rate Limiting

**Vấn đề:** Không có gì ngăn 100 request/giây đến `/api/chat` → tốn tiền API.

```javascript
import rateLimit from 'express-rate-limit';
const chatLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 phút
    max: 20, // Tối đa 20 request/phút
    message: 'Too many requests, please slow down.'
});
app.post('/api/chat', chatLimiter, async (req, res) => { ... });
```

---

### 10. Không Có Observability / LLM Tracing

**Vấn đề:** Không biết mỗi lần chat tốn bao nhiêu token, bao nhiêu tiền, latency bao lâu.

**Gợi ý nhanh:** Dùng LangSmith (miễn phí):
```python
# Trong .env
LANGCHAIN_API_KEY=your_key
LANGCHAIN_TRACING_V2=true
LANGCHAIN_PROJECT="research-helper"

# Tất cả LangChain/LangGraph calls sẽ được log tự động
```

---

### 11. Vector Staleness — Vectors Không Được Cập Nhật Tự Động

**Vấn đề:** Khi log thay đổi nội dung, embedding cũ vẫn dùng hash check để skip.  
Nhưng nếu **model embedding thay đổi** (VD: nâng cấp từ MiniLM lên E5-large), tất cả vector cũ đều **stale** mà không biết.

**Cần làm:** Lưu thêm `model_version` trong document vector:
```json
{
  "embedding": [...],
  "model_version": "all-MiniLM-L6-v2-v1",
  "embedded_at": "2026-05-07T..."
}
```

---

### 12. Thiếu Idempotent Agent Calls

**Vấn đề:** Tool `add_log` có thể bị gọi 2 lần nếu mạng chập chờn → duplicate logs.

**Fix:** Thêm idempotency key:
```javascript
const newLog = {
    id: crypto.randomUUID(),
    idempotency_key: crypto.createHash('md5')
        .update(projectId + content + Date.now().toString().slice(0,-3))
        .digest('hex'),
    ...
};
```

---

## 🟢 P3 — Nâng Cấp AI Capabilities

### 13. Multi-Modal RAG (Ảnh trong Logs)

**Cơ hội:** Logs của Sếp có field `images[]` nhưng hiện tại không được index.  
**Gemini 2.5 hỗ trợ multi-modal** → có thể embed cả ảnh + text cùng nhau.

---

### 14. Citation & Source Attribution

**Vấn đề:** AI trả lời "Bạn đã gặp CORS error vào tháng 3" nhưng không cho biết log nào.

**Cần làm:** Sau khi `search_knowledge_base` trả về kết quả, yêu cầu Gemini trích dẫn nguồn:
```
[Nguồn: Log ngày 2026-03-15, Project: ResearchHelper]
```

---

### 15. Auto-Summarization của Long Projects

**Cơ hội:** Project có 100+ logs → dùng Gemini tự động sinh ra "Project Summary" định kỳ → lưu vào Atlas → dùng làm context nhanh.

---

### 16. Conversation Export & Search History

**Cơ hội:** Lưu lại các cuộc hội thoại quan trọng để reference sau → xây "chat history" như ChatGPT.

---

## 📋 Tóm Tắt Ưu Tiên

| # | Hạng mục | Priority | Effort | Impact |
|---|---|---|---|---|
| 1 | Rolling Window History | P0 | 30 phút | Ngăn token overflow |
| 2 | Streaming Response | P0 | 2 giờ | UX tăng cực mạnh |
| 3 | Auto-rebuild Knowledge Graph | P0 | 1 giờ | Knowledge luôn fresh |
| 4 | System Prompt | P1 | 15 phút | AI thông minh hơn ngay |
| 5 | Parallel Tool Execution | P1 | 1 giờ | Speed 2-3x |
| 6 | Feedback Loop (👍👎) | P1 | 3 giờ | Data để improve |
| 7 | Rate Limiting | P2 | 30 phút | Bảo vệ quota API |
| 8 | LangSmith Tracing | P2 | 15 phút | Observability |
| 9 | RAG Evaluation (RAGAS) | P2 | 1 ngày | Biết RAG tốt không |
| 10 | Multi-modal RAG | P3 | 1 tuần | Search cả ảnh |

---

## 🎯 Đề Xuất "Quick Win" Tuần Này

3 việc có thể làm ngay trong **2 giờ**, impact cao nhất:

1. **System Prompt** (15 phút) → AI ngay lập tức trả lời chất lượng hơn
2. **Rolling Window History** (30 phút) → Ngăn lỗi token overflow khi chat dài  
3. **LangSmith Tracing** (15 phút) → Bắt đầu quan sát hệ thống, biết đang tốn bao nhiêu token
