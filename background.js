// 當擴充功能圖標被點擊時，直接開啟 Gemini 小視窗
chrome.action.onClicked.addListener(async (tab) => {
  await openGeminiPopup();
});

// 當使用快捷鍵時，開啟 Gemini 小視窗
chrome.commands.onCommand.addListener(async (command) => {
  if (command === "open_gemini_popup") {
    await openGeminiPopup();
  }
});

// 右鍵選單：選字後右鍵開啟 Gemini 小視窗
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "openGeminiWithText",
    title: "用 Gemini 分析選取文字",
    contexts: ["selection"]
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === "openGeminiWithText") {
    await openGeminiPopup(info.selectionText);
  }
});

// 開啟 Gemini 小視窗的主要函數
async function openGeminiPopup(selectedText = "") {
  try {
    // 獲取當前視窗資訊來計算右上角位置
    const currentWindow = await chrome.windows.getCurrent();
    const rightPosition = currentWindow.left + currentWindow.width - 420; // 400px寬度 + 20px間距
    
    // 建立小視窗
    const popup = await chrome.windows.create({
      url: "https://gemini.google.com/",
      type: "popup",
      width: 400,
      height: 600,
      left: Math.max(0, rightPosition),
      top: 20
    });

    // 如果有選取文字，等待頁面載入後自動填入
    if (selectedText && popup.tabs && popup.tabs[0]) {
      const tabId = popup.tabs[0].id;
      
      // 等待頁面載入完成
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      try {
        // 嘗試自動填入選取的文字
        await chrome.scripting.executeScript({
          target: { tabId: tabId },
          func: (text) => {
            // 尋找 Gemini 的輸入框並填入文字
            const textarea = document.querySelector('textarea[placeholder*="Message"], textarea[placeholder*="輸入"], textarea[placeholder*="Type"], input[placeholder*="Message"], input[placeholder*="輸入"], input[placeholder*="Type"]');
            if (textarea) {
              textarea.value = text;
              textarea.dispatchEvent(new Event('input', { bubbles: true }));
              textarea.focus();
            }
          },
          args: [selectedText]
        });
      } catch (error) {
        console.log("無法自動填入文字，但視窗已開啟");
      }
    }
  } catch (error) {
    console.error("開啟 Gemini 小視窗失敗:", error);
  }
}
