# Architecture & Algorithms

This document explains the technical implementation of key features in **Research Helper**.

## Search Algorithm

### Overview
Research Helper uses a **Client-Side Filtering Algorithm** to provide instant search results for Logs and Cheat Sheets. Since all data is stored locally (IndexedDB) and loaded into React state, we can perform filtering directly in memory without server-side queries.

### Implementation Details
The algorithm leverages JavaScript's native `Array.prototype.filter()`.

#### 1. Normalization
To ensure case-insensitive matching, both the **search term** and the **target content** are converted to lowercase.
```javascript
const term = searchTerm.toLowerCase();
const content = targetString.toLowerCase();
```

#### 2. Matching Logic
- **Project Logs**: The algorithm checks both the main content and any custom fields.
  ```javascript
  const matchContent = log.content.toLowerCase().includes(term);
  const matchCustom = Object.values(log.customData).some(val => 
      String(val).toLowerCase().includes(term)
  );
  return matchContent || matchCustom;
  ```
- **Cheat Sheet**: The algorithm checks both the *Label* and the *Code/Command*.
  ```javascript
  const matchLabel = item.label.toLowerCase().includes(term);
  const matchCode = item.code.toLowerCase().includes(term);
  return matchLabel || matchCode;
  ```

### Performance Analysis
- **Time Complexity**: **O(N * M)**
  - *N* is the number of items (logs/snippets).
  - *M* is the average length of the content strings.
- **Space Complexity**: **O(N)** (Resulting array).

Since local datasets for individual researchers typically remain under 10,000 items, this approach is extremely efficient and provides "instant" feedback (< 16ms render time).

---

## Data Storage Architecture

### Local Persistence
- **Primary Storage**: `IndexedDB` (via `idb-keyval` library).
- **Format**: JSON serialized objects.
- **Keys**:
  - `research_projects`: Array of all projects.
  - `research_logs`: Array of all logs (linked by `projectId`).
  - `research_cheatsheet`: Global array of snippets.

### State Management
- **React State**: Data is loaded from IndexedDB into React State hooks (`useState` inside `useAsyncStorage`) on application boot.
- **Writes**: Updates are optimistically applied to State (UI updates immediately) and asynchronously persisted to IndexedDB.
