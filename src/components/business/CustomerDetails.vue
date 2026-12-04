<template>
  <ElDescriptions :column="2" border>
    <ElDescriptionsItem label="用户ID">{{ detail.id }}</ElDescriptionsItem>
    <ElDescriptionsItem label="手机号">{{ detail.phone }}</ElDescriptionsItem>
    <ElDescriptionsItem label="姓名">{{ detail.name }}</ElDescriptionsItem>
    <ElDescriptionsItem label="身份证号">{{ detail.id_card }}</ElDescriptionsItem>
    <ElDescriptionsItem label="人民币余额">
      <b class="money">{{ money(detail.balance) }}</b>
    </ElDescriptionsItem>
    <ElDescriptionsItem label="港币余额">
      <b class="money">HK$ {{ Number(detail.hkd_balance).toFixed(2) }}</b>
    </ElDescriptionsItem>
    <ElDescriptionsItem label="冻结金额">
      <b class="loss">{{ money(detail.frozen_balance) }}</b>
    </ElDescriptionsItem>
    <ElDescriptionsItem label="银行名称">{{ detail.bank_name || '未填写' }}</ElDescriptionsItem>
    <ElDescriptionsItem label="银行卡号">{{ detail.bank_card || '未填写' }}</ElDescriptionsItem>
    <ElDescriptionsItem label="用户分组">{{ detail.group_name }}</ElDescriptionsItem>
    <ElDescriptionsItem label="认证状态">
      <ElTag :type="detail.verified === 1 ? 'success' : 'danger'">
        {{ detail.verified === 1 ? '已认证' : '未认证' }}
      </ElTag>
    </ElDescriptionsItem>
    <ElDescriptionsItem label="银行地址" :span="2">
      {{ detail.bank_address || '未填写' }}
    </ElDescriptionsItem>
    <ElDescriptionsItem label="备注" :span="2">{{ detail.remark || '无' }}</ElDescriptionsItem>
    <ElDescriptionsItem label="身份证正面">
      <ElImage
        v-if="detail.id_card_front"
        :src="detail.id_card_front"
        :preview-src-list="[detail.id_card_front]"
        fit="cover"
        style="width: 180px; height: 120px"
      />
      <span v-else>未上传</span>
    </ElDescriptionsItem>
    <ElDescriptionsItem label="身份证背面">
      <ElImage
        v-if="detail.id_card_back"
        :src="detail.id_card_back"
        :preview-src-list="[detail.id_card_back]"
        fit="cover"
        style="width: 180px; height: 120px"
      />
      <span v-else>未上传</span>
    </ElDescriptionsItem>
    <ElDescriptionsItem label="正脸照片">
      <ElImage
        v-if="detail.verification_face"
        :src="detail.verification_face"
        :preview-src-list="[detail.verification_face]"
        fit="cover"
        style="width: 180px; height: 180px"
      />
      <span v-else>未上传</span>
    </ElDescriptionsItem>
    <ElDescriptionsItem label="审核备注">
      {{ detail.verification_remark || '无' }}
    </ElDescriptionsItem>
  </ElDescriptions>
</template>

<script setup lang="ts">
  import type { Customer } from '@/api/system-manage'

  defineProps<{ detail: Customer }>()

  const money = (value: number) =>
    `¥${Number(value || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
</script>

<style scoped>
  .money {
    color: var(--el-color-success);
  }

  .loss {
    color: var(--el-color-danger);
  }
</style>
