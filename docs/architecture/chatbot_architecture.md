# Kiến trúc & Cơ chế hoạt động của Research Helper Chatbot

Tài liệu này bổ trợ bằng các **đoạn mã nguồn (Code Snippets) thực tế** để mô tả chi tiết cách hệ thống Chatbot trong dự án CS ResearchOS được thiết kế.

---

## 1. Giao diện tin nhắn (Frontend - `ChatWidget.jsx`)

### Lưu trữ State và Cấu hình
Sử dụng React Hook để giữ lịch sử hội thoại, khóa API và mô hình AI được chọn, đồng bộ với `localStorage` để không bị mất khi F5 trình duyệt.

```jsx
const [messages, setMessages] = useState([]); // [{"role": "user", "content": "..."}]
const [input, setInput] = useState('');
const [apiKey, setApiKey] = useState(localStorage.getItem('gemini_api_key') || '');
const [selectedModel, setSelectedModel] = useState(localStorage.getItem('gemini_model') || 'gemini-2.0-flash-lite');

// Hàm lưu cài đặt
const saveSettings = () => {
    localStorage.setItem('gemini_api_key', apiKey);
    localStorage.setItem('gemini_model', selectedModel);
    setShowSettings(false);
};
```

### Chức năng Gửi & Bẫy lỗi (Error Handling)
Logic cốt lõi khi người dùng nhấn "Gửi" (`handleSend`). Ở đây hệ thống dọn dẹp tin nhắn cũ thành mảng `history` và xử lý riêng biệt lỗi hết Token `429`.

```jsx
const handleSend = async () => {
    // 1. Chuẩn bị đầu vào
    const history = messages.map(m => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.content }]
    }));
    
    try {
        // 2. Gọi Proxy Server nội bộ
        const res = await fetch('/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': apiKey // Header Auth tùy chỉnh
            },
            body: JSON.stringify({ message: input, history, model: selectedModel })
        });
        const data = await res.json();
        // Cập nhật giao diện...
    } catch (error) {
        // 3. Cơ chế Bẫy Lỗi (Ngăn crash giao diện)
        let errorMsg = `Error: ${error.message}`;
        if (errorMsg.includes('429') || errorMsg.includes('quota')) {
            errorMsg = "⚠️ **API Quota Exceeded**\n\nYour Gemini API Key has run out of free requests...";
        }
        setMessages(prev => [...prev, { role: 'model', content: errorMsg }]);
    }
}
```

---

## 2. Máy chủ trung tâm (Backend - `server.js`)

Node.js Backend là trạm trung chuyển (Proxy) đảm bảo trình duyệt không gọi trực tiếp ra Google (Bảo mật CORS).

### Xác thực API Key (Auth Override)
Ưu tiên lấy `API Key` được người dùng nhập từ giao diện (truyền qua Header) hơn là Key lưu trong file `.env`.

```js
app.post('/api/chat', async (req, res) => {
    const { message, history, model } = req.body;
    const envKey = process.env.GEMINI_API_KEY;
    const headerKey = req.headers['x-api-key'];

    // Ưu tiên Header Key
    let apiKey = envKey;
    if (headerKey && headerKey.trim() !== '') {
        apiKey = headerKey.trim();
    }
```

### Xử lý Function Calling (Quyết định khả năng Agent của Chatbot)
Đây là đoạn code quan trọng nhất, nơi Gemini ngừng làm một cái máy trả lời ngôn ngữ thông thường để thực thi các nghiệp vụ thực tế (Đọc ghi JSON).

```js
    // 1. Khởi tạo Mô hình với cấu trúc Tools
    const client = new GoogleGenerativeAI(apiKey);
    const aiModel = client.getGenerativeModel({
        model: model || "gemini-2.0-flash-lite", // Fallback Default
        tools: [{ functionDeclarations: geminiTools }] // Khai báo Tools cho Google
    });

    const chat = aiModel.startChat({ history: history || [] });
    // AI sẽ phản hồi tin nhắn của user
    const result = await chat.sendMessage(message);
    const response = await result.response;
    
    // 2. AI RA QUYẾT ĐỊNH (Kiểm tra xem nó có muốn dùng Tool không?)
    const call = response.functionCalls(); 

    if (call && call.length > 0) {
        // 3. THỰC THI TOOL (Vòng lặp chạy Local Code)
        const apiRes = [];
        for (const c of call) {
            // handleToolCall là hàm gọi từ tools.js để can thiệp CSDL
            const toolResult = await handleToolCall(c.name, c.args, DATA_DIR);
            
            // Cấu trúc lại kết quả chạy mã cho AI
            apiRes.push({
                functionResponse: {
                    name: c.name,
                    response: { name: c.name, content: toolResult.content }
                }
            });
        }
        // 4. PHẢN HỒI LẠI CHO AI (Bơm ngược dữ liệu vào não AI)
        const finalResult = await chat.sendMessage(apiRes);
        return res.json({ response: finalResult.response.text() });
    }
```

---

## 3. Công cụ Đặc quyền (Tools - `tools.js`)

Mọi công cụ phải được thiết kế dưới 2 phần rõ rệt: Khai báo JSON Schema và Thực thi mã.

### Định nghĩa Schema (Khai báo cho Google AI)
Chỉ cho Google biết "Bạn có những siêu năng lực gì" để nó biết khi nào nên mượn quyền chạy.

```js
export const TOOLS = [
    {
        name: "get_project_details",
        description: "Get comprehensive details of a specific project by its name... so you can summarize it.",
        inputSchema: {
            type: "object",
            properties: {
                projectName: {
                    type: "string", // Chỉ yêu cầu người dùng truyền Tên dự án
                    description: "Name of the project to retrieve (fuzzy match)",
                }
            },
            required: ["projectName"]
        }
    }
];
```

### Triển khai Mã Thực tế (Logic Backend)
Khi AI gọi `get_project_details`, Backend sẽ lục tung hệ thống File JSON.

```js
export async function handleToolCall(name, args, dataDir) {
    // ...
    if (name === "get_project_details") {
        const { projectName } = args; // Tham số được truyền từ mảng c.args
        
        // Đọc Database
        const projectsFile = await readData('projects.json');
        const logsFile = await readData('logs.json');
        
        // Tìm kiếm dự án gần đúng tên (Fuzzy Text Search)
        let projects = projectsFile['research_projects'] || [];
        const project = projects.find(p => p.name.toLowerCase().includes(projectName.toLowerCase()));
        
        if (!project) return { content: `Error: Project matching '${projectName}' not found.` };
        
        // Lấy tất cả Logs của dự án đó
        let logs = logsFile['research_logs'] || [];
        const projectLogs = logs.filter(l => l.projectId === project.id);
        
        // Bơm ngược String Data cho Server gửi lên Google AI
        return { content: JSON.stringify({ project: project, logs: projectLogs }) };
    }
    // ...
}
```
