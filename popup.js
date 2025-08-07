// DOM元素
const notesList = document.getElementById('notes-list');
const emptyState = document.getElementById('empty-state');
const noteCount = document.getElementById('note-count');
const searchInput = document.getElementById('search-input');
const clearAllBtn = document.getElementById('clear-all-btn');

// 當前顯示的筆記
let allNotes = [];
let filteredNotes = [];

// 初始化
document.addEventListener('DOMContentLoaded', () => {
  loadNotes();
  setupEventListeners();
});

// 設定事件監聽器
function setupEventListeners() {
  // 搜尋功能
  searchInput.addEventListener('input', (e) => {
    const searchTerm = e.target.value.toLowerCase().trim();
    filterNotes(searchTerm);
  });

  // 清除所有筆記
  clearAllBtn.addEventListener('click', () => {
    if (confirm('確定要清除所有筆記嗎？此操作無法復原。')) {
      clearAllNotes();
    }
  });
}

// 載入筆記
function loadNotes() {
  console.log('[POPUP] 開始載入筆記');

  chrome.storage.local.get(['webNotes'], (result) => {
    if (chrome.runtime.lastError) {
      console.error('[POPUP] 載入筆記時發生錯誤:', chrome.runtime.lastError);
      allNotes = [];
      filteredNotes = [];
    } else {
      allNotes = result.webNotes || [];
      console.log('[POPUP] 載入筆記成功，總數:', allNotes.length);
      filteredNotes = [...allNotes];
    }
    updateDisplay();
  });
}

// 篩選筆記
function filterNotes(searchTerm) {
  if (!searchTerm) {
    filteredNotes = [...allNotes];
  } else {
    filteredNotes = allNotes.filter(note => 
      note.selectedText.toLowerCase().includes(searchTerm) ||
      note.userNote.toLowerCase().includes(searchTerm) ||
      note.pageTitle.toLowerCase().includes(searchTerm) ||
      note.domain.toLowerCase().includes(searchTerm)
    );
  }
  updateDisplay();
}

// 更新顯示
function updateDisplay() {
  updateNoteCount();
  
  if (filteredNotes.length === 0) {
    showEmptyState();
  } else {
    showNotesList();
  }
  
  updateClearButton();
}

// 更新筆記數量
function updateNoteCount() {
  const count = allNotes.length;
  noteCount.textContent = `${count} 筆筆記`;
}

// 顯示空狀態
function showEmptyState() {
  notesList.style.display = 'none';
  emptyState.style.display = 'block';
  
  if (searchInput.value.trim()) {
    emptyState.innerHTML = `
      <div class="empty-icon">🔍</div>
      <p>找不到符合條件的筆記</p>
      <p class="empty-hint">試試其他關鍵字</p>
    `;
  } else {
    emptyState.innerHTML = `
      <div class="empty-icon">📄</div>
      <p>還沒有任何筆記</p>
      <p class="empty-hint">選取網頁文字並右鍵選擇「加入我的筆記」開始使用</p>
    `;
  }
}

// 顯示筆記列表
function showNotesList() {
  notesList.style.display = 'block';
  emptyState.style.display = 'none';
  
  notesList.innerHTML = filteredNotes.map(note => createNoteHTML(note)).join('');
  
  // 綁定事件
  bindNoteEvents();
}

// 創建筆記HTML
function createNoteHTML(note) {
  const date = new Date(note.timestamp);
  const formattedDate = formatDate(date);
  
  return `
    <div class="note-item" data-note-id="${note.id}">
      <div class="note-header">
        <span class="note-domain">${note.domain}</span>
        <span class="note-date">${formattedDate}</span>
      </div>
      
      <div class="note-selected-text">
        "${truncateText(note.selectedText, 100)}"
      </div>
      
      ${note.userNote ? `<div class="note-user-text">${truncateText(note.userNote, 150)}</div>` : ''}
      
      <div class="note-actions">
        <a href="${note.pageUrl}" class="note-url" target="_blank" title="${note.pageTitle}">
          ${truncateText(note.pageTitle, 30)}
        </a>
        <button class="delete-btn" data-note-id="${note.id}">刪除</button>
      </div>
    </div>
  `;
}

// 綁定筆記事件
function bindNoteEvents() {
  // 刪除按鈕
  document.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const noteId = btn.getAttribute('data-note-id');
      deleteNote(noteId);
    });
  });

  // 點擊筆記項目開啟網頁
  document.querySelectorAll('.note-item').forEach(item => {
    item.addEventListener('click', (e) => {
      if (e.target.classList.contains('delete-btn')) return;
      
      const noteId = item.getAttribute('data-note-id');
      const note = allNotes.find(n => n.id === noteId);
      if (note) {
        chrome.tabs.create({ url: note.pageUrl });
      }
    });
  });
}

// 刪除單個筆記
function deleteNote(noteId) {
  if (confirm('確定要刪除這筆筆記嗎？')) {
    console.log('[POPUP] 刪除筆記:', noteId);
    
    allNotes = allNotes.filter(note => note.id !== noteId);
    
    chrome.storage.local.set({ 'webNotes': allNotes }, () => {
      if (chrome.runtime.lastError) {
        console.error('[POPUP] 刪除筆記失敗:', chrome.runtime.lastError);
      } else {
        console.log('[POPUP] 筆記刪除成功，剩餘數量:', allNotes.length);
        
        // 重新篩選和顯示
        const searchTerm = searchInput.value.toLowerCase().trim();
        filterNotes(searchTerm);
      }
    });
  }
}

// 清除所有筆記
function clearAllNotes() {
  console.log('[POPUP] 清除所有筆記');
  
  allNotes = [];
  filteredNotes = [];
  
  chrome.storage.local.remove(['webNotes'], () => {
    if (chrome.runtime.lastError) {
      console.error('[POPUP] 清除筆記失敗:', chrome.runtime.lastError);
    } else {
      console.log('[POPUP] 所有筆記清除成功');
      searchInput.value = '';
      updateDisplay();
    }
  });
}

// 更新清除按鈕狀態
function updateClearButton() {
  clearAllBtn.disabled = allNotes.length === 0;
}

// 格式化日期
function formatDate(date) {
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return '剛剛';
  if (diffMins < 60) return `${diffMins}分鐘前`;
  if (diffHours < 24) return `${diffHours}小時前`;
  if (diffDays < 7) return `${diffDays}天前`;
  
  return date.toLocaleDateString('zh-TW', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

// 截斷文字
function truncateText(text, maxLength) {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
}