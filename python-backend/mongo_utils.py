"""
python-backend/mongo_utils.py
MongoDB connection helper cho Python backend.

Dual-mode: Nếu MONGODB_URI có trong .env => dùng Atlas.
Nếu không => trả về None để các module dùng JSON fallback.
"""

import os
from pymongo import MongoClient
from pymongo.database import Database

_client: MongoClient = None
_db: Database = None

def is_mongo_enabled() -> bool:
    return bool(os.getenv("MONGODB_URI"))

def get_db() -> Database | None:
    """Trả về MongoDB Database instance (Singleton). None nếu chưa cấu hình."""
    global _client, _db
    
    if not is_mongo_enabled():
        return None
    
    if _db is not None:
        return _db
    
    uri = os.getenv("MONGODB_URI")
    db_name = os.getenv("MONGODB_DB_NAME", "research_helper")
    
    _client = MongoClient(uri)
    _db = _client[db_name]
    print(f"[MongoDB] Connected: {db_name}")
    return _db

def get_logs_collection():
    """Lấy collection 'logs'. None nếu MongoDB không khả dụng."""
    db = get_db()
    return db["logs"] if db is not None else None

def get_projects_collection():
    """Lấy collection 'projects'. None nếu MongoDB không khả dụng."""
    db = get_db()
    return db["projects"] if db is not None else None

def get_graph_collection():
    """Lấy collection 'knowledge_graph'. None nếu MongoDB không khả dụng."""
    db = get_db()
    return db["knowledge_graph"] if db is not None else None

def close_db():
    """Đóng connection."""
    global _client, _db
    if _client:
        _client.close()
        _client = None
        _db = None
