export interface StoreCartAddress {
  first_name?: string | null
  last_name?: string | null
  address_1?: string | null
  address_2?: string | null
  city?: string | null
  postal_code?: string | null
  country_code?: string | null
  phone?: string | null
  company?: string | null
}

export interface StoreCartLineItem {
  id: string
  title: string
  subtitle?: string | null
  thumbnail?: string | null
  variant_id?: string | null
  product_id?: string | null
  product_handle?: string | null
  variant_title?: string | null
  quantity: number
  unit_price: number
  total?: number | null
  subtotal?: number | null
}

export interface StoreCartShippingMethod {
  id: string
  shipping_option_id?: string
  name?: string
  amount: number
}

export interface StorePaymentSession {
  id: string
  provider_id: string
  status: string
  amount: number
  currency_code: string
  data?: Record<string, unknown>
}

export interface StorePaymentCollection {
  id: string
  amount: number
  currency_code: string
  payment_sessions?: StorePaymentSession[]
}

export interface StoreCart {
  id: string
  region_id?: string | null
  currency_code: string
  email?: string | null
  items?: StoreCartLineItem[]
  shipping_address?: StoreCartAddress | null
  billing_address?: StoreCartAddress | null
  shipping_methods?: StoreCartShippingMethod[]
  payment_collection?: StorePaymentCollection | null
  promotions?: Array<{ id?: string; code?: string }>
  subtotal?: number | null
  discount_total?: number | null
  shipping_total?: number | null
  tax_total?: number | null
  total?: number | null
}

export interface StoreOrder {
  id: string
  display_id?: number
  status?: string
  payment_status?: string
  fulfillment_status?: string
  email?: string | null
  currency_code: string
  created_at?: string
  subtotal?: number | null
  shipping_total?: number | null
  discount_total?: number | null
  tax_total?: number | null
  total?: number | null
  items?: StoreCartLineItem[]
  shipping_address?: StoreCartAddress | null
  billing_address?: StoreCartAddress | null
  shipping_methods?: StoreCartShippingMethod[]
}
