import request from '@/utils/http'

const url = '/server-api/private/admin/platform/setting/customer-service'

export interface CustomerServiceConfig {
  url: string
  filename: string
}

interface CustomerServiceUpdate {
  url?: string
  html?: { filename: string; content: string }
}

export function fetchCustomerService() {
  return request.get<CustomerServiceConfig>({ url, showErrorMessage: false })
}

export function saveCustomerService(data: CustomerServiceUpdate) {
  return request.put<CustomerServiceConfig>({ url, params: data, showErrorMessage: false })
}
