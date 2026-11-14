# PatrolFlow

## 本機連接 PostgreSQL

歷史報告、草稿和表單目前透過本機 API 存入 PostgreSQL；前端不直接持有資料庫密碼。現有瀏覽器 `localStorage` 中的歷史記錄不會自動匯入。

1. 安裝 Node.js 20 或以上版本。
2. 複製 `.env.example` 為 `.env`，並在 `DATABASE_URL` 填入 PostgreSQL 提供商提供的完整連接字串，必須包含資料庫使用者名稱和密碼，例如 `postgresql://USER:PASSWORD@HOST:5432/DATABASE`。不要提交 `.env` 或把密碼貼到聊天、程式碼或前端設定。
3. 確認資料庫使用者有建立資料表和索引的權限。
4. 執行 `npm install`。
5. 執行 `npm run db:migrate` 建立巡查報告資料表。
6. 執行 `npm run dev`。前端使用 Vite，API 預設在 `127.0.0.1:3001`；Vite 會將 `/api` 請求代理到 API。API 監聽埠使用 `API_PORT`，不要設為 PostgreSQL 連接埠 `5432`；資料庫連接埠只需放在 `DATABASE_URL`。

`npm run build` 會建置前端並型別檢查 API；`npm start` 會啟動 API 並在存在 `dist` 時提供建置後的前端。`HOST` 預設為 `127.0.0.1`，API 刻意不允許遠端綁定，因目前版本尚未加入使用者登入/授權。正式部署到網路前，必須先設計身分驗證、HTTPS、資料存取權限及備份。

如果資料庫供應商要求 TLS，請使用供應商提供的 PostgreSQL 連接字串與 SSL 參數。連接字串密碼中的保留字元需依 URI 規則編碼，例如 `@` 寫成 `%40`、`:` 寫成 `%3A`。若遇到 `client password must be a string`，請確認連接字串有 `使用者名稱:密碼@主機`，且密碼不為空。

## API

- `GET /api/health`：確認 API 與 PostgreSQL 連線。
- `GET /api/reports?store=`：讀取歷史報告。
- `GET /api/reports/:id`：讀取單份報告。
- `POST /api/reports/drafts`：新增或更新同一分店、同一日期的草稿。
- `POST /api/reports`：提交完成報告，並在同一交易中移除該分店與日期的草稿。
