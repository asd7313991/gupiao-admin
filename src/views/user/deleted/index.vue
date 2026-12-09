<template>
  <div class="page art-full-height">
    <ElAlert
      title="恢复账号会保留原资金、持仓及认证状态，客户需重新登录。彻底删除不可恢复，不检查余额、持仓或待处理业务；仅移除账号主资料，关联记录保留原用户ID，不自动平仓、退款或结算。"
      type="warning"
      :closable="false"
      show-icon
    />
    <ArtSearchBar
      v-model="filters"
      :items="searchItems"
      :show-expand="false"
      @search="search"
      @reset="reset"
    />
    <ElCard class="art-table-card">
      <ArtTableHeader :loading="loading" @refresh="load">
        <template #left><span>已删除账号</span></template>
      </ArtTableHeader>
      <ElTable v-loading="loading" :data="rows" height="100%">
        <ElTableColumn prop="id" label="用户ID" width="90" />
        <ElTableColumn label="姓名/手机号" min-width="180">
          <template #default="{ row }">
            <b>{{ row.name || '未填写姓名' }}（{{ row.id }}）</b>
            <small>{{ row.phone }}</small>
          </template>
        </ElTableColumn>
        <ElTableColumn prop="group_name" label="用户分组" width="100" />
        <ElTableColumn label="人民币账户" min-width="150">
          <template #default="{ row }">
            <span>可用 {{ money(row.balance) }}</span>
            <small>冻结 {{ money(row.frozen_balance) }}</small>
          </template>
        </ElTableColumn>
        <ElTableColumn label="港币账户" min-width="150">
          <template #default="{ row }">
            <span>可用 HK$ {{ money(row.hkd_balance) }}</span>
            <small>冻结 HK$ {{ money(row.hkd_frozen_balance) }}</small>
          </template>
        </ElTableColumn>
        <ElTableColumn label="策略金" width="110">
          <template #default="{ row }">{{ money(row.strategy_balance) }}</template>
        </ElTableColumn>
        <ElTableColumn label="删除时间" min-width="180">
          <template #default="{ row }">{{ time(row.deleted_at) }}</template>
        </ElTableColumn>
        <ElTableColumn label="操作" width="195" fixed="right">
          <template #default="{ row }">
            <ElButton type="primary" link :disabled="busy" @click="restore(row)">恢复账号</ElButton>
            <ElButton type="danger" link :disabled="busy" @click="purge(row)">彻底删除</ElButton>
          </template>
        </ElTableColumn>
      </ElTable>
      <div class="pager">
        <span>共 {{ total }} 条</span>
        <ElPagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[10, 20, 50, 100]"
          layout="prev, pager, next, sizes"
          @current-change="load"
          @size-change="search"
        />
      </div>
    </ElCard>
  </div>
</template>

<script setup lang="ts">
  import { ElMessage, ElMessageBox } from 'element-plus'
  import {
    fetchDeletedCustomers,
    restoreCustomer,
    purgeCustomer,
    type DeletedCustomer
  } from '@/api/system-manage'

  defineOptions({ name: 'UserDeleted' })
  const rows = ref<DeletedCustomer[]>([])
  const loading = ref(false)
  const busy = ref(false)
  const page = ref(1)
  const pageSize = ref(20)
  const total = ref(0)
  const filters = reactive({ phone: '', name: '' })
  const searchItems = [
    { label: '手机号', key: 'phone', type: 'input', props: { placeholder: '支持输入部分手机号' } },
    { label: '姓名', key: 'name', type: 'input', props: { placeholder: '支持输入部分姓名' } }
  ]
  const money = (value: number) => value.toFixed(2)
  const time = (value: number) =>
    new Date(value * 1000).toLocaleString('zh-CN', { hour12: false, timeZone: 'Asia/Shanghai' })
  const load = async () => {
    loading.value = true
    try {
      const result = await fetchDeletedCustomers({
        ...filters,
        page: page.value,
        pageSize: pageSize.value
      })
      rows.value = result.records
      total.value = result.total
    } finally {
      loading.value = false
    }
  }
  const search = () => {
    page.value = 1
    void load()
  }
  const reset = () => {
    Object.assign(filters, { phone: '', name: '' })
    search()
  }
  const reloadAfterAction = async () => {
    if (rows.value.length === 1 && page.value > 1) page.value--
    await load()
  }
  const restore = async (row: DeletedCustomer) => {
    if (busy.value) return
    busy.value = true
    try {
      await ElMessageBox.confirm(
        `确认恢复 ${row.name || '未填写姓名'}（${row.id}）？原资金、持仓及认证状态保持不变，客户需重新登录。`,
        '恢复账号',
        { type: 'warning', confirmButtonText: '确认恢复', cancelButtonText: '取消' }
      )
      await restoreCustomer(row.id)
      ElMessage.success('账号已恢复，可在用户列表查看')
      await reloadAfterAction()
    } finally {
      busy.value = false
    }
  }
  const purge = async (row: DeletedCustomer) => {
    if (busy.value) return
    busy.value = true
    try {
      const { value } = await ElMessageBox.prompt(
        `此操作不可恢复！即使存在余额、持仓或待处理业务，也会直接移除 ${row.name || '未填写姓名'}（${row.id}）的账号主资料。关联业务及审计记录保留原用户ID，但无法再关联到账号资料；不会自动平仓、退款或结算。请输入该账号手机号 ${row.phone} 确认。`,
        '彻底删除账号',
        {
          type: 'error',
          confirmButtonText: '确认彻底删除',
          cancelButtonText: '取消',
          inputPlaceholder: '输入该账号手机号',
          inputValidator: (value: string) => value.trim() === row.phone || '手机号不匹配'
        }
      )
      await purgeCustomer(row.id, value.trim())
      ElMessage.success('账号主资料已彻底删除，账务及审计记录已保留')
      await reloadAfterAction()
    } finally {
      busy.value = false
    }
  }
  let activated = false
  onMounted(load)
  onActivated(() => {
    if (activated) void load()
    activated = true
  })
</script>

<style scoped>
  .page {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-height: 0;
  }

  .art-table-card {
    flex: 1;
    min-height: 0;
  }

  .art-table-card :deep(.el-card__body) {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .pager {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-top: 16px;
  }

  small {
    display: block;
    color: var(--el-text-color-secondary);
  }
</style>
