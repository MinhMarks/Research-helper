"""
Script kiểm tra kết nối LangSmith.
Chạy: python python-backend/scripts/test_langsmith.py
"""
import os
import sys
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))
from dotenv import load_dotenv

# Load .env từ thư mục gốc
load_dotenv(os.path.join(os.path.dirname(__file__), '..', '..', '.env'))

print("=" * 50)
print("🔍 LangSmith Configuration Check")
print("=" * 50)

# --- 1. Kiểm tra biến môi trường ---
api_key = os.getenv("LANGSMITH_API_KEY")
project  = os.getenv("LANGSMITH_PROJECT", "Research Helper")
endpoint = os.getenv("LANGSMITH_ENDPOINT", "https://api.smith.langchain.com")
tracing  = os.getenv("LANGSMITH_TRACING", os.getenv("LANGCHAIN_TRACING_V2", "false"))

print(f"\n📋 Env Variables:")
print(f"  LANGSMITH_API_KEY  : {'✅ Set (' + api_key[:12] + '...)' if api_key else '❌ NOT SET'}")
print(f"  LANGSMITH_PROJECT  : {project}")
print(f"  LANGSMITH_ENDPOINT : {endpoint}")
print(f"  LANGSMITH_TRACING  : {tracing}")

if not api_key:
    print("\n❌ LANGSMITH_API_KEY chưa được set. Hãy thêm vào .env")
    sys.exit(1)

# --- 2. Kiểm tra kết nối tới LangSmith API ---
print(f"\n🌐 Testing connection to LangSmith...")
try:
    from langsmith import Client
    client = Client(api_key=api_key, api_url=endpoint)
    # Thử list projects để verify authentication
    projects = list(client.list_projects())
    print(f"  ✅ Connected! Found {len(projects)} project(s) on LangSmith.")
    for p in projects[:5]:
        marker = " ◀ (this project)" if p.name == project else ""
        print(f"     - {p.name}{marker}")
except Exception as e:
    print(f"  ❌ Connection failed: {e}")
    sys.exit(1)

# --- 3. Gửi một trace test ---
print(f"\n🧪 Sending a test trace to project '{project}'...")
try:
    from langsmith import traceable

    @traceable(name="LangSmith Connection Test", project_name=project)
    def dummy_search(query: str) -> dict:
        """Hàm giả lập một lần search để test trace."""
        return {
            "query": query,
            "results": ["doc_1", "doc_2"],
            "source": "test"
        }

    result = dummy_search("test query từ research helper")
    print(f"  ✅ Trace sent successfully!")
    print(f"  Result: {result}")
    print(f"\n🎉 LangSmith đã hoạt động! Sếp vào https://smith.langchain.com")
    print(f"   Chọn project '{project}' để xem trace vừa gửi.")

except Exception as e:
    print(f"  ❌ Trace failed: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)

print("\n" + "=" * 50)
