/**
 * Script chẩn đoán API Key Gemini
 * Chạy: node tests/check_gemini_models.js
 */
import { config } from 'dotenv';
config();

const API_KEY = process.env.GEMINI_API_KEY;

if (!API_KEY) {
    console.error('❌ GEMINI_API_KEY không có trong .env');
    process.exit(1);
}

console.log(`\n🔑 API Key: ${API_KEY.substring(0, 12)}...`);
console.log('─'.repeat(50));

// 1. List available models
console.log('\n[1/2] Đang lấy danh sách models khả dụng...\n');
try {
    const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`
    );
    const data = await res.json();

    if (!res.ok) {
        console.error('❌ Lỗi khi gọi API:', data.error?.message);
        process.exit(1);
    }

    const models = data.models || [];
    const generateModels = models.filter(m =>
        m.supportedGenerationMethods?.includes('generateContent')
    );

    console.log(`✅ Tìm thấy ${generateModels.length} model hỗ trợ generateContent:\n`);
    generateModels.forEach(m => {
        console.log(`  • ${m.name.replace('models/', '')}`);
    });

    // 2. Test call với model đầu tiên tìm được
    if (generateModels.length > 0) {
        const testModel = generateModels[0].name.replace('models/', '');
        console.log(`\n[2/2] Thử gọi model: ${testModel}...`);
        const testRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${testModel}:generateContent?key=${API_KEY}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: 'Say "OK" in one word.' }] }]
                })
            }
        );
        const testData = await testRes.json();
        if (testRes.ok) {
            const reply = testData.candidates?.[0]?.content?.parts?.[0]?.text;
            console.log(`  ✅ Response: "${reply}"`);
            console.log(`\n💡 Sếp nên dùng model: "${testModel}" trong ChatWidget Settings.`);
        } else {
            console.log(`  ❌ Lỗi test: ${testData.error?.message}`);
        }
    } else {
        console.log('\n❌ API key này không có model nào khả dụng.');
        console.log('👉 Hãy tạo API key mới tại: https://aistudio.google.com/app/apikey');
    }
} catch (e) {
    console.error('❌ Lỗi kết nối:', e.message);
}
