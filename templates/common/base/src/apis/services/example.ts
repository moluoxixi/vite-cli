import { request } from '../request'

export interface ExampleItem {
  id: number
  name: string
}

/** 分页请求示例。调用方通过 response.data 读取数据。 */
export function getExampleList(params: { page: number, pageSize: number }) {
  return request.get<ExampleItem[]>('/example/list', { params })
}
