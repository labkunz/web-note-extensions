// 監聽來自background script的消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "showNoteInput") {
    showNoteInputDialog(message.selectedText, message.pageUrl, message.pageTitle);
  }
});

// 顯示筆記輸入對話框
function showNoteInputDialog(selectedText, pageUrl, pageTitle) {
  // 移除已存在的對話框
  const existingDialog = document.getElementById('note-input-dialog');
  if (existingDialog) {
    existingDialog.remove();
  }

  // 創建對話框容器
  const dialog = document.createElement('div');
  dialog.id = 'note-input-dialog';
  dialog.style.cssText = `
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background: white;
    border: 2px solid #007cba;
    border-radius: 8px;
    padding: 20px;
    box-shadow: 0 4px 20px rgba(0,0,0,0.3);
    z-index: 10001;
    font-family: Arial, sans-serif;
    width: 400px;
    max-width: 90vw;
  `;

  // 創建對話框內容
  dialog.innerHTML = `
    <div style="margin-bottom: 15px;">
      <h3 style="margin: 0 0 10px 0; color: #333;">加入筆記</h3>
      <div style="background: #f5f5f5; padding: 10px; border-radius: 4px; margin-bottom: 15px; max-height: 100px; overflow-y: auto;">
        <strong>選取文字：</strong><br>
        <span style="font-style: italic;">"${selectedText}"</span>
      </div>
    </div>
    
    <div style="margin-bottom: 15px;">
      <label style="display: block; margin-bottom: 5px; font-weight: bold;">你的想法：</label>
      <textarea id="note-textarea" placeholder="在這裡記錄你的想法..." style="
        width: 100%;
        height: 80px;
        padding: 8px;
        border: 1px solid #ddd;
        border-radius: 4px;
        resize: vertical;
        font-family: Arial, sans-serif;
        box-sizing: border-box;
      "></textarea>
    </div>
    
    <div style="text-align: right;">
      <button id="cancel-note" style="
        background: #f5f5f5;
        border: 1px solid #ddd;
        padding: 8px 16px;
        margin-right: 10px;
        border-radius: 4px;
        cursor: pointer;
      ">取消</button>
      <button id="save-note" style="
        background: #007cba;
        color: white;
        border: none;
        padding: 8px 16px;
        border-radius: 4px;
        cursor: pointer;
      ">儲存筆記</button>
    </div>
  `;

  // 添加到頁面
  document.body.appendChild(dialog);

  // 聚焦到文本區域
  const textarea = document.getElementById('note-textarea');
  textarea.focus();

  // 綁定按鈕事件
  document.getElementById('cancel-note').addEventListener('click', () => {
    dialog.remove();
  });

  document.getElementById('save-note').addEventListener('click', () => {
    const userNote = textarea.value.trim();
    saveNote(selectedText, userNote, pageUrl, pageTitle);
    dialog.remove();
    
    // 顯示成功消息
    showSuccessMessage();
  });

  // ESC鍵關閉對話框
  document.addEventListener('keydown', function escHandler(e) {
    if (e.key === 'Escape') {
      dialog.remove();
      document.removeEventListener('keydown', escHandler);
    }
  });
}

// 儲存筆記到Chrome Storage
function saveNote(selectedText, userNote, pageUrl, pageTitle) {
  console.log('[CONTENT] 開始儲存筆記');
  
  const note = {
    id: Date.now().toString(),
    selectedText: selectedText,
    userNote: userNote,
    pageUrl: pageUrl,
    pageTitle: pageTitle,
    timestamp: new Date().toISOString(),
    domain: new URL(pageUrl).hostname
  };

  // 先讀取現有筆記
  chrome.storage.local.get(['webNotes'], (result) => {
    const existingNotes = result.webNotes || [];
    console.log('[CONTENT] 現有筆記數量:', existingNotes.length);
    
    // 添加新筆記到開頭
    existingNotes.unshift(note);
    
    // 儲存回Chrome Storage
    chrome.storage.local.set({ 'webNotes': existingNotes }, () => {
      if (chrome.runtime.lastError) {
        console.error('[CONTENT] 儲存失敗:', chrome.runtime.lastError);
      } else {
        console.log('[CONTENT] 筆記儲存成功，總數:', existingNotes.length);
        
        // 通知background script
        chrome.runtime.sendMessage({
          action: "saveNote",
          note: note
        });
      }
    });
  });
}

// 顯示成功消息
function showSuccessMessage() {
  const message = document.createElement('div');
  message.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: #4CAF50;
    color: white;
    padding: 12px 20px;
    border-radius: 4px;
    z-index: 10002;
    font-family: Arial, sans-serif;
    box-shadow: 0 2px 10px rgba(0,0,0,0.2);
  `;
  message.textContent = '筆記已儲存！';
  
  document.body.appendChild(message);
  
  // 3秒後自動移除
  setTimeout(() => {
    if (message.parentNode) {
      message.remove();
    }
  }, 3000);
}