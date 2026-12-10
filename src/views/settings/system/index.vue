<template>
  <div v-loading="loading" class="settings-page art-full-height">
    <ElCard shadow="never" class="page-header"
      ><div class="header-content"
        ><div><h2>系统设置</h2><p>统一管理交易参数、风控策略与应用服务配置</p></div
        ><div class="header-actions"
          ><ElTag :type="editing ? 'warning' : 'success'" effect="light">{{
            editing ? '编辑中' : '配置已生效'
          }}</ElTag
          ><ElButton type="primary" @click="editing ? save() : (editing = true)">{{
            editing ? '保存设置' : '编辑设置'
          }}</ElButton></div
        ></div
      ></ElCard
    >
    <ElCard shadow="never" class="panel branding-panel"
      ><template #header
        ><SectionTitle
          mark="◆"
          color="blue"
          title="移动端品牌"
          desc="设置登录与注册页面显示的产品名称和 Logo" /></template
      ><div class="branding-form"
        ><div class="branding-preview"
          ><div class="branding-logo"
            ><img v-if="logoPreview" :src="logoPreview" alt="当前产品 Logo" />
            <span v-else>LOGO</span></div
          ><strong>{{ setting.branding.productName || '证券行情' }}</strong></div
        ><div class="branding-fields"
          ><label
            ><span>产品名称</span
            ><ElInput
              v-model="setting.branding.productName"
              :disabled="!editing"
              maxlength="30"
              show-word-limit
              placeholder="证券行情" /></label
          ><label
            ><span>登录页 Logo</span
            ><div class="branding-upload-actions"
              ><ElUpload
                v-if="editing"
                accept="image/jpeg,image/png,image/webp"
                :show-file-list="false"
                :http-request="uploadLogo"
                ><ElButton :loading="uploading">{{
                  setting.branding.logo ? '替换 Logo' : '上传 Logo'
                }}</ElButton></ElUpload
              ><ElButton
                v-if="editing && setting.branding.logo"
                type="danger"
                plain
                @click="removeLogo"
                >移除</ElButton
              ><small>JPEG、PNG 或 WebP，不超过 2MB，建议使用正方形图片</small></div
            ></label
          ></div
        ></div
      ></ElCard
    >
    <ElCard shadow="never" class="panel trade"
      ><template #header
        ><SectionTitle
          mark="▣"
          color="blue"
          title="交易费率与交易时间"
          desc="设置不同市场的收费规则和交易时段" /></template
      ><ElAlert
        v-if="setting.trade.allDay"
        class="trade-test-alert"
        title="A股、港股全时间段模拟交易已开启"
        description="两个市场的市价买卖与限价撮合均忽略交易日及时段限制，不代表实盘。港股市价模拟在收市后、次日开市前及周末可使用最近工作日16:00至16:30前的收市阶段报价，当日需16:10后使用；交易时段及午休仍需30分钟内报价。未接入完整节假日日历，长假旧价不放行。限价仍需30分钟内有效买卖盘口与正挂量，不使用收市价替代。仅用于模拟测试。"
        type="warning"
        show-icon
        :closable="false" /><SettingsBlock
        :editing="editing"
        v-model:data="setting.trade"
        :fields="allDayFields" /><ElTabs class="market-tabs"
        ><ElTabPane label="A股"
          ><SettingsBlock
            :editing="editing"
            v-model:data="setting.trade"
            :fields="tradeFields" /></ElTabPane
        ><ElTabPane label="港股"
          ><SettingsBlock
            :editing="editing"
            v-model:data="setting.hkTrade"
            :fields="hkTradeFields" /></ElTabPane></ElTabs
    ></ElCard>
    <div class="grid"
      ><ElCard shadow="never" class="panel"
        ><template #header
          ><SectionTitle
            mark="▣"
            color="green"
            title="孖展和风控"
            desc="A股、港股新建持仓固定5倍孖展；旧持仓和旧挂单转换前保留原规则。追加担保金独立展示，港股风险补仓及强平仅使用港币账户。" /></template
        ><SettingsBlock
          :editing="editing"
          v-model:data="setting.risk"
          :fields="riskFields" /></ElCard
      ><ElCard shadow="never" class="panel"
        ><template #header
          ><SectionTitle
            mark="▣"
            color="red"
            title="充值提现"
            desc="充值档位、提现费用与限额" /></template
        ><SettingsBlock
          :editing="editing"
          v-model:data="setting.recharge"
          :fields="rechargeFields" /></ElCard
      ><ElCard shadow="never" class="panel"
        ><template #header
          ><SectionTitle
            mark="◷"
            color="blue"
            title="证券行情同步"
            desc="A股与已收录港股共用同步开关和间隔，分别按各自交易时段更新；港股新增列表仍需手动同步" /></template
        ><SettingsBlock
          :editing="editing"
          v-model:data="setting.stockSync"
          :fields="stockSyncFields" /></ElCard
      ><ElCard shadow="never" class="panel"
        ><template #header
          ><SectionTitle
            mark="▣"
            color="gray"
            title="买入涨幅限制"
            desc="不同板块买入限制与交易权限" /></template
        ><SettingsBlock
          :editing="editing"
          v-model:data="setting.limits"
          :fields="limitFields" /></ElCard
      ><ElCard shadow="never" class="panel"
        ><template #header
          ><SectionTitle
            mark="⚙"
            color="blue"
            title="系统设置"
            desc="行情与消息服务地址；客服链接请到“客服设置”管理" /></template
        ><ElAlert
          title="港币汇率每日自动同步"
          description="资金互转统一使用中国货币网每日参考汇率，双向兑换使用同一值。周末、已维护的节假日沿用最近公布值；应公布新汇率但未同步成功时暂停新兑换。原人工汇率不再用于兑换，汇率日期及来源在客户端资金互转中查看。"
          type="info"
          show-icon
          :closable="false" /><SettingsBlock
          :editing="editing"
          v-model:data="setting.links"
          :fields="linkFields" /></ElCard
    ></div>
    <div v-if="editing" class="footer"
      ><ElButton @click="cancel">取消</ElButton
      ><ElButton type="primary" @click="save">保存设置</ElButton></div
    >
  </div>
</template>
<script setup lang="ts">
  import { defineComponent } from 'vue'
  import { ElMessage, type UploadRequestOptions } from 'element-plus'
  import {
    fetchAppSystemSetting,
    saveAppSystemSetting,
    uploadAppBrandLogo,
    type AppSystemSetting
  } from '@/api/system-manage'
  import SettingsBlock from './SettingsBlock.vue'
  defineOptions({ name: 'SettingsSystem' })
  const SectionTitle = defineComponent({
    props: { mark: String, color: String, title: String, desc: String },
    template:
      '<div class="section-title"><span class="section-mark" :class="color">{{ mark }}</span><div><h3>{{ title }}</h3><p>{{ desc }}</p></div></div>'
  })
  const defaultStockSync = {
    enabled: true,
    tradingIntervalSecs: 60,
    offHoursIntervalSecs: 600,
    maxSyncRows: 10000
  }
  const defaultBranding = { productName: '证券行情', logo: '' }
  const defaultRisk = {
    managementFeePerTenThousand: 2.8,
    marginCallStart: 16,
    marginCallRate: 0.01
  }
  const defaultHKTrade = {
    enabled: false,
    commission: 0.00025,
    minCommission: 15,
    stampDuty: 0.001,
    regulatoryFee: 0.000027,
    tradingFee: 0.0000565,
    settlementFee: 0.000042
  }
  const loading = ref(false),
    editing = ref(false),
    uploading = ref(false),
    localLogoPreview = ref(''),
    snapshot = ref(''),
    setting = reactive<AppSystemSetting>({
      branding: { ...defaultBranding },
      trade: {},
      hkTrade: { ...defaultHKTrade },
      stockSync: { ...defaultStockSync },
      risk: { ...defaultRisk },
      recharge: {},
      limits: {},
      links: {}
    })
  const logoPreview = computed(() => {
    if (localLogoPreview.value) return localLogoPreview.value
    return setting.branding.logo
      ? `/api/v1/open/mobile/branding/logo?v=${encodeURIComponent(setting.branding.logo)}`
      : ''
  })
  const fields = (data: [string, string, any][]) =>
    data.map(([key, label, type]) => ({ key, label, type }))
  const allDayFields = fields([['allDay', '全时间段模拟交易（A股＋港股，含限价撮合）', 'boolean']])
  const tradeFields = fields([
    ['buyCommission', '买入佣金费率', 'number'],
    ['sellCommission', '卖出佣金费率', 'number'],
    ['minCommission', '最小佣金', 'number'],
    ['stampDuty', '印花税费率', 'number'],
    ['transferFee', '过户费率（沪市双向，其他市场仅卖出）', 'number'],
    ['morningStart', '早上开始时间', 'time'],
    ['morningEnd', '早上结束时间', 'time'],
    ['afternoonStart', '下午开始时间', 'time'],
    ['afternoonEnd', '下午结束时间', 'time'],
    ['nonTradingFee', '非交易日收费', 'boolean']
  ])
  const hkTradeFields = fields([
    ['enabled', '启用港币5倍孖展模拟交易', 'boolean'],
    ['commission', '佣金费率（买卖双向）', 'number'],
    ['minCommission', '最低佣金（每笔）', 'number'],
    ['stampDuty', '印花税费率（买卖双向）', 'number'],
    ['regulatoryFee', '证监会征费率（买卖双向）', 'number'],
    ['tradingFee', '交易费率（买卖双向）', 'number'],
    ['settlementFee', '系统交收费率（买卖双向）', 'number']
  ])
  const stockSyncFields = fields([
    ['enabled', '启用定时同步', 'boolean'],
    ['tradingIntervalSecs', '交易时段同步间隔（秒）', 'number'],
    ['offHoursIntervalSecs', '非交易时段同步间隔（秒）', 'number'],
    ['maxSyncRows', '单次最大同步条数', 'number']
  ])
  const riskFields = fields([
    ['forceCloseRatio', '强制平仓比例', 'number'],
    ['managementFeePerTenThousand', '每日持仓管理费（元/万元）', 'number'],
    ['marginCallStart', '股票下跌触发补仓（%）', 'number'],
    ['marginCallRate', '每跌1%补充当前市值比例（1%=0.01）', 'number']
  ])
  const rechargeFields = [
    ...fields([
      ['minRecharge', '最小充值金额', 'number'],
      ['quickAmounts', '快捷充值档位', 'text'],
      ['minWithdraw', '最小提现金额', 'number'],
      ['withdrawFeeRate', '提现手续费率', 'number'],
      ['minWithdrawFee', '最小提现手续费', 'number'],
      ['dailyWithdrawLimit', '每日提现次数', 'number'],
      ['withdrawStart', '提现开始时间', 'time'],
      ['withdrawEnd', '提现结束时间', 'time']
    ]),
    {
      key: 'saleFundsReleaseMode',
      label: '提现方式（卖出资金）',
      type: 'select' as const,
      hint: '仅控制A股/港股卖出净回款。随时：立即可用；工作日：下一周一至周五00:00；日历：下一市场交易日00:00（北京时间）。不改变提现申请时段，切换也适用于尚未解冻的卖出款。',
      options: [
        { value: 'anytime', label: '1. 随时提现' },
        { value: 'weekdays', label: '2. 正常工作日（周一至周五）' },
        { value: 'calendar', label: '3. 使用市场日历' }
      ]
    }
  ]
  const limitFields = fields([
    ['starBoard', '科创板买入限制', 'number'],
    ['beijingBoard', '北交所买入限制', 'number'],
    ['mainBoard', '主板买入限制', 'number'],
    ['growthBoard', '创业板买入限制', 'number'],
    ['minStarShares', '科创板最小买入股数', 'number'],
    ['stTrade', 'ST股票交易', 'boolean'],
    ['newStockTrade', '上市当日新股交易', 'boolean']
  ])
  const linkFields = fields([
    ['aQuote', 'A股行情链接', 'text'],
    ['hkQuote', '港股行情链接', 'text'],
    ['telegramToken', 'Telegram 密钥', 'text'],
    ['telegramChatId', 'Telegram 群组 ID', 'text']
  ])
  const load = async () => {
    loading.value = true
    try {
      const data = await fetchAppSystemSetting()
      Object.assign(setting, data, {
        branding: { ...defaultBranding, ...data.branding },
        hkTrade: { ...defaultHKTrade, ...data.hkTrade },
        risk: {
          ...defaultRisk,
          ...data.risk,
          managementFeePerTenThousand:
            data.risk?.managementFeePerTenThousand ??
            Number(data.trade?.managementFee ?? 0.00028) * 10000
        },
        stockSync: { ...defaultStockSync, ...data.stockSync },
        recharge: {
          ...data.recharge,
          saleFundsReleaseMode:
            data.recharge?.saleFundsReleaseMode ??
            (data.recharge?.sameDaySellWithdraw ? 'calendar' : 'anytime')
        }
      })
      snapshot.value = JSON.stringify(setting)
    } finally {
      loading.value = false
    }
  }
  const save = async () => {
    await saveAppSystemSetting(setting)
    snapshot.value = JSON.stringify(setting)
    clearLocalLogoPreview()
    editing.value = false
    ElMessage.success('系统设置已保存')
  }
  const cancel = () => {
    Object.assign(setting, JSON.parse(snapshot.value))
    clearLocalLogoPreview()
    editing.value = false
  }
  const clearLocalLogoPreview = () => {
    if (localLogoPreview.value) URL.revokeObjectURL(localLogoPreview.value)
    localLogoPreview.value = ''
  }
  const uploadLogo = async (options: UploadRequestOptions) => {
    uploading.value = true
    try {
      const result = await uploadAppBrandLogo(options.file)
      clearLocalLogoPreview()
      localLogoPreview.value = URL.createObjectURL(options.file)
      setting.branding.logo = result.logo
      ElMessage.success('Logo 上传成功，请保存设置使其生效')
      return result
    } finally {
      uploading.value = false
    }
  }
  const removeLogo = () => {
    clearLocalLogoPreview()
    setting.branding.logo = ''
  }
  onBeforeUnmount(clearLocalLogoPreview)
  onMounted(load)
</script>
<style scoped>
  .settings-page {
    height: auto;
    min-height: var(--art-full-height);
    padding: 8px 0 28px;
    overflow: visible;
  }

  .page-header {
    flex: none;
    margin-bottom: 14px;
    overflow: visible;
    border-radius: 6px;
  }

  .page-header :deep(.el-card__body) {
    min-height: 82px;
    padding: 18px 20px;
  }

  .header-content {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 46px;
  }

  .header-content h2 {
    margin: 0;
    font-size: 18px;
    line-height: 1.35;
  }

  .header-content p,
  .section-title p {
    margin: 5px 0 0;
    font-size: 12px;
    line-height: 1.5;
    color: var(--el-text-color-secondary);
  }

  .header-actions {
    display: flex;
    flex: none;
    gap: 12px;
    align-items: center;
  }

  .panel {
    border-radius: 6px;
  }

  .trade {
    margin-bottom: 14px;
  }

  .branding-panel {
    margin-bottom: 14px;
  }

  .branding-form {
    display: grid;
    grid-template-columns: 180px minmax(0, 1fr);
    gap: 30px;
    align-items: center;
    padding: 18px;
  }

  .branding-preview {
    display: flex;
    flex-direction: column;
    gap: 10px;
    align-items: center;
    padding: 18px;
    background: var(--el-fill-color-lighter);
    border-radius: 6px;
  }

  .branding-logo {
    display: grid;
    place-items: center;
    width: 76px;
    height: 76px;
    overflow: hidden;
    font-size: 12px;
    color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
    border: 1px solid var(--el-border-color-light);
    border-radius: 18px;
  }

  .branding-logo img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  .branding-fields {
    display: grid;
    gap: 18px;
  }

  .branding-fields label {
    display: grid;
    grid-template-columns: 90px minmax(0, 1fr);
    gap: 12px;
    align-items: center;
    font-size: 13px;
  }

  .branding-upload-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }

  .branding-upload-actions small {
    width: 100%;
    font-size: 11px;
    color: var(--el-text-color-secondary);
  }

  .trade-test-alert {
    margin: 0 18px 10px;
  }

  .grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
  }

  .market-tabs {
    padding: 0 18px;
  }

  .section-title {
    display: flex;
    gap: 10px;
    align-items: center;
  }

  .section-title h3 {
    margin: 0;
    font-size: 15px;
  }

  .section-mark {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    border-radius: 4px;
  }

  .blue {
    color: #409eff;
    background: #ecf5ff;
  }

  .green {
    color: #67c23a;
    background: #f0f9eb;
  }

  .red {
    color: #f56c6c;
    background: #fef0f0;
  }

  .gray {
    color: #909399;
    background: #f4f4f5;
  }

  .footer {
    position: relative;
    z-index: 1;
    display: flex;
    gap: 10px;
    justify-content: flex-end;
    padding: 14px 16px;
    margin-top: 14px;
    background: #fff;
    border: 1px solid #dcdfe6;
    border-radius: 6px;
    box-shadow: 0 2px 10px rgb(0 0 0 / 8%);
  }

  @media (width <= 900px) {
    .header-content {
      flex-direction: column;
      gap: 12px;
      align-items: flex-start;
    }

    .grid {
      grid-template-columns: 1fr;
    }

    .branding-form {
      grid-template-columns: 1fr;
    }
  }
</style>
