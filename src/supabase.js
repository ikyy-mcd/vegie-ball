import { createClient } from '@supabase/supabase-js'
import { normalizeImageUrl } from './imageUrl.js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null

function throwOnError(error, context) {
  if (error) throw new Error(`${context}: ${error.message}`)
}

export async function fetchAvailableProducts() {
  const { data, error } = await supabase
    .from('products')
    .select('id, name, category, description, price, rating, badge, image_url, color')
    .eq('is_available', true)
    .order('sort_order', { ascending: true })

  throwOnError(error, 'Gagal memuat menu')
  return data.map((product) => {
    const imageUrl = normalizeImageUrl(product.image_url)
    return { ...product, image_url: imageUrl, image: imageUrl }
  })
}

export async function createOrder({ customerName, customerPhone, address, fulfillment, deliveryArea, payment, items }) {
  const { data, error } = await supabase.rpc('create_order', {
    p_customer_name: customerName,
    p_customer_phone: customerPhone,
    p_delivery_address: address,
    p_fulfillment: fulfillment,
    p_delivery_area: deliveryArea,
    p_payment_method: payment,
    p_items: items.map(({ id, quantity }) => ({ id, quantity })),
  })

  throwOnError(error, 'Pesanan gagal disimpan')
  if (!data?.tracking_token || !data?.order_code) {
    throw new Error('Respons pesanan dari Supabase tidak lengkap.')
  }
  return data
}

export async function fetchOrderStatus(trackingToken) {
  const { data, error } = await supabase.rpc('get_order_status', {
    p_tracking_token: trackingToken,
  })

  throwOnError(error, 'Gagal memuat status pesanan')
  return data
}
