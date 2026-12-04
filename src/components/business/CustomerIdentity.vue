<template>
  <span class="customer-identity">
    <ElButton link type="primary" :loading="opening" :disabled="!customerId" @click="open">
      {{ name || '未填写姓名' }}（{{ customerId || '未关联' }}）
    </ElButton>
    <small v-if="phone">{{ phone }}</small>
  </span>
  <ElDialog
    v-model="visible"
    title="客户详情"
    width="min(730px, calc(100% - 24px))"
    append-to-body
    destroy-on-close
    @closed="detail = null"
  >
    <CustomerDetails v-if="detail" :detail="detail" />
    <template #footer><ElButton type="primary" @click="visible = false">关闭</ElButton></template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { fetchCustomerDetail, type Customer } from '@/api/system-manage'
  import CustomerDetails from './CustomerDetails.vue'

  const props = defineProps<{ customerId: number; name?: string; phone?: string }>()
  const opening = ref(false)
  const visible = ref(false)
  const detail = ref<Customer | null>(null)

  watch(
    () => props.customerId,
    () => {
      visible.value = false
      detail.value = null
    }
  )

  const open = async () => {
    if (opening.value || !props.customerId) return
    const customerId = props.customerId
    opening.value = true
    detail.value = null
    try {
      const customer = await fetchCustomerDetail(customerId)
      if (props.customerId !== customerId) return
      detail.value = customer
      visible.value = true
    } finally {
      opening.value = false
    }
  }
</script>

<style scoped>
  .customer-identity {
    display: inline-flex;
    flex-direction: column;
    align-items: flex-start;
    max-width: 100%;
    vertical-align: middle;
  }

  small {
    display: block;
    font-size: 12px;
    line-height: 1.7;
    color: var(--el-text-color-secondary);
  }
</style>
