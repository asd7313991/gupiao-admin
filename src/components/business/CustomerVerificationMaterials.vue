<template>
  <ElDialog
    :model-value="true"
    title="上传实名认证照片"
    width="760px"
    :close-on-click-modal="!busy"
    :close-on-press-escape="!busy"
    :show-close="!busy"
    @update:model-value="(visible) => !visible && emit('close')"
  >
    <div v-loading="loading">
      <ElAlert
        title="照片上传后立即保存，并将该客户重置为未认证。三张照片齐全后可人工提交通过；不代表自动活体或人证比对通过。"
        type="warning"
        :closable="false"
        show-icon
      />
      <template v-if="customer">
        <p>
          <CustomerIdentity
            :customer-id="customer.id"
            :name="customer.name"
            :phone="customer.phone"
          />
          · 身份证号：{{ customer.id_card || '未填写' }}
        </p>
        <div class="verification-photos">
          <div v-for="photo in photos" :key="photo.kind" class="verification-photo">
            <h4>{{ photo.label }}</h4>
            <ElImage
              v-if="customer[photo.field]"
              :src="customer[photo.field]"
              :preview-src-list="[customer[photo.field]!]"
              fit="contain"
              class="photo-preview"
              preview-teleported
            />
            <div v-else class="photo-preview photo-empty">未上传</div>
            <ElUpload
              accept="image/jpeg,image/png"
              :show-file-list="false"
              :disabled="busy"
              :before-upload="(file) => beforeUpload(file, photo.kind)"
              :http-request="(options) => upload(options, photo.kind)"
            >
              <ElButton :disabled="busy" :loading="uploading === photo.kind">
                {{ customer[photo.field] ? '替换照片' : '上传照片' }}
              </ElButton>
            </ElUpload>
            <small
              >JPEG、PNG，{{
                photo.kind === 'face' ? '不超过2MB，160～4096像素' : '不超过8MB'
              }}</small
            >
          </div>
        </div>
        <ElForm label-width="90px">
          <ElFormItem label="审核备注">
            <ElInput v-model="remark" type="textarea" :rows="2" :disabled="busy" />
          </ElFormItem>
        </ElForm>
        <p v-if="!canApprove" class="upload-hint"
          >身份证正面、背面和正脸照片齐全，且本次至少上传成功一张后，显示“提交并通过审核”。</p
        >
      </template>
      <ElResult v-else-if="!loading" icon="error" title="读取客户资料失败">
        <template #extra><ElButton @click="load">重新加载</ElButton></template>
      </ElResult>
    </div>
    <template #footer>
      <ElButton :disabled="busy" @click="emit('close')">关闭</ElButton>
      <ElButton
        v-if="canApprove"
        type="primary"
        :loading="submitting"
        :disabled="busy"
        @click="approve"
      >
        提交并通过审核
      </ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import CustomerIdentity from './CustomerIdentity.vue'
  import { computed, onMounted, ref } from 'vue'
  import {
    ElMessage,
    ElMessageBox,
    type UploadRawFile,
    type UploadRequestOptions
  } from 'element-plus'
  import {
    fetchCustomerDetail,
    reviewCustomerVerification,
    uploadCustomerVerificationPhoto,
    type Customer,
    type VerificationPhotoKind
  } from '@/api/system-manage'

  const props = defineProps<{ customerId: number }>()
  const emit = defineEmits<{ close: []; changed: [] }>()
  const photos: Array<{
    kind: VerificationPhotoKind
    field: 'id_card_front' | 'id_card_back' | 'verification_face'
    label: string
  }> = [
    { kind: 'front', field: 'id_card_front', label: '身份证正面' },
    { kind: 'back', field: 'id_card_back', label: '身份证背面' },
    { kind: 'face', field: 'verification_face', label: '正脸照片' }
  ]
  const customer = ref<Customer>()
  const loading = ref(true)
  const uploading = ref<VerificationPhotoKind | null>(null)
  const submitting = ref(false)
  const uploaded = ref(false)
  const remark = ref('')
  const busy = computed(() => loading.value || uploading.value !== null || submitting.value)
  const canApprove = computed(
    () =>
      uploaded.value &&
      customer.value?.verified !== 1 &&
      photos.every((photo) => Boolean(customer.value?.[photo.field]))
  )

  const load = async () => {
    loading.value = true
    try {
      customer.value = await fetchCustomerDetail(props.customerId)
    } finally {
      loading.value = false
    }
  }
  const beforeUpload = (file: UploadRawFile, kind: VerificationPhotoKind) => {
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      ElMessage.warning('请选择JPEG或PNG图片')
      return false
    }
    if (file.size <= 0 || file.size > (kind === 'face' ? 2 : 8) * 1024 * 1024) {
      ElMessage.warning(kind === 'face' ? '正脸照片不能超过2MB' : '身份证照片不能超过8MB')
      return false
    }
    return true
  }
  const upload = async (options: UploadRequestOptions, kind: VerificationPhotoKind) => {
    uploading.value = kind
    try {
      customer.value = await uploadCustomerVerificationPhoto(props.customerId, kind, options.file)
      uploaded.value = true
      emit('changed')
      ElMessage.success('照片已保存，请核对后提交审核')
    } finally {
      uploading.value = null
    }
  }
  const approve = async () => {
    if (busy.value || !canApprove.value) {
      ElMessage.warning('请先上传并补齐三张认证照片')
      return
    }
    submitting.value = true
    try {
      try {
        await ElMessageBox.confirm(
          '确认已人工核对身份证正反面和正脸照片，并通过该客户的实名认证？',
          '提交并通过审核',
          { type: 'warning', distinguishCancelAndClose: true }
        )
      } catch (reason: unknown) {
        if (reason === 'cancel' || reason === 'close') return
        throw reason
      }
      await reviewCustomerVerification({
        id: props.customerId,
        verified: 1,
        remark: remark.value.trim(),
        require_materials: true
      })
      ElMessage.success('照片已提交，实名认证审核通过')
      emit('changed')
      emit('close')
    } finally {
      submitting.value = false
    }
  }
  onMounted(load)
</script>

<style scoped lang="scss">
  .verification-photos {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
    margin: 20px 0;
  }

  .verification-photo {
    text-align: center;

    h4 {
      margin-bottom: 12px;
    }

    small {
      display: block;
      margin-top: 8px;
      color: var(--el-text-color-secondary);
    }
  }

  .photo-preview {
    width: 100%;
    height: 160px;
    margin-bottom: 12px;
  }

  .photo-empty {
    display: grid;
    place-items: center;
    background: var(--el-fill-color-light);
  }

  .upload-hint {
    color: var(--el-text-color-secondary);
  }
</style>
