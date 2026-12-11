<template>
  <div class="monitor-page">
    <ElAlert
      title="仅超级管理员可查看。记录正常请求、异常、≥3秒慢请求及生命周期，保留30天；前台每30秒心跳，90秒无心跳视为离线。服务端耗时为处理时间，前端为客户端等待时间；监控接口自身不记录。"
      type="info"
      :closable="false"
      show-icon
    />
    <ElAlert
      title="黄色高亮为每段离线前最后一条已收到的行为（不含轮询和心跳），补报后可能更新；离线时间为推定值，客户端时钟偏差可能影响归属。点击/提交表示操作尝试，不代表交易或提现成功。机型尽力识别，IP可能为代理地址。"
      type="warning"
      :closable="false"
    />
    <ElCard>
      <ElTabs v-model="tab" @tab-change="search">
        <ElTabPane label="请求日志 / 用户行为" name="requests" />
        <ElTabPane label="在线与离线会话" name="sessions" />
      </ElTabs>
      <ElForm :inline="true" @submit.prevent="search">
        <ElFormItem label="日期（北京时间）">
          <ElInput v-model="dates.start" type="date" />
          <span>至</span>
          <ElInput v-model="dates.end" type="date" />
        </ElFormItem>
        <ElFormItem label="用户ID">
          <ElInput v-model="filters.customer_id" clearable placeholder="0为未登录/身份未验证" />
        </ElFormItem>
        <ElFormItem label="IP">
          <ElInput v-model="filters.ip" clearable placeholder="精确IP" />
        </ElFormItem>
        <ElFormItem label="会话ID">
          <ElInput v-model="filters.session_id" clearable />
        </ElFormItem>
        <template v-if="tab === 'requests'">
          <ElFormItem label="分类">
            <ElSelect
              v-model="filters.category"
              clearable
              placeholder="全部分类"
              class="filter-select"
            >
              <ElOption label="正常请求（<3秒）" value="success" />
              <ElOption label="慢请求（≥3秒）" value="slow" />
              <ElOption label="异常请求" value="error" />
              <ElOption label="生命周期" value="lifecycle" />
              <ElOption label="用户行为" value="behavior" />
            </ElSelect>
          </ElFormItem>
          <ElFormItem label="来源">
            <ElSelect v-model="filters.source" clearable class="filter-select">
              <ElOption label="前端上报" value="client" />
              <ElOption label="服务端观测" value="server" />
            </ElSelect>
          </ElFormItem>
          <ElFormItem label="类型">
            <ElSelect v-model="filters.kind" clearable class="filter-select">
              <ElOption
                v-for="(label, value) in kindLabels"
                :key="value"
                :label="label"
                :value="value"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem label="请求ID">
            <ElInput v-model="filters.trace_id" clearable />
          </ElFormItem>
          <ElFormItem label="行为代码">
            <ElInput
              v-model="filters.action"
              clearable
              placeholder="如 page.market、withdraw.submit"
            />
          </ElFormItem>
        </template>
        <ElFormItem v-else label="状态">
          <ElSelect v-model="filters.state" clearable class="filter-select">
            <ElOption label="前台在线" value="online" />
            <ElOption label="后台 / 待确认" value="background" />
            <ElOption label="推定离线" value="offline" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" native-type="submit" :loading="loading">查询</ElButton>
          <ElButton @click="reset">重置</ElButton>
          <ElButton :loading="loading" @click="load">刷新</ElButton>
        </ElFormItem>
      </ElForm>
      <ElAlert v-if="error" :title="error" type="error" :closable="false" />
      <p v-if="updatedAt">最后刷新：{{ time(updatedAt) }}；共 {{ total }} 条</p>
      <ElTable
        v-if="tab === 'requests'"
        v-loading="loading"
        :data="requests"
        :row-class-name="requestRowClass"
        border
      >
        <ElTableColumn label="发生 / 接收时间" min-width="190">
          <template #default="{ row }">
            <div>{{ time(row.occurred_at) }}</div>
            <small>接收 {{ time(row.received_at) }}</small>
          </template>
        </ElTableColumn>
        <ElTableColumn label="来源 / 类型" min-width="145">
          <template #default="{ row }">
            <div>{{ row.source === 'client' ? '前端上报' : '服务端观测' }}</div>
            <ElTag>{{ kindLabels[row.kind] || row.kind }}</ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn label="行为 / 离线锚点" min-width="220">
          <template #default="{ row }">
            <div>{{ row.action_label || '—' }}</div>
            <small v-if="row.action">{{ row.action }}</small>
            <ElTag v-if="row.last_before_offline" type="warning">
              离线前最后行为 · 时段{{ row.offline_session_id }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn label="用户ID" width="100">
          <template #default="{ row }">{{ row.customer_id || '未验证' }}</template>
        </ElTableColumn>
        <ElTableColumn label="IP / 设备" min-width="230">
          <template #default="{ row }">
            <div
              >{{ row.ip }}（{{ row.ip_source === 'forwarded' ? '可信代理链' : '直接连接' }}）</div
            >
            <small :title="row.user_agent">{{ row.device }}</small>
          </template>
        </ElTableColumn>
        <ElTableColumn label="接口 / 页面" min-width="270" show-overflow-tooltip>
          <template #default="{ row }">
            <div>{{ row.method }} {{ row.path }}</div>
            <small>{{ row.page || '—' }}</small>
          </template>
        </ElTableColumn>
        <ElTableColumn label="HTTP / 业务码 / 耗时" min-width="175">
          <template #default="{ row }">
            <template v-if="row.kind === 'behavior'">操作锚点（非请求）</template>
            <template v-else>
              <div>{{ row.http_status || '无响应' }} / {{ row.business_code || '—' }}</div>
              <small>{{ row.duration_ms }} ms</small>
            </template>
          </template>
        </ElTableColumn>
        <ElTableColumn label="请求ID / CF-Ray" min-width="245">
          <template #default="{ row }">
            <div>{{ row.trace_id || '—' }}</div>
            <small>{{ row.cf_ray || '—' }}</small>
          </template>
        </ElTableColumn>
        <ElTableColumn label="会话ID" min-width="250">
          <template #default="{ row }">
            <ElButton
              v-if="row.session_id"
              link
              type="primary"
              @click="findSession(row.session_id)"
            >
              {{ row.session_id }}
            </ElButton>
            <span v-else>未上报</span>
          </template>
        </ElTableColumn>
      </ElTable>
      <ElTable v-else v-loading="loading" :data="sessions" border>
        <ElTableColumn label="状态" width="130">
          <template #default="{ row }">
            <ElTag :type="row.offline_at ? 'info' : row.foreground ? 'success' : 'warning'">
              {{ row.offline_at ? '推定离线' : row.foreground ? '前台在线' : '后台 / 待确认' }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn label="用户ID" width="100">
          <template #default="{ row }">{{ row.customer_id || '未验证' }}</template>
        </ElTableColumn>
        <ElTableColumn label="IP / 设备" min-width="220">
          <template #default="{ row }">
            <div
              >{{ row.ip }}（{{ row.ip_source === 'forwarded' ? '可信代理链' : '直接连接' }}）</div
            >
            <small :title="row.user_agent">{{ row.device }}</small>
          </template>
        </ElTableColumn>
        <ElTableColumn label="上线 / 最后心跳" min-width="190">
          <template #default="{ row }">
            <div>{{ time(row.online_at) }}</div>
            <small>{{ time(row.last_seen) }}</small>
          </template>
        </ElTableColumn>
        <ElTableColumn label="推定离线时间" min-width="185">
          <template #default="{ row }">{{ time(row.offline_at) }}</template>
        </ElTableColumn>
        <ElTableColumn label="最近行为 / 离线前最后行为" min-width="240">
          <template #default="{ row }">
            <template v-if="row.last_behavior">
              <ElTag v-if="row.last_behavior.last_before_offline" type="warning"
                >离线前最后行为</ElTag
              >
              <div>{{ row.last_behavior.action_label }}</div>
              <small
                >{{ time(row.last_behavior.occurred_at) }} · {{ row.last_behavior.page }}</small
              >
            </template>
            <span v-else>尚无已收到的行为</span>
            <ElButton link type="primary" @click="findBehaviors(row.session_id)"
              >查看行为轨迹</ElButton
            >
          </template>
        </ElTableColumn>
        <ElTableColumn label="最近切后台 / 回前台" min-width="190">
          <template #default="{ row }">
            <div>{{ time(row.background_at) }}</div>
            <small>{{ time(row.foreground_at) }}</small>
          </template>
        </ElTableColumn>
        <ElTableColumn label="会话ID（查看全部记录）" min-width="260">
          <template #default="{ row }">
            <ElButton link type="primary" @click="findRequests(row.session_id)">
              {{ row.session_id }}
            </ElButton>
          </template>
        </ElTableColumn>
      </ElTable>
      <ElPagination
        v-model:current-page="page"
        v-model:page-size="pageSize"
        :total="total"
        :page-sizes="[20, 50, 100]"
        layout="total, prev, pager, next, sizes"
        @current-change="load"
        @size-change="search"
      />
    </ElCard>
  </div>
</template>

<script setup lang="ts">
  import { ref, reactive, onMounted } from 'vue'
  import {
    fetchMonitorRequests,
    fetchMonitorSessions,
    type MonitorRequest,
    type MonitorSession
  } from '@/api/monitor'

  defineOptions({ name: 'SystemMonitor' })
  const tab = ref('requests')
  const loading = ref(false)
  const error = ref('')
  const requests = ref<MonitorRequest[]>([])
  const sessions = ref<MonitorSession[]>([])
  const page = ref(1)
  const pageSize = ref(20)
  const total = ref(0)
  const updatedAt = ref(0)
  const today = () =>
    new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date())
  const dates = reactive({ start: today(), end: today() })
  const filters = reactive({
    customer_id: '',
    ip: '',
    session_id: '',
    source: '',
    category: '',
    kind: '',
    trace_id: '',
    state: '',
    action: ''
  })
  const kindLabels: Record<string, string> = {
    behavior: '用户行为',
    success: '正常请求',
    http: 'HTTP异常',
    business: '业务异常',
    protocol: '响应格式异常',
    timeout: '请求超时',
    network: '网络失败',
    slow: '慢请求（≥3秒）',
    foreground: '回到前台',
    background: '切到后台',
    network_online: '网络恢复信号',
    network_offline: '网络断开信号'
  }
  const time = (value: number) =>
    value
      ? new Date(value * 1000).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false })
      : '—'
  let version = 0
  const load = async () => {
    const requestVersion = ++version
    const start = Date.parse(`${dates.start}T00:00:00+08:00`) / 1000
    const end = Math.min(Date.now() / 1000, Date.parse(`${dates.end}T23:59:59+08:00`) / 1000)
    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start > end ||
      start < Date.now() / 1000 - 30 * 86400
    ) {
      error.value = '请选择最近30天内的有效日期范围'
      loading.value = false
      return
    }
    loading.value = true
    error.value = ''
    try {
      const params = {
        ...filters,
        start: Math.floor(start),
        end: Math.floor(end),
        page: page.value,
        page_size: pageSize.value
      }
      if (tab.value === 'requests') {
        const result = await fetchMonitorRequests(params)
        if (requestVersion !== version) return
        requests.value = result.list
        total.value = result.total
        updatedAt.value = result.server_time
      } else {
        const result = await fetchMonitorSessions(params)
        if (requestVersion !== version) return
        sessions.value = result.list
        total.value = result.total
        updatedAt.value = result.server_time
      }
    } catch (cause) {
      if (requestVersion === version)
        error.value = `读取失败，当前表格可能是上次结果：${cause instanceof Error ? cause.message : '请稍后重试'}`
    } finally {
      if (requestVersion === version) loading.value = false
    }
  }
  const search = () => {
    page.value = 1
    void load()
  }
  const reset = () => {
    Object.assign(filters, {
      customer_id: '',
      ip: '',
      session_id: '',
      source: '',
      category: '',
      kind: '',
      trace_id: '',
      state: '',
      action: ''
    })
    Object.assign(dates, { start: today(), end: today() })
    search()
  }
  const findSession = (id: string) => {
    filters.session_id = id
    filters.state = ''
    tab.value = 'sessions'
    search()
  }
  const findRequests = (id: string) => {
    filters.session_id = id
    filters.category = ''
    filters.kind = ''
    filters.source = ''
    filters.trace_id = ''
    filters.action = ''
    tab.value = 'requests'
    search()
  }
  const findBehaviors = (id: string) => {
    filters.session_id = id
    filters.category = 'behavior'
    filters.kind = ''
    filters.source = ''
    filters.trace_id = ''
    filters.action = ''
    tab.value = 'requests'
    search()
  }
  const requestRowClass = ({ row }: { row: MonitorRequest }) =>
    row.last_before_offline ? 'offline-last-behavior' : ''
  onMounted(load)
</script>

<style scoped lang="scss">
  .monitor-page {
    display: grid;
    gap: 16px;
    padding-bottom: 20px;

    .filter-select {
      width: 170px;
    }

    small {
      display: block;
      color: var(--el-text-color-secondary);
    }

    .el-pagination {
      margin-top: 16px;
    }

    :deep(.offline-last-behavior td.el-table__cell) {
      font-weight: 600;
      background-color: var(--el-color-warning-light-9);
    }
  }
</style>
