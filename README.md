# 牛頭角日曆

[開啟日曆](https://heymian-dotcom.github.io/ntk-tung-shing/) · 手機或電腦直接開啟，毋須登入。

## 地點同時間

預設用香港時間。撳「實時定位」並允許瀏覽器使用位置，就會按附近社區或城市顯示地點，時鐘按裝置時間同當地時區每秒更新。轉到背景就暫停，撳「停止定位」會回復香港時間。地名係估算，邊界、郊外同收訊差嘅地方可能有誤。亦可以撳地名手動搜尋地點，或者跟裝置時區。

按當地日曆換日同劃分時辰，用當地公曆日期查香港曆表，節氣依香港日期。今日會顯示此刻嘅時辰吉凶、宜忌同生肖提示。其他日子以當地正午為參考。

## 每日預測同專欄

撳「每日運程」入面嘅生肖或星座，就可以對照當日專欄同「本站解讀」。撳「預測來源」可以睇原文連結、適用日期、查閱時間同原站提供嘅刊登時間，亦可手動更新。

| 來源 | 顯示內容 |
| --- | --- |
| [Geomancy.Net](https://daily.geomancy.net/) | 新加坡堪輿網站嘅十二生肖整體評級，中文版由本站翻譯。網站資料見 [Cecil Lee](https://www.geomancy.net/content/more/about-master-cecil-lee) 同 [Robert Lee](https://www.geomancy.net/content/more/about-master-robert-lee) 介紹。 |
| [Astrology.com.au](https://astrology.com.au/zh-TW/horoscopes/daily-horoscopes) | 澳洲占星師 [Dadhichi Toth](https://astrology.com.au/about-dadhichi) 創辦嘅網站，提供繁體中文每日星座短摘。 |
| [The AstroTwins](https://astrostyle.com/horoscopes/daily/) | [Ophira 同 Tali Edut](https://astrostyle.com/astrotwins/) 嘅 Astrostyle 英文每日專欄。顯示原文節錄，另由本站按原文關鍵詞標出中文主題。原站按紐約時間刊登，週末可能合刊。 |
| [Daniel Hanna](https://www.fengshuiweb.co.uk/blog/tongshudailyalmanac/) | 按文章標題涵蓋嘅日期配對 Feng Shui Store 通勝專欄，撳原文睇英文圖表。 |

另有[蘇民峰每月生肖運程](https://www.masterso.com/life/life12.php)連結。以上專欄內容由各原站提供。只供娛樂，未有科學證據證明可以預測運程。

瀏覽器喺開頁、香港換日、紐約凌晨新一期刊登時段同頁面開住時約每半小時查閱公開來源。資料未齊時會重試。只顯示涵蓋所選日期嘅預測，原站時區、更新時間、網絡連線或版面改動都可能影響供應。查閱失敗時，分頁會標明狀態，有同日資料就保留，有需要亦可撳原站連結。支援嘅公曆日期範圍同外部專欄存檔範圍各有不同。

## 曆法同天文資料

- [香港天文台開放數據](https://data.weather.gov.hk/weatherAPI/doc/HKO_Open_Data_API_Documentation_tc.pdf)提供香港今日農曆。開頁、香港換日同約每六小時核對一次。撳首頁「來源」可睇狀態同手動核對。連線失敗時改用網頁內置資料。
- 2025 至 2032 年嘅農曆月份同節氣日期取自[香港天文台公曆與農曆對照表](https://www.hko.gov.hk/tc/gts/time/conversion.htm)。網頁支援 1901 至 2100 年，其餘年份用本機曆算。
- [NASA JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) 提供 2025 至 2032 年星曆。用地球中心觀測嘅視黃經（項目 31），月亮每六小時一筆，水星、金星同木星每日一筆。今日按當前時間每分鐘喺本機用相鄰四點插值推算，唔使每分鐘連線。其他年份只推算月亮。
- 干支、通勝宜忌、沖煞、吉方同時辰由 [lunar-javascript 1.7.9](docs/lunar-LICENSE.txt) 推算。各版本通勝可能有出入。
- 地名參考 [GeoNames cities15000](https://download.geonames.org/export/dump/)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)），節錄欄位、四捨五入座標、補充中文名同港澳社區中心點。時區用 GeoNames 同 [@photostructure/tz-lookup 11.8.0](https://www.npmjs.com/package/@photostructure/tz-lookup)（[CC0](docs/tz-LICENSE.txt)）。標題用 [Noto Serif CJK HK](docs/font-LICENSE.txt) 字型子集。

## 生肖同星座嘅本站解讀

直接揀生肖或星座，唔使填生日。只填公曆月日會按一般日期分界顯示太陽星座，交界日可能有出入。提供年份，就可以一齊睇生肖同星座。生肖以農曆正月初一劃分。出生時辰可留空，填寫後用出生地鐘面時間換算時柱，晚子時由 23:00 起按翌日日干推算，冇校正真太陽時。

生肖提示參考日支同時支。星座運程以所選星座同月亮所在星座配對生活主題。每個星座分三段，每段十度。按水星、金星同木星所在嘅段數分別揀工作、感情同財運建議。冇行星資料時，三項都用月亮嘅段數。

「本站解讀」嘅文字由本站編寫。天文台同 JPL 只提供曆法或天文資料。

## 私隱同分享

生日同時辰只喺裝置內換算，成功後清空輸入欄。結果留喺目前分頁，撳「清除重選」就可以清除。網頁只喺本機配對地名，唔會儲存或上傳位置、生日、生肖、星座、時辰或運程。瀏覽器同作業系統會按自身設定提供定位。GitHub Pages、天文台同四個預測來源會收到一般網絡連線資料，包括 IP 地址。天文台查詢只附香港今日公曆日期。

四個專欄查詢使用固定公開網址，唔附帶所選日期、個人資料、Cookie 或來源頁網址。澳洲網站固定由第一個星座頁面嘅十二星座欄目讀取全部短摘，所以任何人連線時都會見到同一個 /aries 路徑。揀星座唔會改變查詢或原文連結。開啟外部原站後，適用該網站嘅私隱政策。

「分享今日通勝」會獨立繪製香港當日公開資料，圖片同連結都唔包含個人選擇或位置。連結永遠指向首頁。

## 開發

原始檔喺 main 分支嘅 docs/。GitHub Pages 由 gh-pages 分支根目錄發佈。更新時將 docs/ 內容同步到 gh-pages 根目錄。用 Node.js 執行 `node test.cjs` 可以離線核對換日、地名、夏令時間、星曆、通勝、出生時柱、分享內容同每日專欄日期配對。

以下命令用 Python 3 標準庫重新下載公開資料，唔需要帳戶。先檢查資料差異同測試結果再發佈。

```sh
python3 tools/refresh-data.py sky
python3 tools/refresh-data.py cities
node test.cjs
```
