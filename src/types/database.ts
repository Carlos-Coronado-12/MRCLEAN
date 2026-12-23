export type OrderStatus = 'received' | 'in_progress' | 'ready' | 'delivered' | 'cancelled';
export type PaymentStatus = 'pending' | 'paid' | 'partial';
export type PaymentMethod = 'cash' | 'transfer' | 'card' | 'pending';

export interface OrderItem {
  id?: string;
  order_id?: string;
  brand_model: string;
  service_name: string;
  price: number;
  before_photos: string[];
  after_photos: string[];
  created_at?: string;
}

export interface Order {
  id: string;
  order_number: string;
  public_token: string;
  customer_name: string;
  customer_phone: string;
  reception_date: string;
  estimated_delivery_date: string | null;
  status: OrderStatus;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  total_amount: number;
  paid_amount?: number;
  notes: string | null;
  ready_notification_sent: boolean;
  delivered_notification_sent: boolean;
  created_at: string;
  updated_at: string;
  order_items?: OrderItem[];
}

export interface BusinessSettings {
  id?: string;
  store_phone?: string;
  send_delivered_whatsapp: boolean;
  vacation_mode?: boolean;
  vacation_start_date?: string | null;
  vacation_end_date?: string | null;
  vacation_message?: string | null;
  whatsapp_phone_number_id?: string;
  whatsapp_access_token?: string;
  whatsapp_business_account_id?: string;
  updated_at?: string;
}

export interface Customer {
  id?: string;
  name: string;
  phone: string;
  notes?: string | null;
  loyalty_token?: string;
  stamps_balance?: number;
  total_stamps_earned?: number;
  rewards_redeemed?: number;
  created_at?: string;
  updated_at?: string;
}

export type LoyaltyTransactionType = 'earn' | 'redeem' | 'manual_add' | 'manual_remove';

export interface LoyaltyTransaction {
  id: string;
  customer_id: string;
  order_id?: string | null;
  type: LoyaltyTransactionType;
  stamps: number;
  note?: string | null;
  created_at: string;
}

export interface Product {
  id?: string;
  name: string;
  price: number;
  category?: string;
  description?: string | null;
  created_at?: string;
  updated_at?: string;
}

export type PickupStatus = 'pending' | 'confirmed' | 'collected' | 'cancelled';

export interface PickupRequest {
  id?: string;
  request_number?: string;
  customer_name: string;
  customer_phone: string;
  address: string;
  neighborhood?: string;
  references?: string;
  preferred_date: string;
  preferred_time_slot: string;
  item_count: number;
  services?: string[];
  shoes_details?: string;
  notes?: string;
  photos?: string[];
  status: PickupStatus;
  created_at?: string;
  updated_at?: string;
}

export type PromoType = 'bulk_pairs' | 'fixed_discount' | 'percentage_discount' | 'package_price';

export interface Promotion {
  id?: string;
  title: string;
  description?: string | null;
  promo_type: PromoType;
  min_pairs?: number;
  special_price_per_pair?: number;
  discount_value?: number;
  package_price?: number;
  is_active: boolean;
  highlight_badge?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface PortfolioItem {
  id?: string;
  title: string;
  category: string;
  service_name?: string;
  description?: string | null;
  before_photo?: string | null;
  after_photo: string;
  additional_photos?: string[];
  is_featured: boolean;
  display_order?: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Review {
  id?: string;
  order_id?: string;
  order_number: string;
  customer_name: string;
  customer_phone?: string;
  service_name?: string;
  rating: number; // 1 to 5
  comment?: string | null;
  service_aspects?: string[];
  would_recommend?: boolean;
  is_published?: boolean;
  is_featured?: boolean;
  created_at?: string;
  updated_at?: string;
}


