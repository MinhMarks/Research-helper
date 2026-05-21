# Chi tiết luồng hoạt động Agent-to-Agent (A2A)

Để Sếp dễ hình dung và áp dụng vào việc học/làm Portfolio cho vị trí AI Engineer, em đã "mổ xẻ" chi tiết cách hệ thống A2A (Agent-to-Agent) cãi nhau và phối hợp trong thư mục `python-backend/`.

## 1. Khai báo các Node (Các Agent Độc Lập)
Thay vì dùng 1 Agent nhồi nhét mọi Prompt (Rất dễ bị ảo giác - Hallucination), chúng ta chia làm 2 Nodes chuyên biệt trong LangGraph.

### Node 1: Researcher Agent (`research_agent.py`)
- **Vai trò**: "Kỹ sư dữ liệu". Chuyên đi tìm kiếm và tổng hợp thông tin.
- **Input**: Ý tưởng của Sếp + *(Nếu có)* Phản hồi từ Critic.
- **Công cụ (Tools)**: 
  - Gọi hàm `query_graph()` quét qua NetworkX để tìm Entity/Relationship (GraphRAG).
  - Gọi hàm `search()` quét qua FAISS & BM25 để lấy text chi tiết (VectorRAG).
- **Output**: Một bản phân tích (Analysis) dày đặc trích dẫn thật từ Database.

### Node 2: Critic Agent (`critic_agent.py`)
- **Vai trò**: "Hội đồng phản biện". Chuyên chấm điểm rủi ro.
- **Input**: Ý tưởng ban đầu + Bản phân tích của Researcher.
- **Luật (Rules)**: KHÔNG được phép tìm kiếm thông tin mới. Chỉ được dùng suy luận Logic để soi lỗi.
- **Output**: Trả về định dạng JSON nghiêm ngặt chứa:
  - `novelty_risk` (Điểm rủi ro trùng lặp ý tưởng).
  - `feasibility_risk` (Điểm rủi ro thiếu hụt dữ liệu/công cụ).
  - `status`: APPROVED hoặc REJECTED.
  - `feedback`: Lời khuyên để Researcher sửa lại.

---

## 2. Kết nối bằng LangGraph State Machine (`workflows/risk_assessment.py`)
Đây là phần cốt lõi (Core Engine) của hệ thống A2A. Khác với LangChain Agent thông thường chạy theo chuỗi tuyến tính (Chain), LangGraph cho phép chạy theo Vòng lặp (Cyclic Graph) có kiểm soát.

```python
# 1. Khởi tạo State chung (Bộ nhớ dùng chung giữa 2 Agent)
class GraphState(TypedDict):
    idea: str
    analysis: str
    feedback: str
    status: str
    iterations: int

workflow = StateGraph(GraphState)

# 2. Thêm Node (Các tác nhân) vào Graph
workflow.add_node("research", self.run_researcher)
workflow.add_node("critique", self.run_critic)

# 3. Mũi tên cố định: Làm xong research xong BẮT BUỘC phải chuyển qua critique
workflow.add_edge("research", "critique")

# 4. Mũi tên rẽ nhánh (Conditional Edge) từ critique
workflow.add_conditional_edges(
    "critique",
    self.route_next_step, # Hàm kiểm tra logic
    {
        "continue": "research", # Trạng thái REJECTED -> Bắt Researcher làm lại
        "end": END              # Trạng thái APPROVED -> Kết thúc, trả về UI
    }
)
```

---

## 3. Quá trình "Học và Sửa sai" (Self-Reflection)
Điểm ăn tiền của A2A nằm ở việc **Bắt ép Agent tự sửa lỗi thông qua Feedback**.

Khi Critic trả về trạng thái `REJECTED`, ví dụ nó chê: *"Bản phân tích chưa nêu rõ chúng ta dùng thư viện gì để giải quyết CORS"*.
Trạng thái này được LangGraph đẩy ngược về `Researcher`. Ở vòng lặp thứ 2 (iteration 2), `Researcher` sẽ nhận được Prompt mới:

> **Ý tưởng ban đầu:** Xây hệ thống API.
> **Previous Feedback to address:** Bạn cần nêu rõ việc dùng thư viện gì để giải quyết CORS dựa theo database.

Nhờ có Feedback này, **Researcher sẽ tự động thay đổi từ khóa tìm kiếm (Query)** trong GraphRAG (VD: search từ khóa "CORS library") để moi thêm dữ liệu và viết lại bản phân tích tốt hơn!

---

## 4. Ứng dụng thực tế vào Job Description (Risk / Payments)
Kiến trúc Sếp đang cầm trong tay y hệt cách các công ty tài chính lớn (FinTech) dùng GenAI: 
1. Một Agent (Researcher) đề xuất phê duyệt khoản vay dựa trên báo cáo tài chính.
2. Một Agent khác (Critic) đóng vai trò Risk Management, dò tìm kẽ hở gian lận. 
3. Chúng tự động *debate* cho đến khi rủi ro (Risk) được giảm thiểu xuống mức an toàn.

> Bằng cách trình bày kiến trúc LangGraph vòng lặp này, Sếp hoàn toàn có thể chứng minh năng lực thiết kế "Hệ thống AI đáng tin cậy" (Reliable AI System) cho nhà tuyển dụng!
