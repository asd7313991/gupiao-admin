import request from '@/utils/http'
import { AppRouteRecord } from '@/types/router'
import { useUserStore } from '@/store/modules/user'

// 获取用户列表
export function fetchGetUserList(params: Api.SystemManage.UserSearchParams) {
  return request.get<Api.SystemManage.UserList>({
    url: '/api/user/list',
    params
  })
}

// 获取角色列表
export function fetchGetRoleList(params: Api.SystemManage.RoleSearchParams) {
  return request.get<Api.SystemManage.RoleList>({
    url: '/api/role/list',
    params
  })
}

// 获取菜单列表
export function fetchGetMenuList() {
  return request.get<AppRouteRecord[]>({
    url: '/api/v3/system/menus/simple'
  })
}

export interface ServerMenuAuth {
  id: number
  title: string
  authMark: string
}

export interface ServerMenu {
  id: number
  path: string
  name: string
  component?: string
  parentId: number
  meta: AppRouteRecord['meta']
  children?: ServerMenu[]
}

export interface ServerMenuPayload {
  id?: number
  path: string
  name: string
  component?: string
  title: string
  icon?: string
  showBadge: number
  showTextBadge?: string
  isHide: number
  isHideTab: number
  link?: string
  isIframe: number
  keepAlive: number
  isFirstLevel: number
  status: number
  parentId: number
  sort: number
}

const serverMenuUrl = '/server-api/private/admin/platform/menu'

export function fetchServerMenuList() {
  return request.get<ServerMenu[]>({ url: serverMenuUrl })
}

export function createServerMenu(data: ServerMenuPayload) {
  return request.post<ServerMenu>({ url: serverMenuUrl, params: data })
}

export function updateServerMenu(
  data: Required<Pick<ServerMenuPayload, 'id'>> & ServerMenuPayload
) {
  return request.put<ServerMenu>({ url: serverMenuUrl, params: data })
}

export function deleteServerMenu(id: number) {
  return request.del<ServerMenu>({ url: serverMenuUrl, params: { id } })
}

export function createServerMenuAuth(data: { menu_id: number; title: string; mark: string }) {
  return request.post<ServerMenuAuth>({ url: `${serverMenuUrl}/auth`, params: data })
}

export function updateServerMenuAuth(data: {
  id: number
  menu_id: number
  title: string
  mark: string
}) {
  return request.put<ServerMenuAuth>({ url: `${serverMenuUrl}/auth`, params: data })
}

export function deleteServerMenuAuth(id: number) {
  return request.del<ServerMenuAuth>({ url: `${serverMenuUrl}/auth`, params: { id } })
}

export interface Customer {
  id: number
  phone: string
  name: string
  id_card: string
  bank_name: string
  bank_card: string
  bank_address: string
  group_name: string
  balance: number
  hkd_balance: number
  hkd_frozen_balance: number
  strategy_balance: number
  frozen_balance: number
  total_profit: number
  total_loss: number
  status: number
  fund_status: number
  verified: number
  id_card_front?: string
  id_card_back?: string
  verification_video?: string
  verification_face?: string
  verification_face_at?: number
  verification_remark?: string
  remark?: string
  created_at: string
  updated_at: string
}

export interface CustomerListResponse {
  records: Customer[]
  total: number
}

export interface CustomerQuery {
  page?: number
  pageSize?: number
  phone?: string
  idCard?: string
  name?: string
  group?: string
  status?: number
}

const customerUrl = '/server-api/private/admin/platform/customer'

export function fetchCustomers(params: CustomerQuery) {
  return request.get<CustomerListResponse>({ url: customerUrl, params })
}

export function fetchCustomerDetail(id: number) {
  return request.get<Customer>({ url: `${customerUrl}/detail`, params: { id } })
}

export async function fetchCustomerVerificationVideo(id: number): Promise<string> {
  const { accessToken } = useUserStore()
  const response = await fetch(`${customerUrl}/verification-video?id=${id}`, {
    headers: accessToken ? { Authorization: accessToken } : undefined
  })
  const contentType = response.headers.get('content-type') || ''
  if (!response.ok || contentType.includes('application/json')) {
    let message = '读取认证视频失败'
    try {
      const payload = (await response.json()) as { message?: string }
      if (payload.message) message = payload.message
    } catch {
      message = `${message}（HTTP ${response.status}）`
    }
    throw new Error(message)
  }
  return URL.createObjectURL(await response.blob())
}

export function createCustomer(
  data: Partial<Customer> & { password?: string; trade_password?: string }
) {
  return request.post<Customer>({ url: customerUrl, params: data })
}

export function updateCustomer(data: Partial<Customer> & { id: number }) {
  return request.put<Customer>({ url: customerUrl, params: data })
}

export function deleteCustomer(id: number) {
  return request.del<void>({ url: customerUrl, params: { id } })
}

export interface DeletedCustomer {
  id: number
  name: string
  phone: string
  group_name: string
  balance: number
  hkd_balance: number
  frozen_balance: number
  hkd_frozen_balance: number
  strategy_balance: number
  deleted_at: number
}

export function fetchDeletedCustomers(params: {
  page: number
  pageSize: number
  name?: string
  phone?: string
}) {
  return request.get<{ records: DeletedCustomer[]; total: number }>({
    url: `${customerUrl}/deleted`,
    params
  })
}

export function restoreCustomer(id: number) {
  return request.post<void>({ url: `${customerUrl}/restore`, params: { id } })
}

export function purgeCustomer(id: number, confirmPhone: string) {
  return request.del<void>({
    url: `${customerUrl}/purge`,
    params: { id, confirm_phone: confirmPhone }
  })
}

export function depositCustomer(data: {
  id: number
  currency: string
  amount: number
  remark?: string
}) {
  return request.post<void>({ url: `${customerUrl}/deposit`, params: data })
}

export function updateCustomerStatus(id: number, status: number) {
  return request.put<void>({ url: `${customerUrl}/status`, params: { id, status } })
}

export interface BalanceCorrectionResult {
  id: number
  customer_id: number
  currency: 'CNY' | 'HKD'
  amount: number
  balance_before: number
  balance_after: number
}

export function correctCustomerBalance(data: {
  id: number
  request_id: string
  currency: 'CNY' | 'HKD'
  amount: number
  reason: string
}) {
  return request.post<BalanceCorrectionResult>({
    url: `${customerUrl}/balance-correction`,
    params: data
  })
}

export interface FrozenBalanceRepairResult extends BalanceCorrectionResult {
  frozen_before: number
  frozen_after: number
}

export function repairCustomerFrozenBalance(data: {
  id: number
  request_id: string
  currency: 'CNY' | 'HKD'
  reason: string
}) {
  return request.post<FrozenBalanceRepairResult>({
    url: `${customerUrl}/frozen-balance-repair`,
    params: data
  })
}

export function updateCustomerFundStatus(id: number, status: number) {
  return request.put<void>({ url: `${customerUrl}/fund-status`, params: { id, status } })
}
export function updateCustomerPassword(data: {
  id: number
  password: string
  type: 'login' | 'trade'
}) {
  return request.put<void>({ url: `${customerUrl}/password`, params: data })
}
export function updateCustomerBank(data: {
  id: number
  bank_name: string
  bank_card: string
  bank_address?: string
}) {
  return request.put<void>({ url: `${customerUrl}/bank`, params: data })
}
export function reviewCustomerVerification(data: {
  id: number
  verified: number
  remark?: string
  require_materials?: boolean
}) {
  return request.put<void>({ url: `${customerUrl}/verification/review`, params: data })
}
export type VerificationPhotoKind = 'front' | 'back' | 'face'

export function uploadCustomerVerificationPhoto(
  id: number,
  kind: VerificationPhotoKind,
  file: File
) {
  const data = new FormData()
  data.append('id', String(id))
  data.append('kind', kind)
  data.append('file', file)
  return request.post<Customer>({ url: `${customerUrl}/verification/material`, data })
}
export function batchReviewCustomerVerification(ids: number[], remark?: string) {
  return request.put<void>({
    url: `${customerUrl}/verification/review/batch`,
    params: { ids, remark }
  })
}
export function batchUpdateCustomerStatus(ids: number[], status: number) {
  return request.put<void>({ url: `${customerUrl}/status/batch`, params: { ids, status } })
}

export interface CustomerDevice {
  id: number
  customer_id: number
  customer_name: string
  customer_phone: string
  device_type: string
  brand: string
  device_model: string
  device_id: string
  api_base_url: string
  system: string
  app_version: string
  blocked: number
  last_login: number
}
export interface CustomerFundRecord {
  id: number
  customer_id: number
  customer_name: string
  customer_phone: string
  type: string
  direction: string
  currency: string
  amount: number
  balance: number
  remark: string
  created_at: number | string
}

export function fetchCustomerDevices(phone?: string) {
  return request.get<CustomerDevice[]>({ url: `${customerUrl}/devices`, params: { phone } })
}
export function updateCustomerDeviceBlocked(id: number, blocked: number) {
  return request.put<void>({ url: `${customerUrl}/devices/block`, params: { id, blocked } })
}
export function batchUpdateCustomerDeviceBlocked(data: {
  phone?: string
  device_id?: string
  api_base_url?: string
  blocked: number
}) {
  return request.put<{ updated: number }>({
    url: `${customerUrl}/devices/block/batch`,
    params: data
  })
}
export function fetchCustomerFundRecords(phone?: string) {
  return request.get<CustomerFundRecord[]>({
    url: `${customerUrl}/fund-records`,
    params: { phone }
  })
}

export function deleteCustomerFundRecord(id: number) {
  return request.del<void>({
    url: `${customerUrl}/fund-records`,
    params: { id }
  })
}

const administratorUrl = '/server-api/private/admin/system/user'

export function updateAdministratorPassword(data: { id: number; password: string }) {
  return request.put<void>({ url: `${administratorUrl}/admin-password`, params: data })
}

export function resetAdministratorGoogleAuthSecret(id: number) {
  return request.put<{ secret: string; enabled: boolean }>({
    url: `${administratorUrl}/google-auth-secret/reset`,
    params: { id }
  })
}

export interface TradePosition {
  settlement_verified?: boolean
  unsettled_qty?: number
  sellable_at?: number
  settlement_notice?: string
  quantity_basis?: number
  id: number
  customer_id: number
  customer_name: string
  customer_phone: string
  symbol: string
  stock_name: string
  currency: string
  position_qty: number
  available_qty: number
  current_price: number
  cost_price: number
  total_cost: number
  margin: number
  base_margin?: number
  supplemental_margin?: number
  leverage: number
  market_value: number
  profit_loss: number
  profit_rate: number
  status: number
  buy_at: number
}
const tradeUrl = '/server-api/private/admin/platform/trade/positions'
export function fetchTradePositions(params: {
  phone?: string
  symbol?: string
  stock_name?: string
  status?: number
}) {
  return request.get<TradePosition[]>({ url: tradeUrl, params })
}
export function saveTradePosition(
  data: Partial<TradePosition> & {
    customer_id?: number
    phone?: string
    symbol: string
    confirm_settlement?: boolean
    pending_quantity?: number
    pending_buy_at?: number
  }
) {
  return data.id
    ? request.put<TradePosition>({ url: tradeUrl, params: data })
    : request.post<TradePosition>({ url: tradeUrl, params: data })
}
export function deleteTradePosition(id: number) {
  return request.del<void>({ url: tradeUrl, params: { id } })
}
export interface ForceCloseTradePositionResult {
  id: number
  customer_id: number
  symbol: string
  price: number
  quantity: number
  amount: number
  realized: number
  balance_after: number
}
export function forceCloseTradePosition(id: number) {
  return request.post<ForceCloseTradePositionResult>({
    url: `${tradeUrl}/force-close`,
    params: { id }
  })
}

export interface TradeRecord {
  id: number
  customer_id: number
  customer_name: string
  customer_phone: string
  symbol: string
  stock_name: string
  currency: string
  direction: '买入' | '卖出'
  trade_price: number
  quantity: number
  amount: number
  quantity_basis: number
  stamp_duty: number
  transfer_fee: number
  commission: number
  remark: string
  trade_at: number
}
export interface TradeRecordPage {
  records: TradeRecord[]
  total: number
  page: number
  page_size: number
}
const tradeRecordUrl = '/server-api/private/admin/platform/trade/records'
export function fetchTradeRecords(params: {
  page: number
  pageSize: number
  phone?: string
  symbol?: string
  direction?: string
}) {
  return request.get<TradeRecordPage>({ url: tradeRecordUrl, params })
}
export function saveTradeRecord(
  data: Partial<TradeRecord> & { customer_id: number; symbol: string; direction: '买入' | '卖出' }
) {
  return data.id
    ? request.put<TradeRecord>({ url: tradeRecordUrl, params: data })
    : request.post<TradeRecord>({ url: tradeRecordUrl, params: data })
}
export function deleteTradeRecord(id: number) {
  return request.del<void>({ url: tradeRecordUrl, params: { id } })
}
export function adjustTradeRecordBasis(data: {
  id: number
  quantity_basis: number
  reason: string
}) {
  return request.put<TradeRecord>({ url: `${tradeRecordUrl}/basis`, params: data })
}

export interface AppSystemSetting {
  branding: {
    productName: string
    logo: string
  }
  trade: Record<string, any>
  hkTrade: Record<string, any>
  stockSync: Record<string, any>
  risk: Record<string, any>
  recharge: Record<string, any> & {
    saleFundsReleaseMode?: 'anytime' | 'weekdays' | 'calendar'
  }
  limits: Record<string, any>
  links: Record<string, any>
}
const systemSettingUrl = '/server-api/private/admin/platform/setting/system'
export function fetchAppSystemSetting() {
  return request.get<AppSystemSetting>({ url: systemSettingUrl })
}
export function saveAppSystemSetting(data: AppSystemSetting) {
  return request.put<void>({ url: systemSettingUrl, params: data })
}
export function uploadAppBrandLogo(file: File) {
  const data = new FormData()
  data.append('file', file)
  return request.post<{ logo: string; logo_url: string }>({
    url: `${systemSettingUrl}/logo`,
    data
  })
}

export interface AppNotice {
  id: number
  title: string
  content: string
  popup: boolean
  recipient_ids: string
  status: number
  created_at: string
  updated_at: string
}
const noticeUrl = '/server-api/private/admin/platform/setting/notices'
export function fetchAppNotices(params: {
  page: number
  pageSize: number
  title?: string
  popup?: string
  status?: string
}) {
  return request.get<{ records: AppNotice[]; total: number }>({ url: noticeUrl, params })
}
export interface AppNoticePayload {
  id?: number
  title: string
  content: string
  popup: boolean
  recipient_ids: number[]
  status: number
}
export function saveAppNotice(data: AppNoticePayload) {
  return data.id
    ? request.put<AppNotice>({ url: noticeUrl, params: data })
    : request.post<AppNotice>({ url: noticeUrl, params: data })
}
export function deleteAppNotice(id: number) {
  return request.del<void>({ url: noticeUrl, params: { id } })
}
export function updateAppNoticeStatus(id: number, status: number) {
  return request.put<void>({ url: `${noticeUrl}/status`, params: { id, status } })
}

export interface AppArticle {
  id: number
  title: string
  type: string
  content: string
  footer_images?: string[]
  status: number
  created_at: string
  updated_at: string
}
const articleUrl = '/server-api/private/admin/platform/setting/articles'
export function uploadAppArticleImage(file: File) {
  const data = new FormData()
  data.append('file', file)
  return request.post<{ url: string }>({ url: `${articleUrl}/image`, data })
}
export function fetchAppArticles(params: {
  page: number
  pageSize: number
  title?: string
  type?: string
  status?: string
}) {
  return request.get<{ records: AppArticle[]; total: number }>({ url: articleUrl, params })
}
export function saveAppArticle(
  data: Partial<AppArticle> & { title: string; type: string; content: string; status: number }
) {
  return data.id
    ? request.put<AppArticle>({ url: articleUrl, params: data })
    : request.post<AppArticle>({ url: articleUrl, params: data })
}
export function deleteAppArticle(id: number) {
  return request.del<void>({ url: articleUrl, params: { id } })
}
export function updateAppArticleStatus(id: number, status: number) {
  return request.put<void>({ url: `${articleUrl}/status`, params: { id, status } })
}

export interface StockSecurity {
  id: number
  code: string
  symbol: string
  market: string
  name: string
  exchange: string
  board: string
  last_price: number
  change_rate: number
  status: number
  source: string
  quote_at: number
  updated_at: number
}
const stockUrl = '/server-api/private/admin/platform/stock/securities'
export function fetchStockSecurities(params: {
  page: number
  pageSize: number
  symbol?: string
  name?: string
  market?: string
  exchange?: string
  board?: string
  cursor?: number
  sort_by?: 'id' | 'last_price' | 'change_rate'
  sort_order?: 'asc' | 'desc'
}) {
  return request.get<{ records: StockSecurity[]; total: number; next_cursor: number }>({
    url: stockUrl,
    params
  })
}
export function fetchStockExchanges() {
  return request.get<string[]>({ url: `${stockUrl}/exchanges` })
}
export function fetchStockBoards() {
  return request.get<string[]>({ url: `${stockUrl}/boards` })
}
export function saveStockSecurity(data: Partial<StockSecurity> & { code: string; name: string }) {
  return data.id
    ? request.put<StockSecurity>({ url: stockUrl, params: data })
    : request.post<StockSecurity>({ url: stockUrl, params: data })
}
export function deleteStockSecurity(id: number) {
  return request.del<void>({ url: stockUrl, params: { id } })
}
export function updateStockSecurityStatus(id: number, status: number) {
  return request.put<void>({ url: `${stockUrl}/status`, params: { id, status } })
}
export function enableHongKongSecurities() {
  return request.post<{ updated: number }>({
    url: `${stockUrl}/enable/hong-kong`,
    params: {}
  })
}
export function syncEastmoneySecurities() {
  return request.post<{ synced: number; source: string }>({
    url: `${stockUrl}/sync/eastmoney`,
    params: {}
  })
}

export interface HongKongSyncStatus {
  state: 'idle' | 'running' | 'success' | 'failed'
  stage: string
  pages: number
  fetched: number
  quoted: number
  synced: number
  tencent: number
  eastmoney: number
  sina: number
  unavailable: number
  error: string
  started_at: number
  finished_at: number
}
export function syncHongKongSecurities() {
  return request.post<HongKongSyncStatus>({
    url: `${stockUrl}/sync/hong-kong`,
    params: {}
  })
}
export function fetchHongKongSyncStatus() {
  return request.get<HongKongSyncStatus>({ url: `${stockUrl}/sync/hong-kong` })
}

export interface PriorityQuoteStatus {
  market: 'A' | 'HK'
  state: 'waiting' | 'running' | 'success' | 'degraded' | 'failed' | 'disabled' | 'stalled'
  last_attempt: number
  last_success: number
  next_attempt: number
  targets: number
  checked: number
  updated: number
  unavailable: number
  delayed: number
  deferred: number
  eastmoney: number
  tencent: number
  consecutive_failures: number
  error: string
  source_errors: string[]
  symbols: string[]
}

export function fetchPriorityQuoteStatus() {
  return request.get<PriorityQuoteStatus[]>({
    url: `${stockUrl}/sync/priority`,
    showErrorMessage: false
  })
}

export interface FinanceRecharge {
  id: number
  customer_id: number
  customer_name: string
  customer_phone: string
  amount: number
  currency: string
  method: string
  voucher: string
  status: number
  remark: string
  failure_reason: string
  created_at: string
  reviewed_at: number
  recorded_at?: number
}
export interface FinanceWithdrawal {
  id: number
  customer_id: number
  customer_name: string
  customer_phone: string
  amount: number
  currency: string
  method: string
  bank_name: string
  bank_card: string
  bank_address: string
  status: number
  remark: string
  failure_reason: string
  created_at: string
  reviewed_at: number
  recorded_at?: number
}
const financeUrl = '/server-api/private/admin/platform/finance'
export function fetchFinanceRecharges(params: {
  page: number
  pageSize: number
  phone?: string
  name?: string
  status?: string
}) {
  return request.get<{ records: FinanceRecharge[]; total: number }>({
    url: `${financeUrl}/recharges`,
    params
  })
}
export function saveFinanceRecharge(
  data: Partial<FinanceRecharge> & { customer_phone?: string; amount: number }
) {
  return data.id
    ? request.put<FinanceRecharge>({ url: `${financeUrl}/recharges`, params: data })
    : request.post<FinanceRecharge>({ url: `${financeUrl}/recharges`, params: data })
}
export function fetchFinanceWithdrawals(params: {
  page: number
  pageSize: number
  phone?: string
  name?: string
  status?: string
}) {
  return request.get<{ records: FinanceWithdrawal[]; total: number }>({
    url: `${financeUrl}/withdrawals`,
    params
  })
}
export function saveFinanceWithdrawal(
  data: Partial<FinanceWithdrawal> & { customer_phone?: string; amount: number }
) {
  return data.id
    ? request.put<FinanceWithdrawal>({ url: `${financeUrl}/withdrawals`, params: data })
    : request.post<FinanceWithdrawal>({ url: `${financeUrl}/withdrawals`, params: data })
}

export interface FinanceNewsItem {
  id: number
  title: string
  summary: string
  source_name: string
  source_url: string
  category: string
  content_type: string
  status: string
  is_top: boolean
  published_at: number
  collected_at: number
  security_codes: string[]
  source_unique_id: string
  copyright_mode: string
  created_at: string
  updated_at: string
}

export interface NewsSource {
  id: number
  name: string
  source_type: string
  base_url: string
  category_mapping: string
  enabled: boolean
  interval_seconds: number
  timeout_seconds: number
  rate_limit: number
  last_collected_at: number
  last_success_at: number
  consecutive_failures: number
  config_json: string
  created_at: string
  updated_at: string
}

export interface NewsCollectLog {
  id: number
  task_id: string
  source_id: number
  started_at: number
  finished_at: number
  status: string
  fetched_count: number
  inserted_count: number
  updated_count: number
  duplicate_count: number
  failed_count: number
  error_summary: string
  trace_id: string
  created_at: string
  updated_at: string
}

const newsUrl = '/server-api/private/admin/platform/news'

export function fetchFinanceNews(params: {
  page: number
  pageSize: number
  category?: string
  contentType?: string
  source?: string
  status?: string
  keyword?: string
  securityCode?: string
  startTime?: string
  endTime?: string
}) {
  return request.get<{
    records: FinanceNewsItem[]
    total: number
    page: number
    page_size: number
  }>({
    url: newsUrl,
    params
  })
}

export function fetchFinanceNewsDetail(id: number) {
  return request.get<any>({ url: `${newsUrl}/${id}` })
}

export function updateFinanceNews(data: {
  id: number
  title?: string
  category?: string
  summary?: string
  status?: string
  is_top?: boolean
}) {
  return request.put<void>({ url: newsUrl, params: data })
}

export function deleteFinanceNews(id: number) {
  return request.del<void>({ url: newsUrl, params: { id } })
}

export function batchFinanceNewsAction(data: { action: 'hide' | 'delete'; ids: number[] }) {
  return request.post<void>({ url: `${newsUrl}/batch-action`, params: data })
}

export function fetchNewsSources() {
  return request.get<NewsSource[]>({ url: `${newsUrl}/sources` })
}

export function createNewsSource(data: {
  name: string
  source_type: string
  base_url: string
  category_mapping?: string
  enabled?: boolean
  interval_seconds?: number
  timeout_seconds?: number
  rate_limit?: number
  config_json?: string
}) {
  return request.post<{ id: number }>({ url: `${newsUrl}/sources`, params: data })
}

export function updateNewsSource(data: {
  id: number
  enabled?: boolean
  interval_seconds?: number
  timeout_seconds?: number
  rate_limit?: number
  config_json?: string
}) {
  return request.put<void>({ url: `${newsUrl}/sources`, params: data })
}

export function deleteNewsSource(id: number) {
  return request.del<void>({ url: `${newsUrl}/sources`, params: { id } })
}

export function collectFinanceNews(sourceId?: number) {
  return request.post<any>({
    url: `${newsUrl}/collect`,
    params: sourceId ? { source_id: sourceId } : {}
  })
}

export function fetchNewsCollectLogs(params: {
  page: number
  pageSize: number
  source_id?: number
}) {
  return request.get<{ records: NewsCollectLog[]; total: number }>({
    url: `${newsUrl}/collect-logs`,
    params
  })
}
