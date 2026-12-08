<template>
  <div class="page art-full-height">
    <ArtSearchBar
      v-model="filters"
      :items="searchItems"
      :show-expand="false"
      @search="load"
      @reset="reset"
    />
    <ElCard class="art-table-card"
      ><ArtTableHeader :loading="loading" @refresh="load"
        ><template #left
          ><ElButton @click="openEditor()">添加持仓</ElButton></template
        ></ArtTableHeader
      >
      <div class="table-wrap"
        ><ElTable v-loading="loading" :data="rows" height="100%"
          ><ElTableColumn type="selection" width="42" /><ElTableColumn
            prop="id"
            label="ID"
            width="70" /><ElTableColumn label="姓名/手机号" min-width="160">
            <template #default="{ row }">
              <CustomerIdentity
                :customer-id="row.customer_id"
                :name="row.customer_name"
                :phone="row.customer_phone"
              />
            </template> </ElTableColumn
          ><ElTableColumn label="证券代码" min-width="145"
            ><template #default="{ row }"
              ><b>{{ row.stock_name }}</b
              ><small class="profit">{{ row.symbol }}</small
              ><small v-if="row.currency !== 'HKD'">{{
                row.quantity_basis === 1 ? '实际股数 / 股票收益率' : '旧口径 / 孖展收益率'
              }}</small></template
            ></ElTableColumn
          ><ElTableColumn label="币种"
            ><template #default="{ row }">{{ currencyText(row.currency) }}</template></ElTableColumn
          ><ElTableColumn label="市值/基础本金/追加担保" min-width="190"
            ><template #default="{ row }"
              >{{ money(row.market_value, row.currency)
              }}<small>本金 {{ money(row.base_margin ?? row.margin, row.currency) }}</small
              ><small>追加 {{ money(row.supplemental_margin ?? 0, row.currency) }}</small></template
            ></ElTableColumn
          ><ElTableColumn label="孖展"
            ><template #default="{ row }">{{ row.leverage.toFixed(2) }}倍</template></ElTableColumn
          ><ElTableColumn label="持仓/可用"
            ><template #default="{ row }"
              >{{ row.position_qty }}<small>{{ row.available_qty }}</small></template
            ></ElTableColumn
          ><ElTableColumn label="现价/成本"
            ><template #default="{ row }"
              ><span :class="row.profit_loss >= 0 ? 'profit' : 'loss'">{{
                row.current_price.toFixed(row.currency === 'HKD' ? 3 : 2)
              }}</span
              ><small>{{ row.cost_price.toFixed(row.currency === 'HKD' ? 3 : 2) }}</small></template
            ></ElTableColumn
          ><ElTableColumn label="盈亏"
            ><template #default="{ row }"
              ><span :class="row.profit_loss >= 0 ? 'profit' : 'loss'">{{
                money(row.profit_loss, row.currency)
              }}</span
              ><small :class="row.profit_loss >= 0 ? 'profit' : 'loss'"
                >{{ row.profit_rate.toFixed(2) }}%</small
              ></template
            ></ElTableColumn
          ><ElTableColumn label="状态"
            ><template #default="{ row }"
              ><ElTag :type="row.status === 1 ? 'success' : 'danger'">{{
                row.status === 1 ? '持有' : '已关闭'
              }}</ElTag></template
            ></ElTableColumn
          ><ElTableColumn label="买入日期" min-width="160"
            ><template #default="{ row }">{{ time(row.buy_at) }}</template></ElTableColumn
          ><ElTableColumn label="操作" width="150" fixed="right"
            ><template #default="{ row }"
              ><div class="action-buttons"
                ><ElTooltip content="编辑持仓"
                  ><ElButton
                    text
                    class="icon-button"
                    :disabled="row.currency === 'HKD'"
                    @click="openEditor(row)"
                    ><ElIcon><EditPen /></ElIcon></ElButton></ElTooltip
                ><ElTooltip content="按当前价格强平"
                  ><ElButton
                    text
                    class="icon-button danger"
                    :disabled="row.position_qty <= 0 || row.status !== 1"
                    @click="forceClose(row)"
                    ><ElIcon><CircleCloseFilled /></ElIcon></ElButton></ElTooltip
                ><ElTooltip content="删除持仓"
                  ><ElButton
                    text
                    class="icon-button danger"
                    :disabled="row.currency === 'HKD'"
                    @click="remove(row)"
                    ><ElIcon
                      ><Delete /></ElIcon></ElButton></ElTooltip></div></template></ElTableColumn></ElTable
      ></div>
    </ElCard>
    <ElDialog
      v-model="visible"
      :title="current?.id ? '编辑持仓' : '添加持仓'"
      width="min(680px, calc(100% - 24px))"
      ><ElForm label-width="105px"
        ><ElFormItem label="手机号" required v-if="!current"
          ><ElInput v-model="form.phone" placeholder="请输入手机号" /></ElFormItem
        ><ElFormItem label="股票代码" required
          ><ElInput
            v-model="form.symbol"
            :disabled="!!current"
            placeholder="请输入股票代码（如：sh000001、000001、000001.SZ）" /></ElFormItem
        ><ElFormItem label="股票名称" v-if="current"
          ><ElInput v-model="form.stock_name" :disabled="!!current" /></ElFormItem
        ><ElRow :gutter="16"
          ><ElCol :xs="24" :sm="12"
            ><ElFormItem label="持仓均价" required
              ><ElInputNumber
                v-model="form.cost_price"
                :min="0"
                :precision="4"
                :step="0.01" /></ElFormItem></ElCol
          ><ElCol :xs="24" :sm="12"
            ><ElFormItem label="持仓数量" required
              ><ElInputNumber
                v-model="form.position_qty"
                :min="0"
                :precision="0" /></ElFormItem></ElCol></ElRow
        ><ElFormItem v-if="!current" label="新增规则"
          ><p class="tip"
            >A股新增持仓按5倍孖展：数量为实际股数，本金＝股数×每股成本÷5。保存时立即扣除客户可用余额中的本金及正常买入费用，并生成买入成交记录和资金流水；余额不足则不新增。按填写的买入时间执行T+1，下一交易日才可卖。已有历史持仓不会自动补扣。</p
          ></ElFormItem
        ><ElFormItem label="买入时间" v-if="!current"
          ><ElDatePicker
            v-model="form.buy_at"
            type="datetime"
            value-format="X"
            placeholder="选择买入时间（默认当前时间）"
            style="width: 100%" /></ElFormItem
        ><ElFormItem v-if="current" label="资金说明"
          ><p class="tip"
            >编辑保留已经扣入的追加担保金，不自动扣款或退款。修改数量、成本前请先核对账务；原持仓孖展只能通过专用转换调整。</p
          ></ElFormItem
        ><ElRow :gutter="16" v-if="current"
          ><ElCol :xs="24" :sm="12"
            ><ElFormItem label="可用数量"
              ><ElInputNumber
                v-model="form.available_qty"
                disabled
                :min="0"
                :precision="0" /></ElFormItem></ElCol
          ><ElCol :xs="24" :sm="12"
            ><ElFormItem label="孖展倍数"
              ><ElInputNumber
                v-model="form.leverage"
                disabled
                :min="1"
                :max="20"
                :precision="2" /></ElFormItem></ElCol></ElRow
        ><ElFormItem label="T+1交收核对" v-if="current && current.currency !== 'HKD'"
          ><div>
            <p class="tip">{{
              current.settlement_notice ||
              (current.settlement_verified
                ? '已核对交收信息'
                : '旧持仓待核对，客户暂不可卖出或加仓')
            }}</p>
            <ElCheckbox v-model="form.confirm_settlement"
              >已核对买入批次，补录交收数量（保存审计记录）</ElCheckbox
            >
            <template v-if="form.confirm_settlement">
              <p class="tip"
                >请先撤销该股票的待成交卖单。填写尚未到可卖日的股数；其余股数将视为已到可卖日。多个未到期批次请填写最晚买入时间，不得提前解锁。</p
              >
              <ElInputNumber
                v-model="form.pending_quantity"
                :min="0"
                :max="form.position_qty"
                :precision="0"
                aria-label="待交收股数"
              />
              <ElDatePicker
                v-if="form.pending_quantity > 0"
                v-model="form.pending_buy_at"
                type="datetime"
                value-format="X"
                placeholder="待交收部分最晚买入时间"
              />
            </template> </div></ElFormItem
        ><ElFormItem label="仓位变动记录" v-if="current"
          ><ElRadioGroup v-model="form.record_change"
            ><ElRadio :value="true">记录</ElRadio
            ><ElRadio :value="false">不记录</ElRadio></ElRadioGroup
          ><p class="tip"
            >选择“记录”会保留本次仓位调整的审计信息；本表单不自动扣款或退款。</p
          ></ElFormItem
        ><ElFormItem label="创建时间" v-if="current"
          ><ElInput :model-value="time(current.buy_at)" disabled /></ElFormItem
        ><ElFormItem label="修改时间" v-if="current"
          ><ElInput :model-value="now" disabled /></ElFormItem></ElForm
      ><template #footer
        ><ElButton @click="visible = false">取消</ElButton
        ><ElButton type="primary" :loading="saving" @click="save">确定</ElButton></template
      ></ElDialog
    >
  </div>
</template>
<script setup lang="ts">
  import CustomerIdentity from '@/components/business/CustomerIdentity.vue'
  import { CircleCloseFilled, Delete, EditPen } from '@element-plus/icons-vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import {
    deleteTradePosition,
    fetchTradePositions,
    forceCloseTradePosition,
    saveTradePosition,
    type TradePosition
  } from '@/api/system-manage'
  defineOptions({ name: 'TradePosition' })
  const loading = ref(false),
    rows = ref<TradePosition[]>([]),
    filters = reactive({
      phone: '',
      symbol: '',
      stock_name: ''
    })
  const searchItems = [
    { label: '手机号', key: 'phone', type: 'input', props: { placeholder: '请输入手机号' } },
    { label: '完整代码', key: 'symbol', type: 'input', props: { placeholder: '请输入完整代码' } },
    {
      label: '股票名称',
      key: 'stock_name',
      type: 'input',
      props: { placeholder: '请输入股票名称' }
    }
  ]
  const load = async () => {
    loading.value = true
    try {
      rows.value = await fetchTradePositions(filters)
    } finally {
      loading.value = false
    }
  }
  const reset = () => {
    Object.assign(filters, { phone: '', symbol: '', stock_name: '' })
    load()
  }
  const money = (v: number, currency = 'CNY') =>
      `${currency === 'HKD' ? 'HK$' : '¥'}${v.toFixed(2)}`,
    currencyText = (currency: string) =>
      currency === 'CNY' ? '人民币' : currency === 'HKD' ? '港币' : currency || '--',
    time = (v: number) => new Date(v * 1000).toLocaleString('zh-CN', { hour12: false })
  const empty = () => ({
    phone: '',
    customer_id: 0,
    symbol: '',
    stock_name: '',
    currency: 'CNY',
    position_qty: 0,
    available_qty: 0,
    current_price: 0,
    cost_price: 0,
    leverage: 5,
    buy_at: 0,
    record_change: false,
    confirm_settlement: false,
    pending_quantity: 0,
    pending_buy_at: 0
  })
  const visible = ref(false),
    saving = ref(false),
    current = ref<TradePosition | null>(null),
    form = reactive(empty()),
    now = ref('')
  const openEditor = (row?: TradePosition) => {
    current.value = row || null
    Object.assign(form, row ? { ...empty(), ...row } : empty())
    if (row)
      form.pending_quantity = row.settlement_verified ? (row.unsettled_qty ?? 0) : row.position_qty
    now.value = new Date().toLocaleString('zh-CN', { hour12: false })
    visible.value = true
  }
  const save = async () => {
    if (saving.value) return
    if (!current.value && !/^1\d{10}$/.test(form.phone.trim())) {
      return ElMessage.warning('请输入正确的手机号码')
    }
    if (!form.symbol) return ElMessage.warning('请输入证券代码')
    if (form.cost_price <= 0) return ElMessage.warning('持仓均价必须大于 0')
    if (form.position_qty <= 0) return ElMessage.warning('持仓数量必须大于 0')
    if (form.available_qty > form.position_qty) return ElMessage.warning('可用数量不能大于持仓数量')
    if (form.confirm_settlement && form.pending_quantity > 0 && !form.pending_buy_at)
      return ElMessage.warning('请填写待交收部分的买入时间')
    saving.value = true
    try {
      await saveTradePosition({
        ...form,
        phone: form.phone.trim(),
        buy_at: Number(form.buy_at) || 0,
        pending_buy_at: Number(form.pending_buy_at) || 0,
        id: current.value?.id
      })
      ElMessage.success(
        current.value ? '持仓已保存' : '持仓已新增，本金及费用已扣除，成交记录和资金流水已生成'
      )
      visible.value = false
      load()
    } finally {
      saving.value = false
    }
  }
  const remove = async (row: TradePosition) => {
    await ElMessageBox.confirm(`确定删除 ${row.symbol} 持仓吗？`, '删除持仓', { type: 'warning' })
    await deleteTradePosition(row.id)
    ElMessage.success('持仓已删除')
    load()
  }
  const forceClose = async (row: TradePosition) => {
    await ElMessageBox.confirm(
      `确定按当前股价强制卖出 ${row.stock_name}（${row.symbol}）全部 ${row.position_qty} 股吗？将返还持仓担保金并结算实际盈亏、扣除正常卖出费用，同时生成成交记录和资金流水。历史手工持仓请先确认本金已扣，避免重复返还。`,
      '强平确认',
      {
        type: 'warning',
        confirmButtonText: '确认强平',
        cancelButtonText: '取消'
      }
    )
    const result = await forceCloseTradePosition(row.id)
    ElMessage.success(`强平成功：${result.quantity} 股，成交价 ${result.price.toFixed(2)}`)
    load()
  }
  onMounted(load)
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
    flex: 1;
    flex-direction: column;
    min-height: 0;
  }

  .table-wrap {
    flex: 1;
    min-height: 0;
  }

  small {
    display: block;
    color: var(--el-text-color-secondary);
  }

  .profit {
    color: var(--el-color-danger);
  }

  .loss {
    color: var(--el-color-success);
  }

  .danger {
    color: var(--el-color-danger);
  }

  .action-buttons {
    display: flex;
    gap: 8px;
    align-items: center;
    justify-content: center;
    min-width: 64px;
    white-space: nowrap;
  }

  .icon-button {
    flex: 0 0 28px;
    min-width: 28px;
    margin: 0;
    font-size: 16px;
  }

  .tip {
    margin: 8px 0 0;
    font-size: 12px;
    line-height: 1.6;
    color: var(--el-text-color-secondary);
  }

  :deep(.el-input-number) {
    width: 100%;
  }
</style>
