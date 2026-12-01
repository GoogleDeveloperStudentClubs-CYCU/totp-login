# GDG CYCU 驗證碼工具

[auth.gdg-cycu.org](https://auth.gdg-cycu.org) · [申請白名單](../../issues/new?template=whitelist-request.yml)

GDG CYCU 幹部專用的 Google 兩步驟驗證碼（TOTP）工具。社團共用的 Google 帳號開啟了兩步驟驗證，白名單內的幹部可以用自己的 Google 帳號登入這個網站，取得社團帳號當下的 6 位數驗證碼，不必再找持有手機的人幫忙。

- 前端：React 19 + Vite + Tailwind CSS v4 + React Router
- 後端：Cloudflare Workers + Hono（同一個專案、一起部署）
- 登入：Google OAuth 2.0 authorization code flow + PKCE，用 `jose` 驗證 id_token
- TOTP：Web Crypto 實作（RFC 6238，HMAC-SHA1、6 位數、30 秒）

## 運作流程

```mermaid
sequenceDiagram
    actor U as 幹部
    participant W as auth.gdg-cycu.org<br/>(Worker)
    participant G as Google

    U->>W: GET /api/auth/login
    W-->>U: 302 → Google（state、nonce、PKCE 存進 10 分鐘簽章 cookie）
    U->>G: 選擇帳號並登入
    G-->>U: 302 → /api/auth/callback?code&state
    U->>W: GET /api/auth/callback
    W->>G: code + PKCE verifier + client secret 換 token
    G-->>W: id_token
    W->>W: 驗證 id_token（簽章、iss、aud、exp、nonce、email_verified）<br/>email → trim + 小寫 → 比對白名單
    alt 不在白名單
        W-->>U: 302 → /denied（紀錄 denied）
    else 在白名單
        W-->>U: 設定 session cookie，302 → /code（紀錄 login）
        U->>W: GET /api/code?manual=1
        W->>W: 驗證 session、重新比對白名單、rate limit
        W-->>U: { code, period, remaining }（紀錄 code_issued）
    end
```

### 安全設計

| 項目 | 做法 |
|---|---|
| Token 冒用 | 後端自己換 token，並驗證 id_token 的 `aud` 必須是本站 Client ID。其他網站拿到的 token 無法使用。 |
| OAuth flow | Authorization code + PKCE + `state` + `nonce`，token 不會出現在網址。 |
| 白名單 | `src/worker/config.ts` 的 email 清單。`/api/code` 每次都重新比對，移除後重新部署就立即失效。 |
| Email | trim、轉小寫，並要求 `email_verified === true`。 |
| Session | HS256 JWT，cookie 為 `HttpOnly; Secure; SameSite=Lax`，預設 8 小時（`src/worker/config.ts`）。 |
| Rate limit | `/api/code` 每個 email 每分鐘 10 次；`/api/auth/*` 每個 IP 每分鐘 20 次。 |
| 標頭 | API 回應為 `Cache-Control: no-store`。頁面有嚴格的 CSP、`X-Frame-Options: DENY`、`Referrer-Policy: no-referrer`（見 `public/_headers`）。 |

> **注意**：repo 是公開的，白名單裡的 email 所有人都看得到。申請表單已提醒申請人這一點。

## 專案結構

```
src/react-app/       前端（pages/、components/、hooks/）
src/worker/          Worker
  index.ts           Hono 入口、共用標頭與錯誤處理
  routes/            auth.ts、code.ts、me.ts
  lib/               totp.ts、session.ts、google.ts、whitelist.ts、log.ts
  config.ts          白名單
test/                Vitest（RFC 6238 向量、session、id_token、白名單）
public/_headers      頁面安全標頭
```

## 本機開發

```bash
npm install
cp .dev.vars.example .dev.vars   # 填入 Client ID / Secret、TOTP 金鑰、SESSION_SECRET
cp .env.example .env             # 填入 VITE_TARGET_ACCOUNT
npm run dev                      # http://localhost:5173
```

| 指令 | 說明 |
|---|---|
| `npm run dev` | 本機開發（Vite + Workers runtime） |
| `npm test` | 執行測試 |
| `npm run typecheck` / `npm run lint` | 型別檢查 / lint |
| `npm run deploy` | 手動部署（平常由 Workers Builds 自動部署） |

本機測試登入時，要先把自己的 email 加進 `src/worker/config.ts` 的白名單。

## Google Cloud 設定

1. 到 [Google Cloud Console](https://console.cloud.google.com/) 建立專案。
2. **OAuth 同意畫面**（Google Auth Platform → Branding / Audience）
   - User type：**External**
   - Scope 只加 `openid`、`email`、`profile`（都是非敏感 scope，不需要 Google 審查）
   - **發布為 Production（In production）**。如果停在 Testing，只有手動加入的測試使用者能登入，而且授權 7 天後就會失效。
3. **建立 OAuth Client**（Clients → Create client）
   - Application type：**Web application**
   - Authorized redirect URIs：
     - `https://auth.gdg-cycu.org/api/auth/callback`
     - `http://localhost:5173/api/auth/callback`
4. 把 Client ID 填進 `wrangler.jsonc` 的 `vars.GOOGLE_CLIENT_ID`（Client ID 是公開資訊，可以 commit）。Client Secret 用 `wrangler secret put` 設定，見下文。

## 取得 TOTP 金鑰

1. 用社團帳號登入 [Google 帳戶 → 安全性 → 兩步驟驗證 → Authenticator](https://myaccount.google.com/two-step-verification/authenticator)。
2. 新增或變更 Authenticator 時，選「**無法掃描 QR 圖碼**」，畫面會顯示 32 字元的 Base32 金鑰（含空白也沒關係，程式會自動忽略）。
3. **同一時間把這組金鑰也加到一支手機的 Authenticator**，作為備援，並確認手機上的驗證碼與本工具一致。
4. 到「兩步驟驗證 → 備用碼」產生備用碼，交給負責人妥善保存（不要放在 repo 或公開雲端硬碟）。

> 重新設定 Authenticator 會讓舊金鑰失效，記得同步更新 `TOTP_SECRET`。

## Cloudflare 設定

1. **DNS**：`gdg-cycu.org` 必須由 Cloudflare 管理（nameserver 指向 Cloudflare）。
2. **Secrets**（第一次部署前設定）：
   ```bash
   npx wrangler secret put GOOGLE_CLIENT_SECRET
   npx wrangler secret put TOTP_SECRET
   npx wrangler secret put SESSION_SECRET   # openssl rand -base64 48
   ```
   更換 `SESSION_SECRET` 會讓所有人的 session 立刻失效。
3. **Workers Builds**：Workers & Pages → `gdgcycu-totp` → Settings → Builds → Connect 到這個 GitHub repo
   - Production branch：`main`
   - Build command：`npm run build`
   - Deploy command：`npx wrangler deploy`
   - Build variables：`VITE_TARGET_ACCOUNT` = 社團帳號
4. **自訂網域**：`wrangler.jsonc` 的 `routes` 已設定 `auth.gdg-cycu.org` 為 custom domain，部署時會自動建立 DNS 紀錄和憑證。
5. **Rate Limiting**：binding 已寫在 `wrangler.jsonc` 的 `ratelimits`（`CODE_LIMITER`、`AUTH_LIMITER`），不需要到後台設定。`namespace_id` 在同一個 Cloudflare 帳號內必須唯一，如果帳號裡有其他 Worker 用了 `1001`、`1002`，請改成其他數字。限制以 Cloudflare 機房為單位，數字是近似值。

## 查看使用紀錄

每次登入、未授權嘗試、按下「取得驗證碼」與登出，Worker 都會輸出一行 JSON：

```json
{"event":"code_issued","time":"2026-12-01T16:16:56.033Z","timeTaipei":"2026-12-02T00:16:56+08:00","email":"someone@gmail.com","country":"TW"}
```

| `event` | 意義 |
|---|---|
| `login` | 白名單成員登入成功 |
| `denied` | 不在白名單的帳號嘗試登入 |
| `code_issued` | 按下「取得驗證碼」（自動更新不記錄） |
| `logout` | 登出 |

查詢方式：Cloudflare 後台 → Workers & Pages → `gdgcycu-totp` → **Observability** → Query Builder

1. 在 Filter 按 `+`，key 選 `event`（JSON 欄位會自動建立索引），operator 選 `equals`，值填 `code_issued`。
2. 再加一個 `email` 篩選條件，就能查特定人的紀錄。
3. 如果 key 清單裡找不到欄位，也可以直接在 Search 搜尋 `code_issued`。

紀錄保存期限依 Cloudflare 方案而定（撰寫時 Free 為 3 天、Paid 為 7 天），需要長期保存時請定期匯出，或修改 `src/worker/lib/log.ts` 改送其他地方。

## 白名單審核 SOP

1. 收到帶 `whitelist-request` label 的 issue。
2. **確認申請人身分**，例如在 Discord 私訊對方確認確實是本人、確實是幹部。
3. 在 `src/worker/config.ts` 的 `ALLOWED_EMAILS` 加一行，開 PR（PR 描述寫 `Closes #<編號>`）：
   ```ts
   { email: "someone@gmail.com", note: "#12 114 學年度 技術組" },
   ```
4. CI 通過後 merge，Workers Builds 會自動部署。
5. 部署完成後，請申請人試登入，然後關閉 issue。

**換屆和人員異動**

- 每次換屆時檢查白名單，移除已卸任的人（用 note 裡的 issue 編號和職稱對照）。
- 移除並部署後，對方的既有 session 會立刻拿不到驗證碼。
- 有人離開幹部團隊時，**建議一併更換社團帳號的密碼**，必要時重設 Authenticator 金鑰並更新 `TOTP_SECRET`。

## 授權與隱私

使用條款與資料蒐集說明請見 [TERMS.md](TERMS.md)。
