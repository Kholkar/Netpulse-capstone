import { apiGet, apiPost } from './client'

export interface OrderItem {
  name: string
  quantity: number
  unit_price: number
}

export interface OrderRequest {
  customer_name: string
  items: OrderItem[]
}

export interface OrderResponse {
  order_id: number
  customer_name: string
  items: OrderItem[]
  total: number
}

export function getHealth(): Promise<{ status: string }> {
  return apiGet<{ status: string }>('/health')
}

export function getOrders(): Promise<OrderResponse[]> {
  return apiGet<OrderResponse[]>('/orders')
}

export function createOrder(order: OrderRequest): Promise<OrderResponse> {
  return apiPost<OrderRequest, OrderResponse>('/orders', order)
}
