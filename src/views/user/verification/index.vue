<template>
  <div class="page art-full-height">
    <ArtSearchBar
      v-model="filters"
      :items="searchItems"
      :show-expand="false"
      @search="load"
      @reset="reset"
    />
    <ElCard class="art-table-card">
      <ArtTableHeader :loading="loading" @refresh="load"
        ><template #left
          ><ElButton :disabled="!selected.length" @click="batchReview">批量通过</ElButton
          ><ElButton :disabled="!selected.length" @click="batchStatus(2)">批量禁用</ElButton
          ><ElButton :disabled="!selected.length" @click="batchStatus(1)"
            >批量启用</ElButton
          ></template
        ></ArtTableHeader
      >
      <ElTable
        ref="tableRef"
        v-loading="loading"
        :data="rows"
        @selection-change="selected = $event"
      >
        <ElTableColumn type="selection" width="48" />
        <ElTableColumn type="index" label="序号" width="60" />
        <ElTableColumn label="姓名/手机号" min-width="160">
          <template #default="{ row }">
            <CustomerIdentity :customer-id="row.id" :name="row.name" :phone="row.phone" />
          </template>
        </ElTableColumn>
        <ElTableColumn prop="id_card" label="身份证号" min-width="180" />
        <ElTableColumn label="身份证正面" width="130"
          ><template #default="{ row }"
            ><ElImage
              v-if="row.id_card_front"
              :src="row.id_card_front"
              fit="cover"
              class="credential"
              @click="view(row)"
            /><span v-else>未上传</span></template
          ></ElTableColumn
        >
        <ElTableColumn label="身份证背面" width="130"
          ><template #default="{ row }"
            ><ElImage
              v-if="row.id_card_back"
              :src="row.id_card_back"
              fit="cover"
              class="credential"
              @click="view(row)"
            /><span v-else>未上传</span></template
          ></ElTableColumn
        >
        <ElTableColumn label="正脸照片" width="130"
          ><template #default="{ row }"
            ><ElImage
              v-if="row.verification_face"
              :src="row.verification_face"
              fit="contain"
              class="credential"
              @click="view(row)"
            />
            <span v-else>未采集</span></template
          ></ElTableColumn
        >
        <ElTableColumn label="认证状态" width="100"
          ><template #default="{ row }"
            ><ElTag :type="verificationType(row.verified)">{{
              verificationText(row.verified)
            }}</ElTag></template
          ></ElTableColumn
        >
        <ElTableColumn label="账户状态" width="100"
          ><template #default="{ row }"
            ><ElTag :type="row.status === 1 ? 'success' : 'danger'">{{
              row.status === 1 ? '正常' : '禁用'
            }}</ElTag></template
          ></ElTableColumn
        >
        <ElTableColumn prop="updated_at" label="更新时间" min-width="170" />
        <ElTableColumn label="操作" width="180" fixed="right"
          ><template #default="{ row }"
            ><ElButton
              type="primary"
              link
              :disabled="row.verified === 1 || reviewSubmitting"
              @click="review(row, 1)"
              >人工通过</ElButton
            ><ElDropdown trigger="click"
              ><ElButton text class="more">⋮</ElButton
              ><template #dropdown
                ><ElDropdownMenu
                  ><ElDropdownItem @click="view(row)">查看详情</ElDropdownItem
                  ><ElDropdownItem @click="materialCustomerId = row.id">上传认证照片</ElDropdownItem
                  ><ElDropdownItem :disabled="row.verified === 1" @click="review(row, 1)"
                    >人工通过</ElDropdownItem
                  ><ElDropdownItem :disabled="row.verified === 3" @click="review(row, 3)"
                    >驳回认证</ElDropdownItem
                  ><ElDropdownItem divided class="danger" @click="toggleStatus(row)">{{
                    row.status === 1 ? '禁用账户' : '启用账户'
                  }}</ElDropdownItem></ElDropdownMenu
                ></template
              ></ElDropdown
            ></template
          ></ElTableColumn
        >
      </ElTable>
    </ElCard>

    <ElDialog v-model="detailVisible" title="实名认证详情" width="720px"
      ><ElAlert
        title="本地检测仅辅助采集，不代表活体或人证比对通过。请人工对照身份证、姓名号码和正脸照片。"
        type="warning"
        :closable="false"
        show-icon
      />
      <ElDescriptions v-if="detail" :column="2" border
        ><ElDescriptionsItem label="客户" :span="2">
          <CustomerIdentity
            :customer-id="detail.id"
            :name="detail.name"
            :phone="detail.phone"
          /> </ElDescriptionsItem
        ><ElDescriptionsItem label="身份证号">{{ detail.id_card }}</ElDescriptionsItem
        ><ElDescriptionsItem label="认证状态"
          ><ElTag :type="verificationType(detail.verified)">{{
            verificationText(detail.verified)
          }}</ElTag></ElDescriptionsItem
        ><ElDescriptionsItem label="账户状态"
          ><ElTag :type="detail.status === 1 ? 'success' : 'danger'">{{
            detail.status === 1 ? '正常' : '禁用'
          }}</ElTag></ElDescriptionsItem
        ><ElDescriptionsItem label="审核备注" :span="2">{{
          detail.verification_remark || '无'
        }}</ElDescriptionsItem
        ><ElDescriptionsItem label="身份证正面"
          ><ElImage
            v-if="detail.id_card_front"
            :src="detail.id_card_front"
            class="large-image"
          /><span v-else>未上传</span></ElDescriptionsItem
        ><ElDescriptionsItem label="身份证背面"
          ><ElImage
            v-if="detail.id_card_back"
            :src="detail.id_card_back"
            class="large-image"
          /><span v-else>未上传</span></ElDescriptionsItem
        ><ElDescriptionsItem label="正脸照片" :span="2"
          ><ElImage
            v-if="detail.verification_face"
            :src="detail.verification_face"
            class="large-image face-image"
            fit="contain"
          />
          <span v-else>未采集；新提交或重新审核前请客户补拍</span>
          <p v-if="detail.verification_face_at"
            >照片接收时间：{{ new Date(detail.verification_face_at * 1000).toLocaleString() }}</p
          >
        </ElDescriptionsItem></ElDescriptions
      ><template #footer
        ><ElButton v-if="detail" @click="materialCustomerId = detail.id">上传认证照片</ElButton
        ><ElButton type="primary" @click="closeDetail">返回列表</ElButton></template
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
      :title="reviewState === 1 ? '人工审核通过' : '驳回实名认证'"
      width="460px"
      :close-on-click-modal="!reviewSubmitting"
      :close-on-press-escape="!reviewSubmitting"
      :show-close="!reviewSubmitting"
      ><ElAlert
        v-if="reviewState === 1"
        title="后台人工通过不要求上传身份证照片、正脸照片或完成人脸采集。确认后，该客户将被标记为已认证。"
        type="warning"
        :closable="false"
      />
      <ElForm label-width="90px"
        ><ElFormItem label="客户">
          <CustomerIdentity
            v-if="reviewTarget"
            :customer-id="reviewTarget.id"
            :name="reviewTarget.name"
            :phone="reviewTarget.phone"
          /> </ElFormItem
        ><ElFormItem label="审核结果"
          ><ElTag :type="reviewState === 1 ? 'success' : 'danger'">{{
            reviewState === 1 ? '通过' : '驳回'
          }}</ElTag></ElFormItem
        ><ElFormItem label="审核备注" :required="reviewState === 3"
          ><ElInput
            v-model="reviewRemark"
            :disabled="reviewSubmitting"
            type="textarea"
            :rows="3"
            :placeholder="
              reviewState === 3 ? '请填写驳回原因' : '可填写审核备注'
            " /></ElFormItem></ElForm
      ><template #footer
        ><ElButton :disabled="reviewSubmitting" @click="reviewVisible = false">取消</ElButton
        ><ElButton type="primary" :loading="reviewSubmitting" @click="submitReview"
          >确认审核</ElButton
        ></template
      ></ElDialog
    >
  </div>
</template>

<script setup lang="ts">
  import CustomerIdentity from '@/components/business/CustomerIdentity.vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import CustomerVerificationMaterials from '@/components/business/CustomerVerificationMaterials.vue'
  import {
    batchReviewCustomerVerification,
    batchUpdateCustomerStatus,
    fetchCustomerDetail,
    fetchCustomers,
    reviewCustomerVerification,
    updateCustomerStatus,
    type Customer
  } from '@/api/system-manage'
  defineOptions({ name: 'UserVerification' })
  const materialCustomerId = ref(0)
  const materialsChanged = async () => {
    if (detailVisible.value && detail.value?.id === materialCustomerId.value) {
      detail.value = await fetchCustomerDetail(materialCustomerId.value)
    }
    await load()
  }
  const loading = ref(false),
    rows = ref<Customer[]>([]),
    selected = ref<Customer[]>([]),
    tableRef = ref(),
    filters = reactive({ phone: '', name: '', idCard: '' })
  const searchItems = [
    { label: '手机号', key: 'phone', type: 'input', props: { placeholder: '请输入手机号' } },
    { label: '姓名', key: 'name', type: 'input', props: { placeholder: '请输入姓名' } },
    { label: '身份证号', key: 'idCard', type: 'input', props: { placeholder: '请输入身份证号' } }
  ]
  const load = async () => {
    loading.value = true
    try {
      const data = await fetchCustomers({ page: 1, pageSize: 100, ...filters })
      rows.value = data.records
      selected.value = []
      nextTick(() => tableRef.value?.clearSelection())
    } finally {
      loading.value = false
    }
  }
  const reset = () => {
    Object.assign(filters, { phone: '', name: '', idCard: '' })
    load()
  }
  const verificationText = (status: number) =>
    status === 1 ? '已审核' : status === 4 ? '待审核' : status === 3 ? '已驳回' : '未认证'
  const verificationType = (status: number) =>
    status === 1 ? 'success' : status === 4 ? 'warning' : status === 3 ? 'danger' : 'info'
  const detailVisible = ref(false),
    detail = ref<Customer | null>(null)
  const view = async (row: Customer) => {
    const customer = await fetchCustomerDetail(row.id)
    detail.value = customer
    detailVisible.value = true
  }
  const closeDetail = () => {
    detailVisible.value = false
  }
  const reviewVisible = ref(false),
    reviewSubmitting = ref(false),
    reviewState = ref(1),
    reviewTarget = ref<Customer | null>(null),
    reviewRemark = ref('')
  const review = (row: Customer, state: number) => {
    if (reviewSubmitting.value) return
    reviewTarget.value = row
    reviewState.value = state
    reviewRemark.value = ''
    reviewVisible.value = true
  }
  const submitReview = async () => {
    if (reviewSubmitting.value) return
    if (!reviewTarget.value) return
    if (reviewState.value === 3 && !reviewRemark.value.trim())
      return ElMessage.warning('请填写驳回原因')
    reviewSubmitting.value = true
    try {
      await reviewCustomerVerification({
        id: reviewTarget.value.id,
        verified: reviewState.value,
        remark: reviewRemark.value.trim()
      })
      ElMessage.success('审核结果已保存')
      reviewVisible.value = false
      await load()
    } finally {
      reviewSubmitting.value = false
    }
  }
  const toggleStatus = async (row: Customer) => {
    const next = row.status === 1 ? 2 : 1
    await ElMessageBox.confirm(
      `确定${next === 2 ? '禁用' : '启用'}客户「${row.name}」吗？`,
      '账户状态',
      { type: 'warning' }
    )
    await updateCustomerStatus(row.id, next)
    ElMessage.success('账户状态已更新')
    load()
  }
  const batchReview = async () => {
    const ids = selected.value.map((item) => item.id)
    await ElMessageBox.confirm(
      `确定由后台人工通过所选 ${ids.length} 位客户的实名认证吗？此操作不要求上传身份证照片、正脸照片或完成人脸采集。`,
      '批量审核',
      {
        type: 'warning'
      }
    )
    await batchReviewCustomerVerification(ids)
    ElMessage.success('批量审核已完成')
    load()
  }
  const batchStatus = async (status: number) => {
    const ids = selected.value.map((item) => item.id)
    await ElMessageBox.confirm(
      `确定批量${status === 2 ? '禁用' : '启用'} ${ids.length} 位客户吗？`,
      '批量账户操作',
      { type: 'warning' }
    )
    await batchUpdateCustomerStatus(ids, status)
    ElMessage.success('批量账户状态已更新')
    load()
  }
  onMounted(load)
</script>

<style scoped>
  .page {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .art-table-card {
    flex: 1;
  }

  .credential {
    width: 104px;
    height: 70px;
    cursor: pointer;
    object-fit: cover;
    opacity: 1;
  }

  .large-image {
    display: block;
    width: 280px;
    max-width: 100%;
    height: 186px;
    object-fit: cover;
    background: #fff;
    opacity: 1;
  }

  .face-image {
    height: 280px;
    object-fit: contain;
  }

  .more {
    font-size: 22px;
  }

  .danger {
    color: var(--el-color-danger);
  }
</style>
