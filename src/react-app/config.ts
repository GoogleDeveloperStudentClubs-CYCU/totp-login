// shortcut: GitHub repo 路徑寫死，repo 改名或搬家時要一起改
export const GITHUB_REPO = "GoogleDeveloperStudentClubs-CYCU/totp-login";
export const ISSUE_URL = `https://github.com/${GITHUB_REPO}/issues/new?template=whitelist-request.yml`;
export const TERMS_URL = `https://github.com/${GITHUB_REPO}/blob/main/TERMS.md`;
export const TARGET_ACCOUNT = import.meta.env.VITE_TARGET_ACCOUNT?.trim() ?? "";
