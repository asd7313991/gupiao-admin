<template>
  <div class="customer-page art-full-height">
    <ArtSearchBar
      v-model="filters"
      :items="searchItems"
      :show-expand="false"
      @search="search"
      @reset="reset"
    />
    <ElCard class="art-table-card">
      <ArtTableHeader :loading="loading" @refresh="load"
        ><template #left><ElButton @click="edit()">新增客户</ElButton></template></ArtTableHeader
      >
      <ElTable v-loading="loading" :data="customers" height="calc(100% - 68px)">
        <ElTableColumn type="selection" width="42" /><ElTableColumn
          prop="id"
          label="ID"
          width="60"
        />
        <ElTableColumn label="姓名/手机号" min-width="126"
          ><template #default="{ row }"
            ><CustomerIdentity
              :customer-id="row.id"
              :name="row.name"
              :phone="row.phone" /></template
        ></ElTableColumn>
        <ElTableColumn label="人民币资产" width="110"
          ><template #default="{ row }">{{
            money(row.balance + row.frozen_balance)
          }}</template></ElTableColumn
        >
        <ElTableColumn label="人民币账户" min-width="140"
          ><template #default="{ row }"
            ><b class="money">可用 {{ money(row.balance) }}</b
            ><small>冻结 {{ money(row.frozen_balance) }}</small></template
          ></ElTableColumn
        >
        <ElTableColumn label="港币账户" min-width="120"
          ><template #default="{ row }"
            ><b class="money">可用 HK$ {{ Number(row.hkd_balance).toFixed(2) }}</b
            ><small>冻结 HK$ {{ Number(row.hkd_frozen_balance).toFixed(2) }}</small></template
          ></ElTableColumn
        >
        <ElTableColumn prop="id_card" label="身份证号码" min-width="150" /><ElTableColumn
          label="总亏损"
          width="100"
          ><template #default="{ row }"
            ><span class="loss">{{ money(row.total_loss) }}</span></template
          ></ElTableColumn
        ><ElTableColumn label="总盈利" width="100"
          ><template #default="{ row }">{{ money(row.total_profit) }}</template></ElTableColumn
        >
        <ElTableColumn label="资金状态" width="84"
          ><template #default="{ row }"
            ><ElTag :type="row.fund_status === 1 ? 'success' : 'danger'">{{
              row.fund_status === 1 ? '正常' : '锁定'
            }}</ElTag></template
          ></ElTableColumn
        ><ElTableColumn label="认证状态" width="84"
          ><template #default="{ row }"
            ><ElTag :type="row.verified === 1 ? 'success' : 'danger'">{{
              row.verified === 1 ? '已认证' : '未认证'
            }}</ElTag></template
          ></ElTableColumn
        >
        <ElTableColumn label="注册信息" min-width="145"
          ><template #default="{ row }"
            ><small>注册时间: {{ time(row.created_at) }}</small
            ><small>IP: -</small></template
          ></ElTableColumn
        ><ElTableColumn label="登录信息" min-width="145"
          ><template #default="{ row }"
            ><small>最后时间: {{ time(row.updated_at) }}</small
            ><small>IP: -</small></template
          ></ElTableColumn
        >
        <ElTableColumn label="操作" width="225" fixed="right"
          ><template #default="{ row }"
            ><ElButton
              type="primary"
              link
              :disabled="row.verified === 1 || reviewOpening || reviewSubmitting"
              @click="openReview(row)"
              >{{ row.verified === 1 ? '实名认证已通过' : '手动通过实名认证' }}</ElButton
            ><ElDropdown trigger="click"
              ><ElButton text class="more">⋮</ElButton
              ><template #dropdown
                ><ElDropdownMenu
                  ><ElDropdownItem @click="details(row)">查看详情</ElDropdownItem
                  ><ElDropdownItem @click="materialCustomerId = row.id">上传认证照片</ElDropdownItem
                  ><ElDropdownItem @click="edit(row)">编辑</ElDropdownItem
                  ><ElDropdownItem
                    :disabled="row.verified === 1 || reviewOpening || reviewSubmitting"
                    @click="openReview(row)"
                    >手动通过实名认证</ElDropdownItem
                  ><ElDropdownItem @click="openDeposit(row)">手动入账</ElDropdownItem
                  ><ElDropdownItem :disabled="correctionOpening" @click="openCorrection(row)"
                    >余额修正（无客户流水）</ElDropdownItem
                  >
                  <ElDropdownItem :disabled="repairOpening" @click="openRepair(row)"
                    >修复冻结金额</ElDropdownItem
                  >
                  <ElDropdownItem @click="openPassword(row, 'login')">修改登录密码</ElDropdownItem
                  ><ElDropdownItem @click="openPassword(row, 'trade')">修改交易密码</ElDropdownItem
                  ><ElDropdownItem @click="status(row)">{{
                    row.status === 1 ? '禁用' : '启用'
                  }}</ElDropdownItem
                  ><ElDropdownItem @click="fund(row)">{{
                    row.fund_status === 1 ? '锁定资金' : '解锁资金'
                  }}</ElDropdownItem
                  ><ElDropdownItem divided class="danger" @click="remove(row)"
                    >删除</ElDropdownItem
                  ></ElDropdownMenu
                ></template
              ></ElDropdown
            ></template
          ></ElTableColumn
        >
      </ElTable>
      <div class="pager"
        ><span>共 {{ total }} 条</span
        ><ElPagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :total="total"
          layout="prev, pager, next, sizes"
          @current-change="load"
          @size-change="load"
      /></div>
    </ElCard>

    <ElDialog v-model="editorVisible" :title="current?.id ? '编辑客户' : '添加客户'" width="760px"
      ><ElForm ref="formRef" :model="form" :rules="rules" label-width="88px"
        ><ElRow :gutter="18"
          ><ElCol :span="12"
            ><ElFormItem label="手机号" prop="phone"
              ><ElInput v-model="form.phone" /></ElFormItem></ElCol
          ><ElCol :span="12"
            ><ElFormItem label="姓名" prop="name"
              ><ElInput v-model="form.name" /></ElFormItem></ElCol></ElRow
        ><ElRow :gutter="18"
          ><ElCol :span="12"
            ><ElFormItem label="密码" :prop="current?.id ? '' : 'password'"
              ><ElInput
                v-model="form.password"
                show-password
                placeholder="编辑时留空不修改" /></ElFormItem></ElCol
          ><ElCol :span="12"
            ><ElFormItem label="交易密码"
              ><ElInput v-model="form.trade_password" show-password /></ElFormItem></ElCol></ElRow
        ><ElRow :gutter="18"
          ><ElCol :span="12"
            ><ElFormItem label="身份证号" prop="id_card"
              ><ElInput v-model="form.id_card" /></ElFormItem></ElCol
          ><ElCol :span="12"
            ><ElFormItem label="银行名称"
              ><ElInput v-model="form.bank_name" /></ElFormItem></ElCol></ElRow
        ><ElFormItem label="银行卡号"><ElInput v-model="form.bank_card" /></ElFormItem
        ><ElRow :gutter="18"
          ><ElCol :span="8"
            ><ElFormItem label="余额"
              ><ElInputNumber v-model="form.balance" :min="0" /></ElFormItem></ElCol
          ><ElCol :span="8"
            ><ElFormItem label="策略金"
              ><ElInputNumber v-model="form.strategy_balance" :min="0" /></ElFormItem></ElCol
          ><ElCol :span="8"
            ><ElFormItem label="冻结金额"
              ><ElInputNumber v-model="form.frozen_balance" :min="0" /></ElFormItem></ElCol></ElRow
        ><ElRow :gutter="18"
          ><ElCol :span="12"
            ><ElFormItem label="用户分组"
              ><ElSelect v-model="form.group_name" style="width: 100%"
                ><ElOption label="内部" value="内部" /><ElOption
                  label="普通"
                  value="普通" /></ElSelect></ElFormItem></ElCol
          ><ElCol :span="12"
            ><ElFormItem label="用户状态"><ElSwitch v-model="enabled" /></ElFormItem></ElCol></ElRow
        ><ElFormItem label="银行地址"><ElInput v-model="form.bank_address" /></ElFormItem
        ><ElFormItem label="备注"
          ><ElInput v-model="form.remark" type="textarea" :rows="3" /></ElFormItem></ElForm
      ><template #footer
        ><ElButton @click="editorVisible = false">取消</ElButton
        ><ElButton type="primary" @click="save">提交</ElButton></template
      ></ElDialog
    >
    <ElDialog v-model="detailVisible" title="客户详情" width="730px"
      ><CustomerDetails v-if="detail" :detail="detail" /><template #footer
        ><ElButton v-if="detail" @click="materialCustomerId = detail.id">上传认证照片</ElButton
        ><ElButton type="primary" @click="closeDetail">关闭</ElButton></template
      ></ElDialog
    >
    <CustomerVerificationMaterials
      v-if="materialCustomerId"
      :customer-id="materialCustomerId"
      @close="materialCustomerId = 0"
      @changed="materialsChanged"
    />
    <ElDialog
      v-model="reviewVisible"
      title="手动通过实名认证"
      width="520px"
      :close-on-click-modal="!reviewSubmitting"
      :close-on-press-escape="!reviewSubmitting"
      :show-close="!reviewSubmitting"
    >
      <ElAlert
        title="后台人工通过不要求上传身份证照片、正脸照片或完成人脸采集。确认后，该客户将被标记为已认证。"
        type="warning"
        :closable="false"
        show-icon
      />
      <ElForm label-width="90px">
        <ElFormItem label="客户">
          <CustomerIdentity
            v-if="reviewTarget"
            :customer-id="reviewTarget.id"
            :name="reviewTarget.name"
            :phone="reviewTarget.phone"
          />
        </ElFormItem>
        <ElFormItem label="身份证号">{{ reviewTarget?.id_card || '未填写' }}</ElFormItem>
        <ElFormItem label="已有材料">
          <ElButton
            link
            type="primary"
            :disabled="reviewSubmitting"
            @click="reviewTarget && details(reviewTarget)"
            >查看已上传材料（非必需）</ElButton
          >
        </ElFormItem>
        <ElFormItem label="审核备注">
          <ElInput v-model="reviewRemark" type="textarea" :rows="3" :disabled="reviewSubmitting" />
        </ElFormItem>
        <ElFormItem>
          <ElCheckbox v-model="reviewConfirmed" :disabled="reviewSubmitting"
            >确认由后台人工通过该客户的实名认证</ElCheckbox
          >
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton :disabled="reviewSubmitting" @click="reviewVisible = false">取消</ElButton>
        <ElButton
          type="primary"
          :loading="reviewSubmitting"
          :disabled="!reviewConfirmed || reviewSubmitting"
          @click="submitReview"
          >确认通过</ElButton
        >
      </template>
    </ElDialog>
    <ElDialog v-model="depositVisible" title="手动入账" width="600px"
      ><ElForm label-width="100px"
        ><ElFormItem label="客户姓名"
          ><CustomerIdentity
            v-if="depositing"
            :customer-id="depositing.id"
            :name="depositing.name"
            :phone="depositing.phone" /></ElFormItem
        ><ElFormItem label="手机号"
          ><ElInput :model-value="depositing?.phone" disabled /></ElFormItem
        ><ElFormItem label="当前余额"
          ><ElInput
            :model-value="
              deposit.currency === 'HKD'
                ? `HK$ ${Number(depositing?.hkd_balance || 0).toFixed(2)}`
                : money(depositing?.balance || 0)
            "
            disabled /></ElFormItem
        ><ElFormItem label="入账币种"
          ><ElRadioGroup v-model="deposit.currency"
            ><ElRadio value="CNY">人民币 (CNY)</ElRadio
            ><ElRadio value="HKD">港币 (HKD)</ElRadio></ElRadioGroup
          ></ElFormItem
        ><ElFormItem label="入账金额" required
          ><ElInputNumber v-model="deposit.amount" :precision="2" style="width: 100%" /></ElFormItem
        ><ElFormItem label="备注"><ElInput v-model="deposit.remark" /></ElFormItem></ElForm
      ><template #footer
        ><ElButton @click="depositVisible = false">取消</ElButton
        ><ElButton type="primary" @click="submitDeposit">确定入账</ElButton></template
      ></ElDialog
    >
    <ElDialog
      v-model="correctionVisible"
      title="余额修正（无客户流水）"
      width="600px"
      :close-on-click-modal="!correctionSubmitting"
      :close-on-press-escape="!correctionSubmitting"
      :show-close="!correctionSubmitting"
    >
      <ElAlert
        title="仅用于核账纠错：直接增减可用余额，不生成客户资金流水或成交记录，不发送客户通知。后台保留操作人、原因及修正前后金额的审计记录。"
        type="warning"
        :closable="false"
        show-icon
      />
      <ElForm label-width="100px" :disabled="correctionSubmitting">
        <ElFormItem label="客户">
          <CustomerIdentity
            v-if="correctionTarget"
            :customer-id="correctionTarget.id"
            :name="correctionTarget.name"
            :phone="correctionTarget.phone"
          />
        </ElFormItem>
        <ElFormItem label="币种">
          <ElRadioGroup v-model="correction.currency">
            <ElRadio value="CNY">人民币 (CNY)</ElRadio>
            <ElRadio value="HKD">港币 (HKD)</ElRadio>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem label="当前可用余额">{{ correctionBalance.toFixed(2) }}</ElFormItem>
        <ElFormItem label="修正方向">
          <ElRadioGroup v-model="correction.direction">
            <ElRadio value="increase">增加余额</ElRadio>
            <ElRadio value="decrease">减少余额</ElRadio>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem label="修正金额" required>
          <ElInputNumber
            v-model="correction.amount"
            :min="0.01"
            :precision="2"
            :step="1"
            style="width: 100%"
          />
        </ElFormItem>
        <ElFormItem label="预计余额">
          {{ correctionPreview.toFixed(2) }}（以提交时实时余额为准，不能扣成负数）
        </ElFormItem>
        <ElFormItem label="修正原因" required>
          <ElInput
            v-model="correction.reason"
            type="textarea"
            :rows="3"
            maxlength="500"
            show-word-limit
            placeholder="填写核账依据，仅保留在后台审计中"
          />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton :disabled="correctionSubmitting" @click="correctionVisible = false"
          >取消</ElButton
        >
        <ElButton type="primary" :loading="correctionSubmitting" @click="submitCorrection"
          >确认修正</ElButton
        >
      </template>
    </ElDialog>
    <ElDialog
      v-model="repairVisible"
      title="修复冻结金额"
      width="560px"
      :close-on-click-modal="!repairSubmitting"
      :close-on-press-escape="!repairSubmitting"
      :show-close="!repairSubmitting"
    >
      <ElAlert
        title="按币种检查待成交挂单、待审核提现和未解冻的卖出待交收记录（包括已软删除记录）。均不存在时，才释放全部冻结金额至可用余额，总资产不变。只保留后台审计，不产生客户流水或通知。"
        type="warning"
        :closable="false"
        show-icon
      />
      <ElForm label-width="120px" :disabled="repairSubmitting">
        <ElFormItem label="客户">
          <CustomerIdentity
            v-if="repairTarget"
            :customer-id="repairTarget.id"
            :name="repairTarget.name"
            :phone="repairTarget.phone"
          />
        </ElFormItem>
        <ElFormItem label="币种">
          <ElRadioGroup v-model="repair.currency">
            <ElRadio value="CNY">人民币 (CNY)</ElRadio>
            <ElRadio value="HKD">港币 (HKD)</ElRadio>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem label="当前可用余额">{{ repairBalance.toFixed(2) }}</ElFormItem>
        <ElFormItem label="当前冻结金额">{{ repairFrozen.toFixed(2) }}</ElFormItem>
        <ElFormItem label="释放后预计余额">
          {{ (repairBalance + repairFrozen).toFixed(2) }}（以提交时实时数据为准）
        </ElFormItem>
        <ElFormItem label="修复原因" required>
          <ElInput
            v-model="repair.reason"
            type="textarea"
            :rows="3"
            maxlength="500"
            show-word-limit
            placeholder="填写核账依据，仅保留在后台审计中"
          />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton :disabled="repairSubmitting" @click="repairVisible = false">取消</ElButton>
        <ElButton
          type="primary"
          :loading="repairSubmitting"
          :disabled="!Number.isFinite(repairFrozen) || repairFrozen <= 0"
          @click="submitRepair"
          >检查并释放冻结金额</ElButton
        >
      </template>
    </ElDialog>
    <ElDialog
      v-model="passwordVisible"
      :title="passwordType === 'login' ? '修改登录密码' : '修改交易密码'"
      width="450px"
      ><ElForm label-width="90px"
        ><ElFormItem label="客户"
          ><CustomerIdentity
            v-if="passwordCustomer"
            :customer-id="passwordCustomer.id"
            :name="passwordCustomer.name"
            :phone="passwordCustomer.phone" /></ElFormItem
        ><ElFormItem label="新密码" required
          ><ElInput
            v-model="passwordForm.value"
            type="password"
            show-password
            placeholder="至少 6 位" /></ElFormItem
        ><ElFormItem label="确认密码" required
          ><ElInput
            v-model="passwordForm.confirm"
            type="password"
            show-password /></ElFormItem></ElForm
      ><template #footer
        ><ElButton @click="passwordVisible = false">取消</ElButton
        ><ElButton type="primary" @click="submitPassword">确定</ElButton></template
      ></ElDialog
    >
  </div>
</template>

<script setup lang="ts">
  import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
  import CustomerDetails from '@/components/business/CustomerDetails.vue'
  import CustomerIdentity from '@/components/business/CustomerIdentity.vue'
  import CustomerVerificationMaterials from '@/components/business/CustomerVerificationMaterials.vue'
  import {
    createCustomer,
    correctCustomerBalance,
    deleteCustomer,
    depositCustomer,
    fetchCustomerDetail,
    fetchCustomers,
    repairCustomerFrozenBalance,
    reviewCustomerVerification,
    updateCustomer,
    updateCustomerFundStatus,
    updateCustomerPassword,
    updateCustomerStatus,
    type Customer
  } from '@/api/system-manage'
  defineOptions({ name: 'CustomerList' })
  const materialCustomerId = ref(0)
  const materialsChanged = async () => {
    if (detailVisible.value && detail.value?.id === materialCustomerId.value) {
      detail.value = await fetchCustomerDetail(materialCustomerId.value)
    }
    await load()
  }
  const loading = ref(false),
    customers = ref<Customer[]>([]),
    total = ref(0),
    page = ref(1),
    pageSize = ref(20)
  const filters = reactive({
    phone: '',
    idCard: '',
    name: '',
    group: '',
    status: undefined as number | undefined
  })
  const searchItems = [
    { label: '手机号', key: 'phone', type: 'input', props: { placeholder: '支持输入部分手机号' } },
    {
      label: '身份证号',
      key: 'idCard',
      type: 'input',
      props: { placeholder: '支持输入部分身份证号' }
    },
    { label: '姓名', key: 'name', type: 'input', props: { placeholder: '支持输入部分姓名' } },
    {
      label: '用户分组',
      key: 'group',
      type: 'select',
      props: {
        placeholder: '请选择分组',
        options: [
          { label: '内部', value: '内部' },
          { label: '普通', value: '普通' }
        ]
      }
    },
    {
      label: '状态',
      key: 'status',
      type: 'select',
      props: {
        placeholder: '请选择状态',
        options: [
          { label: '正常', value: 1 },
          { label: '禁用', value: 2 }
        ]
      }
    }
  ]
  const load = async () => {
    loading.value = true
    try {
      const result = await fetchCustomers({
        page: page.value,
        pageSize: pageSize.value,
        ...filters
      })
      customers.value = result.records
      total.value = result.total
    } finally {
      loading.value = false
    }
  }
  const search = () => {
    page.value = 1
    load()
  }
  const reset = () => {
    Object.assign(filters, { phone: '', idCard: '', name: '', group: '', status: undefined })
    page.value = 1
    load()
  }
  const money = (value: number) =>
    `¥${Number(value || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  const time = (value: string | number) =>
    value
      ? new Date(typeof value === 'number' ? value * 1000 : value).toLocaleString('zh-CN', {
          hour12: false
        })
      : '-'
  const empty = () => ({
    phone: '',
    name: '',
    id_card: '',
    password: '',
    trade_password: '',
    bank_name: '',
    bank_card: '',
    bank_address: '',
    group_name: '内部',
    balance: 0,
    strategy_balance: 0,
    frozen_balance: 0,
    status: 1,
    fund_status: 1,
    remark: ''
  })
  const editorVisible = ref(false),
    current = ref<Customer | null>(null),
    form = reactive(empty()),
    enabled = ref(true),
    formRef = ref<FormInstance>()
  const rules: FormRules = {
    phone: [{ required: true, message: '请输入手机号', trigger: 'blur' }],
    name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
    id_card: [{ required: true, message: '请输入身份证号', trigger: 'blur' }],
    password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
  }
  const edit = (row?: Customer) => {
    current.value = row || null
    Object.assign(form, row ? { ...empty(), ...row } : empty())
    enabled.value = (row?.status ?? 1) === 1
    editorVisible.value = true
  }
  const save = async () => {
    await formRef.value?.validate()
    const data = { ...form, status: enabled.value ? 1 : 2, fund_status: form.fund_status || 1 }
    if (current.value) await updateCustomer({ ...data, id: current.value.id })
    else await createCustomer(data)
    ElMessage.success('保存成功')
    editorVisible.value = false
    load()
  }
  const detailVisible = ref(false),
    detail = ref<Customer | null>(null)
  const closeDetail = () => {
    detailVisible.value = false
  }
  const details = async (row: Customer) => {
    const customer = await fetchCustomerDetail(row.id)
    detail.value = customer
    detailVisible.value = true
  }
  const reviewVisible = ref(false),
    reviewOpening = ref(false),
    reviewSubmitting = ref(false),
    reviewTarget = ref<Customer | null>(null),
    reviewRemark = ref(''),
    reviewConfirmed = ref(false)
  const openReview = async (row: Customer) => {
    if (reviewOpening.value || reviewSubmitting.value) return
    reviewOpening.value = true
    try {
      const customer = await fetchCustomerDetail(row.id)
      if (customer.verified === 1) {
        ElMessage.warning('该客户的实名认证已通过')
        await load()
        return
      }
      reviewTarget.value = customer
      reviewRemark.value = ''
      reviewConfirmed.value = false
      reviewVisible.value = true
    } finally {
      reviewOpening.value = false
    }
  }
  const submitReview = async () => {
    if (reviewSubmitting.value) return
    if (!reviewTarget.value || !reviewConfirmed.value)
      return ElMessage.warning('请勾选确认人工通过该客户的实名认证')
    reviewSubmitting.value = true
    try {
      await reviewCustomerVerification({
        id: reviewTarget.value.id,
        verified: 1,
        remark: reviewRemark.value.trim()
      })
      if (detail.value?.id === reviewTarget.value.id) {
        detail.value.verified = 1
        detail.value.verification_remark = reviewRemark.value.trim()
      }
      ElMessage.success('实名认证已手动审核通过')
      reviewVisible.value = false
      await load()
    } finally {
      reviewSubmitting.value = false
    }
  }
  const depositVisible = ref(false),
    depositing = ref<Customer | null>(null),
    deposit = reactive({ currency: 'CNY', amount: 0, remark: '' })
  const openDeposit = (row: Customer) => {
    depositing.value = row
    Object.assign(deposit, { currency: 'CNY', amount: 0, remark: '' })
    depositVisible.value = true
  }
  const submitDeposit = async () => {
    if (!depositing.value || !deposit.amount) return ElMessage.warning('请输入入账金额')
    await depositCustomer({ id: depositing.value.id, ...deposit })
    ElMessage.success('入账成功')
    depositVisible.value = false
    load()
  }
  const correctionVisible = ref(false)
  const correctionOpening = ref(false)
  const correctionSubmitting = ref(false)
  const correctionTarget = ref<Customer | null>(null)
  const correction = reactive<{
    currency: 'CNY' | 'HKD'
    direction: 'increase' | 'decrease'
    amount: number
    reason: string
  }>({ currency: 'CNY', direction: 'increase', amount: 0, reason: '' })
  const correctionRequest = ref<{ fingerprint: string; requestId: string } | null>(null)
  const correctionBalance = computed(() =>
    correction.currency === 'HKD'
      ? (correctionTarget.value?.hkd_balance ?? 0)
      : (correctionTarget.value?.balance ?? 0)
  )
  const correctionPreview = computed(
    () =>
      Math.round(
        (correctionBalance.value +
          (correction.direction === 'increase' ? 1 : -1) * (correction.amount || 0)) *
          100
      ) / 100
  )
  const openCorrection = async (row: Customer) => {
    if (correctionOpening.value || correctionSubmitting.value) return
    correctionOpening.value = true
    try {
      correctionTarget.value = await fetchCustomerDetail(row.id)
      Object.assign(correction, { currency: 'CNY', direction: 'increase', amount: 0, reason: '' })
      correctionRequest.value = null
      correctionVisible.value = true
    } finally {
      correctionOpening.value = false
    }
  }
  const submitCorrection = async () => {
    if (correctionSubmitting.value || !correctionTarget.value) return
    const cents = correction.amount * 100
    if (
      !Number.isSafeInteger(Math.round(cents)) ||
      Math.abs(cents - Math.round(cents)) > 0.000001 ||
      cents <= 0
    )
      return ElMessage.warning('请输入有效正数金额，最多两位小数')
    if (!correction.reason.trim()) return ElMessage.warning('请填写修正原因')
    const data = {
      id: correctionTarget.value.id,
      currency: correction.currency,
      amount: ((correction.direction === 'increase' ? 1 : -1) * Math.round(cents)) / 100,
      reason: correction.reason.trim()
    }
    const fingerprint = JSON.stringify(data)
    if (correctionRequest.value?.fingerprint !== fingerprint)
      correctionRequest.value = { fingerprint, requestId: crypto.randomUUID() }
    const requestId = correctionRequest.value.requestId
    correctionSubmitting.value = true
    try {
      await ElMessageBox.confirm(
        `确认对 ${correctionTarget.value.name || '未填写姓名'}（${data.id}）的 ${data.currency} 可用余额${data.amount > 0 ? '增加' : '减少'} ${Math.abs(data.amount).toFixed(2)}？不会产生客户资金流水或通知，但会保留后台审计。`,
        '确认余额修正',
        { type: 'warning', confirmButtonText: '确认执行', cancelButtonText: '取消' }
      )
      const result = await correctCustomerBalance({ ...data, request_id: requestId })
      ElMessage.success(
        `余额已修正：${result.currency} ${result.balance_before.toFixed(2)} → ${result.balance_after.toFixed(2)}`
      )
      correctionVisible.value = false
      await load()
    } finally {
      correctionSubmitting.value = false
    }
  }
  const repairVisible = ref(false)
  const repairOpening = ref(false)
  const repairSubmitting = ref(false)
  const repairTarget = ref<Customer | null>(null)
  const repair = reactive<{ currency: 'CNY' | 'HKD'; reason: string }>({
    currency: 'CNY',
    reason: ''
  })
  const repairRequest = ref<{ fingerprint: string; requestId: string } | null>(null)
  const repairBalance = computed(() =>
    repair.currency === 'HKD'
      ? (repairTarget.value?.hkd_balance ?? 0)
      : (repairTarget.value?.balance ?? 0)
  )
  const repairFrozen = computed(() =>
    repair.currency === 'HKD'
      ? (repairTarget.value?.hkd_frozen_balance ?? 0)
      : (repairTarget.value?.frozen_balance ?? 0)
  )
  const openRepair = async (row: Customer) => {
    if (repairOpening.value || repairSubmitting.value) return
    repairOpening.value = true
    try {
      repairTarget.value = await fetchCustomerDetail(row.id)
      Object.assign(repair, { currency: 'CNY', reason: '' })
      repairRequest.value = null
      repairVisible.value = true
    } finally {
      repairOpening.value = false
    }
  }
  const submitRepair = async () => {
    if (repairSubmitting.value || !repairTarget.value) return
    if (!repair.reason.trim()) return ElMessage.warning('请填写修复原因')
    if (!Number.isFinite(repairFrozen.value) || repairFrozen.value <= 0)
      return ElMessage.warning('该币种没有有效的可释放冻结金额，请刷新核对')
    const data = {
      id: repairTarget.value.id,
      currency: repair.currency,
      reason: repair.reason.trim()
    }
    const fingerprint = JSON.stringify(data)
    if (repairRequest.value?.fingerprint !== fingerprint)
      repairRequest.value = { fingerprint, requestId: crypto.randomUUID() }
    const requestId = repairRequest.value.requestId
    repairSubmitting.value = true
    try {
      await ElMessageBox.confirm(
        `确认检查 ${repairTarget.value.name || '未填写姓名'}（${data.id}）的 ${data.currency} 冻结金额？仅在该币种没有待成交挂单、待审核提现和未解冻卖出待交收记录时释放全部冻结资金。预计释放 ${repairFrozen.value.toFixed(2)}，最终以实时数据为准。`,
        '确认修复冻结金额',
        { type: 'warning', confirmButtonText: '检查并释放', cancelButtonText: '取消' }
      )
      const result = await repairCustomerFrozenBalance({ ...data, request_id: requestId })
      ElMessage.success(
        `已释放 ${result.currency} ${result.amount.toFixed(2)}，可用余额 ${result.balance_after.toFixed(2)}`
      )
      repairVisible.value = false
      await load()
    } finally {
      repairSubmitting.value = false
    }
  }
  const passwordVisible = ref(false),
    passwordCustomer = ref<Customer | null>(null),
    passwordType = ref<'login' | 'trade'>('login'),
    passwordForm = reactive({ value: '', confirm: '' })
  const openPassword = (row: Customer, type: 'login' | 'trade') => {
    passwordCustomer.value = row
    passwordType.value = type
    Object.assign(passwordForm, { value: '', confirm: '' })
    passwordVisible.value = true
  }
  const submitPassword = async () => {
    if (!passwordCustomer.value) return
    if (passwordForm.value.length < 6) return ElMessage.warning('密码至少 6 位')
    if (passwordForm.value !== passwordForm.confirm)
      return ElMessage.warning('两次输入的密码不一致')
    await updateCustomerPassword({
      id: passwordCustomer.value.id,
      password: passwordForm.value,
      type: passwordType.value
    })
    ElMessage.success('密码已修改')
    passwordVisible.value = false
  }
  const status = async (row: Customer) => {
    await updateCustomerStatus(row.id, row.status === 1 ? 2 : 1)
    ElMessage.success('状态已更新')
    load()
  }
  const fund = async (row: Customer) => {
    await updateCustomerFundStatus(row.id, row.fund_status === 1 ? 2 : 1)
    ElMessage.success('资金状态已更新')
    load()
  }
  const remove = async (row: Customer) => {
    await ElMessageBox.confirm(
      `确定删除客户「${row.name}（${row.id}）」吗？删除后账号无法登录，资料保留，可在“已删除账号”列表恢复。`,
      '删除客户',
      { type: 'warning' }
    )
    await deleteCustomer(row.id)
    ElMessage.success('已移入“已删除账号”列表')
    load()
  }
  onMounted(load)
  let activated = false
  onActivated(() => {
    if (activated) void load()
    activated = true
  })
</script>

<style scoped lang="scss">
  .customer-page {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .art-table-card {
    flex: 1;
    min-height: 0;
  }

  :deep(.el-table .cell) {
    font-size: 12px;
  }

  small {
    display: block;
    line-height: 1.7;
    color: var(--el-text-color-secondary);
  }

  .name {
    display: block;
    color: var(--el-color-danger);
  }

  .money {
    color: var(--el-color-success);
  }

  .loss,
  .danger {
    color: var(--el-color-danger);
  }

  .more {
    font-size: 22px;
    line-height: 1;
  }

  .pager {
    display: flex;
    gap: 16px;
    align-items: center;
    justify-content: flex-end;
    padding-top: 14px;
    color: var(--el-text-color-secondary);
  }

  :deep(.el-input-number) {
    width: 100%;
  }
</style>
