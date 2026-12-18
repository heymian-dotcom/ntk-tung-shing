# 牛頭角日曆

[開啟日曆](https://heymian-dotcom.github.io/ntk-tung-shing/)

以香港時間顯示每日農曆、節氣、通勝宜忌、時辰吉凶同牛頭角返工貼士。個人運程只供民俗娛樂參考。

## 私隱同分享

可以直接揀生肖，亦可以輸入公曆生日。生日只用嚟喺瀏覽器換算生肖，換算後即時清空。日曆唔會儲存或者上傳生日、生肖或運程。網頁由 GitHub Pages 託管，載入時會向 GitHub 下載公開檔案。

「分享今日通勝」會獨立繪製當日公開資料。圖片同連結唔會包含個人查詢結果。

## 開發

原始檔喺 `main` 分支嘅 `docs/` 目錄。GitHub Pages 由 `gh-pages` 分支根目錄發佈。更新時，將 `docs/` 裏面嘅檔案同步到 `gh-pages` 根目錄。所有程式、圖像同字型都隨網站提供。用 Node.js 執行 `node test.cjs` 可測試換日、生肖分界、通勝同分享內容。

農曆及通勝由 [lunar-javascript 1.7.9](docs/lunar-LICENSE.txt) 計算，標題使用 [Noto Serif CJK HK](docs/font-LICENSE.txt) 字型子集。
