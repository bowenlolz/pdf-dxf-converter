# PDF → DXF v2.0 實測與 v2.1 改善紀錄

日期：2026-12-20（台灣）
來源：公開 GitHub 儲存庫 bowenlolz/pdf-dxf-converter，main 分支 index.html blob 367cca10b9e72a0f156a382b62575bc917671b4e。

## 線上實測（v2.0）
|項目|結果|
|---|---|
|向量平面圖|下載 DXF，解析 ENTITIES：20 LINE、13 LWPOLYLINE、13 TEXT、1 CIRCLE；EOF 存在。|
|掃描翻拍圖|下載 DXF，103 LINE、24 LWPOLYLINE；預覽 127 線條物件、192 段、0 文字，存在可見碎線。|
|照片模式|124 線條物件、192 段；線段減少不代表精準度提升。|
|SVG|下載、XML 可解析，含 124 path。|
|GeoJSON|下載、JSON 可解析，124 features，unit=mm，georeferenced=false。|

未驗證 AutoCAD 實際開檔、外部工程圖、所有旋轉／裁切操作、離線安裝、瀏覽器相容性及大型 PDF 耗時。

## 修正版與風險
1. 核心：不移除骨架像素，排除具正交替代路徑的重複對角邊；保存閉合折線；可選單像素接合。接合有誤連風險，預設關閉。不能保證所有掃描圖精準。
2. 效能：同頁同參數的重疊掃描要求共用 Promise；沒有大型 PDF 的基準測速。
3. 介面：桌面預覽寬度加大，980px 以下改分頁，警示未校正圖片及 GeoJSON 座標。
4. 穩定性：全域比例輸入驗證、轉換時固定輸出方式及隱藏圖層設定、避免舊頁面圖層管理更新、新載入圖片自動預覽、PWA 僅清除此專案舊快取。
5. 已知限制：GeoJSON 仍為本地／投影座標，不是 RFC 7946 WGS84；請在 GIS 指定正確 CRS。沒有 OCR、無法還原所有 PDF 工程圖元件或原始 CAD 語意。

## 後續建議
- P0：用真實圖紙建立帶公差驗收基準，檢查比例、LINE/CIRCLE/ARC/HATCH/TEXT、裁切與旋轉結果；用 ezdxf audit + AutoCAD 驗證；針對 GeoJSON 提供明確 CRS 設定及 WGS84 轉換。
- P1：拆分 index.html：UI 狀態、向量擷取、掃描 Worker、輸出模組、靜態資產；保留 GitHub Pages 無伺服器部署。新增 CI 自動回歸測試。
- P1：混合 PDF 的向量及點陣分區處理、掃描可控端點補接、更多圖紙樣本、逐步效能量測和取消。
- P2：可選 OCR 與尺寸辨識、專案檔儲存、圖層規則及多頁批量報告；自行決定是否引入額外模型／函式庫，保留本地處理原則。

## 部署
本次 GitHub Connector 拒絕建立分支（403），沒有修改 main 或 GitHub Pages。ZIP 為候選修正版；請先解壓至獨立目錄，測試後將檔案提交到新分支，審核再合併。沙盒拒絕啟動 localhost，瀏覽器也不允許 file://，因此 v2.1 尚未完成完整瀏覽器端到端驗證。原始 v2.0 的線上轉檔已實際執行。

