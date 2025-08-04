// 當擴充功能安裝或啟動時創建右鍵選單
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "addToNotes",
    title: "加入我的筆記",
    contexts: ["selection"]
  });
});

// 處理右鍵選單點擊事件
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "addToNotes") {
    // 向content script發送消息，傳遞選取的文字
    chrome.tabs.sendMessage(tab.id, {
      action: "showNoteInput",
      selectedText: info.selectionText,
      pageUrl: tab.url,
      pageTitle: tab.title
    });
  }
});

// 監聽來自content script的消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "saveNote") {
    // 這裡可以處理筆記儲存的邏輯
    // 目前由content script直接處理localStorage
    console.log("Note saved:", message.note);
  }
});