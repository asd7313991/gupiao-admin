<template>
  <ElCard class="customer-service-page">
    <h2>米多客客服设置</h2>
    <ElAlert
      title="上传米多客提供的客服 HTML 文件"
      description="发布后，已配置的站点可通过 /kf.html 整页打开客服，原生 App 使用应用内窗口。请只上传可信的米多客文件。"
      type="info"
      show-icon
      :closable="false"
    />
    <ElForm label-position="top" @submit.prevent="save">
      <ElFormItem label="客服 HTML 文件（UTF-8，最大 256 KB）">
        <input type="file" accept=".html,.htm" :disabled="loading || saving" @change="selectFile" />
      </ElFormItem>
      <p>当前已发布：{{ filename || '无' }}</p>
      <p v-if="pendingFile">
        {{
          pendingFile.filename
            ? `待发布：${pendingFile.filename}`
            : '保存后 /kf.html 将改用访客链接'
        }}
      </p>
      <ElFormItem label="访客链接（可选，未发布 HTML 时 /kf.html 跳转到此链接）">
        <ElInput
          v-model="link"
          :disabled="loading || saving"
          :maxlength="4096"
          placeholder="粘贴米多客提供的完整 https:// 访客链接"
          clearable
        />
      </ElFormItem>
      <ElAlert v-if="error" :title="error" type="error" :closable="false" show-icon />
      <div class="customer-service-actions">
        <ElButton type="primary" native-type="submit" :loading="saving" :disabled="loading"
          >保存设置</ElButton
        >
        <ElButton :loading="loading" :disabled="saving" @click="load">重新读取</ElButton>
        <ElButton v-if="filename" :disabled="loading || saving" @click="removeFile"
          >停用 HTML</ElButton
        >
        <ElButton v-if="filename" tag="a" href="/kf.html" target="_blank" rel="noopener noreferrer"
          >预览已发布客服</ElButton
        >
      </div>
    </ElForm>
  </ElCard>
</template>

<script setup lang="ts">
  import { onMounted, ref } from 'vue'
  import { ElMessage } from 'element-plus'
  import { fetchCustomerService, saveCustomerService } from '@/api/customer-service'

  defineOptions({ name: 'SettingsCustomerService' })
  const link = ref('')
  const savedLink = ref('')
  const filename = ref('')
  const pendingFile = ref<{ filename: string; content: string }>()
  const loading = ref(false)
  const saving = ref(false)
  const error = ref('')

  async function load() {
    loading.value = true
    error.value = ''
    try {
      const data = await fetchCustomerService()
      link.value = savedLink.value = data.url
      filename.value = data.filename
      pendingFile.value = undefined
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : '读取客服设置失败'
    } finally {
      loading.value = false
    }
  }

  async function selectFile(event: Event) {
    if (!(event.target instanceof HTMLInputElement)) return
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    pendingFile.value = undefined
    error.value = ''
    saving.value = true
    try {
      if (!file.size || file.size > 256 * 1024)
        throw new Error('请选择不超过 256 KB 的非空 HTML 文件')
      const content = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
      pendingFile.value = { filename: file.name, content }
    } catch (cause) {
      error.value =
        cause instanceof Error && cause.name === 'Error' ? cause.message : '无法读取 UTF-8 客服文件'
    } finally {
      saving.value = false
    }
  }

  function removeFile() {
    pendingFile.value = { filename: '', content: '' }
    error.value = ''
  }

  async function save() {
    if (loading.value || saving.value) return
    const url = link.value.trim()
    if (!pendingFile.value && url === savedLink.value) return
    saving.value = true
    error.value = ''
    try {
      const data = await saveCustomerService({
        url: url === savedLink.value ? undefined : url,
        html: pendingFile.value
      })
      link.value = savedLink.value = data.url
      filename.value = data.filename
      pendingFile.value = undefined
      ElMessage.success('客服设置已保存')
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : '保存客服设置失败'
    } finally {
      saving.value = false
    }
  }

  onMounted(load)
</script>

<style scoped>
  .customer-service-page h2 {
    margin-bottom: 20px;
  }

  .customer-service-page form {
    max-width: 900px;
    margin-top: 24px;
  }

  .customer-service-page p {
    margin: 12px 0;
    line-height: 1.8;
    color: var(--el-text-color-secondary);
  }

  .customer-service-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    margin-top: 20px;
  }

  .customer-service-actions :deep(.el-button + .el-button) {
    margin-left: 0;
  }
</style>
