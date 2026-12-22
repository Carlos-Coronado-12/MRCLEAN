import { supabase, isDemoMode } from '../lib/supabaseClient';
import { Order, OrderItem, OrderStatus, BusinessSettings, Customer, Product, PickupRequest, PickupStatus, Promotion, PromoType, PortfolioItem, Review, LoyaltyTransaction, LoyaltyTransactionType } from '../types/database';

const LOCAL_STORAGE_ORDERS_KEY = 'mrclean_orders_db_v1';
const LOCAL_STORAGE_SETTINGS_KEY = 'mrclean_settings_db_v1';
const LOCAL_STORAGE_CUSTOMERS_KEY = 'mrclean_customers_db_v1';
const LOCAL_STORAGE_PRODUCTS_KEY = 'mrclean_products_db_v1';
const LOCAL_STORAGE_PICKUPS_KEY = 'mrclean_pickups_db_v1';
const LOCAL_STORAGE_PROMOTIONS_KEY = 'mrclean_promotions_db_v1';
const LOCAL_STORAGE_PORTFOLIO_KEY = 'mrclean_portfolio_db_v1';
const LOCAL_STORAGE_REVIEWS_KEY = 'mrclean_reviews_db_v1';
const LOCAL_STORAGE_LOYALTY_TX_KEY = 'mrclean_loyalty_tx_db_v1';

export const LOYALTY_STAMPS_GOAL = 5;
export const LOYALTY_REWARD_LABEL = '1 Limpieza Básica Gratis';


export const isUuid = (id?: string): boolean => {
  if (!id) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
};


// Datos iniciales de demostración en caso de no tener Supabase configurado aún
const INITIAL_DEMO_ORDERS: Order[] = [
  {
    id: 'demo-order-1',
    order_number: 'MC-000001',
    public_token: 'MC-a8F3kP92xL',
    customer_name: 'Carlos Mendoza',
    customer_phone: '525512345678',
    reception_date: new Date(Date.now() - 86400000 * 2).toISOString(),
    estimated_delivery_date: new Date(Date.now() + 86400000 * 1).toISOString().split('T')[0],
    status: 'in_progress',
    payment_method: 'transfer',
    payment_status: 'paid',
    total_amount: 400.00,
    paid_amount: 400.00,
    notes: 'Tratamiento especial para gamuza negra. Cuidado extremo con el logo.',
    ready_notification_sent: false,
    delivered_notification_sent: false,
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    updated_at: new Date(Date.now() - 86400000 * 1).toISOString(),
    order_items: [
      {
        id: 'item-1',
        brand_model: 'Nike Air Force 1 Low White',
        service_name: 'Limpieza Detallada + Blanqueamiento de suela',
        price: 250.00,
        before_photos: [
          'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=600&auto=format&fit=crop&q=80'
        ],
        after_photos: []
      },
      {
        id: 'item-2',
        brand_model: 'Adidas Yeezy Boost 350 V2',
        service_name: 'Limpieza Sencilla',
        price: 150.00,
        before_photos: [
          'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?w=600&auto=format&fit=crop&q=80'
        ],
        after_photos: []
      }
    ]
  },
  {
    id: 'demo-order-2',
    order_number: 'MC-000002',
    public_token: 'MC-7k9P2xL8aF',
    customer_name: 'Mariana Ríos',
    customer_phone: '525598765432',
    reception_date: new Date(Date.now() - 86400000 * 4).toISOString(),
    estimated_delivery_date: new Date(Date.now() - 86400000 * 1).toISOString().split('T')[0],
    status: 'ready',
    payment_method: 'cash',
    payment_status: 'partial',
    total_amount: 150.00,
    paid_amount: 50.00,
    notes: 'Entregar en bolsa antipolvo.',
    ready_notification_sent: true,
    delivered_notification_sent: false,
    created_at: new Date(Date.now() - 86400000 * 4).toISOString(),
    updated_at: new Date(Date.now() - 86400000 * 1).toISOString(),
    order_items: [
      {
        id: 'item-3',
        brand_model: 'Gorra New Era NY 59FIFTY',
        service_name: 'Gorra',
        price: 150.00,
        before_photos: [
          'https://images.unsplash.com/photo-1552346154-21d32810aba3?w=600&auto=format&fit=crop&q=80'
        ],
        after_photos: [
          'https://images.unsplash.com/photo-1607522370275-f14206abe5d3?w=600&auto=format&fit=crop&q=80'
        ]
      }
    ]
  }
];

function generateRandomToken(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = 'MC-';
  for (let i = 0; i < 10; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function getLocalOrders(): Order[] {
  const data = localStorage.getItem(LOCAL_STORAGE_ORDERS_KEY);
  if (!data) {
    localStorage.setItem(LOCAL_STORAGE_ORDERS_KEY, JSON.stringify(INITIAL_DEMO_ORDERS));
    return INITIAL_DEMO_ORDERS;
  }
  try {
    return JSON.parse(data);
  } catch {
    return INITIAL_DEMO_ORDERS;
  }
}

function saveLocalOrders(orders: Order[]) {
  localStorage.setItem(LOCAL_STORAGE_ORDERS_KEY, JSON.stringify(orders));
}

export async function fetchOrders(): Promise<Order[]> {
  if (isDemoMode) {
    return getLocalOrders();
  }

  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data as Order[];
  } catch (err) {
    console.warn('Error al conectar con Supabase, usando respaldo local:', err);
    return getLocalOrders();
  }
}

export async function fetchOrderByToken(token: string): Promise<Order | null> {
  if (isDemoMode) {
    const orders = getLocalOrders();
    return orders.find(o => o.public_token === token || o.order_number === token) || null;
  }

  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('public_token', token)
      .single();

    if (error || !data) {
      // Intentar por order_number
      const { data: dataNum } = await supabase
        .from('orders')
        .select('*, order_items(*)')
        .eq('order_number', token)
        .single();
      return dataNum as Order || null;
    }
    return data as Order;
  } catch (err) {
    console.warn('Error obteniendo orden por token en Supabase:', err);
    const orders = getLocalOrders();
    return orders.find(o => o.public_token === token || o.order_number === token) || null;
  }
}

export async function saveOrder(
  orderData: Partial<Order>,
  itemsData: Partial<OrderItem>[]
): Promise<Order> {
  const isEditing = Boolean(orderData.id);

  if (isDemoMode) {
    const orders = getLocalOrders();
    let updatedOrder: Order;

    if (isEditing) {
      const idx = orders.findIndex(o => o.id === orderData.id);
      const existing = orders[idx] || {};
      updatedOrder = {
        ...existing,
        ...orderData,
        updated_at: new Date().toISOString(),
        order_items: itemsData.map((it, i) => ({
          id: it.id || `item-local-${Date.now()}-${i}`,
          brand_model: it.brand_model || '',
          service_name: it.service_name || '',
          price: Number(it.price) || 0,
          before_photos: it.before_photos || [],
          after_photos: it.after_photos || []
        }))
      } as Order;
      if (idx !== -1) orders[idx] = updatedOrder;
    } else {
      const nextNum = orders.length + 1;
      const orderNum = `MC-${String(nextNum).padStart(6, '0')}`;
      const token = generateRandomToken();
      
      const total = itemsData.reduce((sum, item) => sum + (Number(item.price) || 0), 0);
      const paid = orderData.payment_status === 'paid' 
        ? (orderData.paid_amount !== undefined && orderData.paid_amount > 0 ? orderData.paid_amount : total)
        : orderData.payment_status === 'partial' 
        ? (Number(orderData.paid_amount) || 0) 
        : 0;

      updatedOrder = {
        id: `local-ord-${Date.now()}`,
        order_number: orderNum,
        public_token: token,
        customer_name: orderData.customer_name || 'Cliente Sin Nombre',
        customer_phone: orderData.customer_phone || '',
        reception_date: orderData.reception_date || new Date().toISOString(),
        estimated_delivery_date: orderData.estimated_delivery_date || null,
        status: orderData.status || 'received',
        payment_method: orderData.payment_method || 'pending',
        payment_status: orderData.payment_status || 'pending',
        total_amount: total,
        paid_amount: paid,
        notes: orderData.notes || '',
        ready_notification_sent: false,
        delivered_notification_sent: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        order_items: itemsData.map((it, i) => ({
          id: `item-local-${Date.now()}-${i}`,
          brand_model: it.brand_model || '',
          service_name: it.service_name || '',
          price: Number(it.price) || 0,
          before_photos: it.before_photos || [],
          after_photos: it.after_photos || []
        }))
      };
      orders.unshift(updatedOrder);
    }

    if (orderData.customer_name && orderData.customer_phone) {
      saveCustomer({
        name: orderData.customer_name,
        phone: orderData.customer_phone
      }).catch(err => console.warn('Auto-save customer warning:', err));
    }

    saveLocalOrders(orders);

    if (updatedOrder.status === 'delivered') {
      await awardLoyaltyStampForOrder(updatedOrder).catch(err =>
        console.warn('Demo loyalty stamp award warning:', err)
      );
    }

    return updatedOrder;
  }

  // Supabase real implementation
  try {
    const total = itemsData.reduce((sum, item) => sum + (Number(item.price) || 0), 0);
    const paid = orderData.payment_status === 'paid' 
      ? (orderData.paid_amount !== undefined && orderData.paid_amount > 0 ? orderData.paid_amount : total)
      : orderData.payment_status === 'partial' 
      ? (Number(orderData.paid_amount) || 0) 
      : 0;

    let savedOrder: Order;
    if (isEditing) {
      const { data, error } = await supabase
        .from('orders')
        .update({
          customer_name: orderData.customer_name,
          customer_phone: orderData.customer_phone,
          estimated_delivery_date: orderData.estimated_delivery_date,
          status: orderData.status,
          payment_method: orderData.payment_method,
          payment_status: orderData.payment_status,
          total_amount: total,
          paid_amount: paid,
          notes: orderData.notes
        })
        .eq('id', orderData.id)
        .select()
        .single();

      if (error) throw error;
      savedOrder = data;

      // Actualizar ítems
      await supabase.from('order_items').delete().eq('order_id', orderData.id);
      const itemsToInsert = itemsData.map(it => ({
        order_id: orderData.id,
        brand_model: it.brand_model,
        service_name: it.service_name,
        price: it.price,
        before_photos: it.before_photos || [],
        after_photos: it.after_photos || []
      }));
      await supabase.from('order_items').insert(itemsToInsert);

    } else {
      const token = generateRandomToken();
      const { data, error } = await supabase
        .from('orders')
        .insert([{
          public_token: token,
          customer_name: orderData.customer_name,
          customer_phone: orderData.customer_phone,
          reception_date: orderData.reception_date || new Date().toISOString(),
          estimated_delivery_date: orderData.estimated_delivery_date,
          status: orderData.status || 'received',
          payment_method: orderData.payment_method || 'pending',
          payment_status: orderData.payment_status || 'pending',
          total_amount: total,
          paid_amount: paid,
          notes: orderData.notes
        }])
        .select()
        .single();

      if (error) throw error;
      savedOrder = data;

      const itemsToInsert = itemsData.map(it => ({
        order_id: savedOrder.id,
        brand_model: it.brand_model,
        service_name: it.service_name,
        price: it.price,
        before_photos: it.before_photos || [],
        after_photos: it.after_photos || []
      }));
      await supabase.from('order_items').insert(itemsToInsert);
    }

    if (orderData.customer_name && orderData.customer_phone) {
      await saveCustomer({
        name: orderData.customer_name,
        phone: orderData.customer_phone
      }).catch(err => console.warn('Auto-save customer warning:', err));
    }

    if (savedOrder.status === 'delivered') {
      await awardLoyaltyStampForOrder(savedOrder).catch(err =>
        console.warn('Loyalty stamp award warning:', err)
      );
    }

    const fullOrder = await fetchOrderByToken(savedOrder.public_token);
    return fullOrder || savedOrder;

  } catch (err) {
    console.error('Error al guardar en Supabase:', err);
    throw err;
  }
}

export async function updateOrderStatus(
  orderId: string,
  newStatus: OrderStatus
): Promise<{ order: Order; autoNotificationAttempted: boolean }> {
  if (isDemoMode) {
    const orders = getLocalOrders();
    const idx = orders.findIndex(o => o.id === orderId);
    let autoSent = false;
    if (idx !== -1) {
      const current = orders[idx];
      current.status = newStatus;
      current.updated_at = new Date().toISOString();

      if (newStatus === 'ready' && !current.ready_notification_sent) {
        current.ready_notification_sent = true;
        autoSent = true;
      } else if (newStatus === 'delivered' && !current.delivered_notification_sent) {
        current.delivered_notification_sent = true;
        autoSent = true;
      }

      orders[idx] = current;
      saveLocalOrders(orders);

      if (newStatus === 'delivered') {
        await awardLoyaltyStampForOrder(current).catch(err =>
          console.warn('Demo loyalty stamp award warning:', err)
        );
      }

      return { order: current, autoNotificationAttempted: autoSent };
    }
  }

  try {
    const { data: currentOrder } = await supabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single();

    const { data: updated, error } = await supabase
      .from('orders')
      .update({ status: newStatus })
      .eq('id', orderId)
      .select('*, order_items(*)')
      .single();

    if (error) throw error;

    // Otorgar sello de Loyalty Card ANTES de notificar por WhatsApp para que el conteo ya esté actualizado
    if (newStatus === 'delivered' && updated) {
      await awardLoyaltyStampForOrder(updated as Order).catch(err =>
        console.warn('Loyalty stamp award warning:', err)
      );
    }

    let autoSent = false;
    // Intentar disparar Edge Function de WhatsApp si cambia a 'ready' o 'delivered'
    if (
      (newStatus === 'ready' && !currentOrder?.ready_notification_sent) ||
      (newStatus === 'delivered' && !currentOrder?.delivered_notification_sent)
    ) {
      autoSent = true;
      try {
        await supabase.functions.invoke('whatsapp-notify', {
          body: { order_id: orderId, event_type: newStatus === 'ready' ? 'ready' : 'delivered' }
        });
      } catch (e) {
        console.warn('Edge Function no conectada o en dev, usando aviso local:', e);
      }
    }

    return { order: updated as Order, autoNotificationAttempted: autoSent };
  } catch (err) {
    console.error('Error actualizando estado:', err);
    throw err;
  }
}

export async function fetchBusinessSettings(): Promise<BusinessSettings | null> {
  if (isDemoMode) {
    const data = localStorage.getItem(LOCAL_STORAGE_SETTINGS_KEY);
    if (data) {
      try { return JSON.parse(data); } catch {}
    }
    return null;
  }

  try {
    const { data, error } = await supabase
      .from('business_settings')
      .select('*')
      .single();

    if (error) return null;
    return data as BusinessSettings;
  } catch {
    return null;
  }
}

export function generateWhatsAppLink(
  order: Order,
  eventType: 'new_order' | 'ready' | 'delivered' | 'custom' | 'contact_store',
  overridePhone?: string,
  loyaltyStamps?: number
): string {
  let targetPhone = overridePhone || '';
  if (!targetPhone) {
    if (eventType === 'contact_store') {
      targetPhone = '6147324931';
    } else {
      targetPhone = order.customer_phone || '';
    }
  }

  let cleanPhone = targetPhone.replace(/\D/g, '');
  if (cleanPhone.length === 10) {
    cleanPhone = '52' + cleanPhone;
  }

  const baseUrl = window.location.origin;
  const publicUrl = `${baseUrl}/pedido/${order.public_token}`;

  const paid = order.payment_status === 'paid' ? order.total_amount : (order.paid_amount || 0);
  const remaining = Math.max(0, order.total_amount - paid);

  let paymentDetails = `*Total:* $${order.total_amount.toFixed(2)} MXN`;
  if (order.payment_status === 'partial') {
    paymentDetails = `*Total:* $${order.total_amount.toFixed(2)} MXN\n*Abono recibido:* $${paid.toFixed(2)} MXN\n*Saldo pendiente:* $${remaining.toFixed(2)} MXN`;
  } else if (order.payment_status === 'paid') {
    paymentDetails = `*Total:* $${order.total_amount.toFixed(2)} MXN (Pagado completo)`;
  }

  let text = '';
  if (eventType === 'new_order') {
    text = `*MR CLEAN SNEAKERS*\n\n¡Hola *${order.customer_name}*!\n\nYa recibimos tu pedido.\n\n*Orden:* #${order.order_number}\n${paymentDetails}\n\nPuedes consultar el avance y fotos de tu pedido en tiempo real en el siguiente enlace:\n${publicUrl}\n\n¡Gracias por tu confianza!`;
  } else if (eventType === 'ready') {
    const balanceNotice = order.payment_status === 'partial' 
      ? `\n*Saldo pendiente por liquidar:* $${remaining.toFixed(2)} MXN`
      : order.payment_status === 'pending'
      ? `\n*Total a liquidar:* $${order.total_amount.toFixed(2)} MXN`
      : '';
    text = `*MR CLEAN SNEAKERS*\n\n¡Hola *${order.customer_name}*!\n\nTus tenis han quedado listos y están preparados para entrega.\n\n*Orden:* #${order.order_number}\n*Estado:* LISTO PARA ENTREGA${balanceNotice}\n\nConsulta los detalles y fotos finales aquí:\n${publicUrl}\n\n¡Te esperamos en tienda!`;
  } else if (eventType === 'delivered') {
    const reviewUrl = `${baseUrl}/pedido/${order.public_token}#resena`;
    let loyaltyFooter = '';
    if (typeof loyaltyStamps === 'number') {
      const remaining = Math.max(0, LOYALTY_STAMPS_GOAL - loyaltyStamps);
      if (loyaltyStamps >= LOYALTY_STAMPS_GOAL) {
        loyaltyFooter = `\n\nLoyalty Card: ¡Felicidades! Ya completaste tus ${LOYALTY_STAMPS_GOAL} sellos y tienes 1 limpieza básica gratis disponible en tu próxima orden.`;
      } else if (remaining === 1) {
        loyaltyFooter = `\n\nLoyalty Card: Llevas ${loyaltyStamps}/${LOYALTY_STAMPS_GOAL} sellos, solo te falta 1 sello para tu limpieza básica gratis.`;
      } else {
        loyaltyFooter = `\n\nLoyalty Card: Llevas ${loyaltyStamps}/${LOYALTY_STAMPS_GOAL} sellos, te faltan ${remaining} sellos para tu limpieza básica gratis.`;
      }
    }
    text = `MR CLEAN SNEAKERS\n\nMuchas gracias por tu preferencia, ${order.customer_name}.\n\nTu orden #${order.order_number} ha sido completada y entregada con éxito. Esperamos que disfrutes tus tenis como nuevos.\n\nTu opinión es muy importante para nosotros.\nNos encantaría conocer tu experiencia. Por favor, déjanos tu reseña y calificación en el siguiente enlace:\n\n${reviewUrl}\n\n¡No olvides seguirnos en Instagram! Síguenos para conocer nuestros trabajos, promociones y novedades. Nos encuentras como @mr.clean_sneakerss.\nhttps://www.instagram.com/mr.clean_sneakerss?fqnt=MXdzZ3A0amJ1c2x5dw%3D%3D&utm_source=qr\n\n¡Esperamos verte pronto de nuevo! Gracias por confiar en MR CLEAN SNEAKERS.${loyaltyFooter}`;
  } else if (eventType === 'contact_store') {
    text = `*MR CLEAN SNEAKERS*\n\n¡Hola! Me gustaría hacer otro pedido.`;
  } else {
    text = `*MR CLEAN SNEAKERS*\n\n¡Hola *${order.customer_name}*! Te compartimos el enlace oficial para consultar el avance de tu pedido en tiempo real:\n\n*Orden:* #${order.order_number}\n${paymentDetails}\n${publicUrl}`;
  }

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}

export async function uploadOrderPhoto(file: File): Promise<string> {
  if (isDemoMode) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.readAsDataURL(file);
    });
  }

  try {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
    const filePath = `photos/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('orders-photos')
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    const { data } = supabase.storage
      .from('orders-photos')
      .getPublicUrl(filePath);

    return data.publicUrl;
  } catch (err) {
    console.error('Error subiendo imagen a Supabase Storage:', err);
    // Fallback a base64
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.readAsDataURL(file);
    });
  }
}

// ==========================================================
// GESTIÓN DE CLIENTES FRECUENTES
// ==========================================================

const INITIAL_DEMO_CUSTOMERS: Customer[] = [
  {
    id: 'cust-1',
    name: 'Carlos Mendoza',
    phone: '525512345678',
    notes: 'Cliente frecuente. Atención prioritaria.',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'cust-2',
    name: 'Mariana Ríos',
    phone: '525598765432',
    notes: 'Prefiere bolsa antipolvo.',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
];

function getLocalCustomers(): Customer[] {
  const data = localStorage.getItem(LOCAL_STORAGE_CUSTOMERS_KEY);
  if (!data) {
    localStorage.setItem(LOCAL_STORAGE_CUSTOMERS_KEY, JSON.stringify(INITIAL_DEMO_CUSTOMERS));
    return INITIAL_DEMO_CUSTOMERS;
  }
  try {
    return JSON.parse(data);
  } catch {
    return INITIAL_DEMO_CUSTOMERS;
  }
}

function saveLocalCustomers(custs: Customer[]) {
  localStorage.setItem(LOCAL_STORAGE_CUSTOMERS_KEY, JSON.stringify(custs));
}

export async function fetchCustomers(): Promise<Customer[]> {
  if (isDemoMode) {
    return getLocalCustomers();
  }

  try {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .order('name', { ascending: true });

    if (error) throw error;
    return data as Customer[];
  } catch (err) {
    console.warn('Error al conectar con Supabase para clientes, usando respaldo local:', err);
    return getLocalCustomers();
  }
}

export async function saveCustomer(custData: Partial<Customer>): Promise<Customer> {
  if (!custData.name?.trim() || !custData.phone?.trim()) {
    throw new Error('Nombre y teléfono son obligatorios para guardar el cliente');
  }

  const isEditing = Boolean(custData.id);

  if (isDemoMode) {
    const custs = getLocalCustomers();
    let updated: Customer;
    if (isEditing) {
      const idx = custs.findIndex(c => c.id === custData.id);
      updated = {
        ...(custs[idx] || {}),
        ...custData,
        updated_at: new Date().toISOString()
      } as Customer;
      if (idx !== -1) custs[idx] = updated;
    } else {
      updated = {
        id: `cust-local-${Date.now()}`,
        name: custData.name.trim(),
        phone: custData.phone.trim(),
        notes: custData.notes || '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      const existingIdx = custs.findIndex(c => c.phone === updated.phone);
      if (existingIdx !== -1) {
        custs[existingIdx] = { ...custs[existingIdx], ...updated };
      } else {
        custs.unshift(updated);
      }
    }
    saveLocalCustomers(custs);
    return updated;
  }

  try {
    let saved: Customer;
    if (isEditing) {
      const { data, error } = await supabase
        .from('customers')
        .update({
          name: custData.name.trim(),
          phone: custData.phone.trim(),
          notes: custData.notes
        })
        .eq('id', custData.id)
        .select()
        .single();
      if (error) throw error;
      saved = data;
    } else {
      const { data, error } = await supabase
        .from('customers')
        .upsert(
          {
            name: custData.name.trim(),
            phone: custData.phone.trim(),
            notes: custData.notes
          },
          { onConflict: 'phone' }
        )
        .select()
        .single();
      if (error) throw error;
      saved = data;
    }
    return saved;
  } catch (err) {
    console.error('Error guardando cliente en Supabase:', err);
    throw err;
  }
}

function isUUID(str: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);
}

export async function deleteCustomer(identifier: string): Promise<void> {
  // Eliminar localmente siempre por respaldo
  const custs = getLocalCustomers();
  const filtered = custs.filter(c => c.id !== identifier && c.phone !== identifier);
  saveLocalCustomers(filtered);

  if (isDemoMode) {
    return;
  }

  try {
    if (isUUID(identifier)) {
      const { error } = await supabase.from('customers').delete().eq('id', identifier);
      if (error) console.warn('Aviso borrando por ID en Supabase:', error.message);
    } else {
      const { error } = await supabase.from('customers').delete().eq('phone', identifier);
      if (error) console.warn('Aviso borrando por Teléfono en Supabase:', error.message);
    }
  } catch (err) {
    console.warn('Advertencia eliminando cliente en Supabase:', err);
  }
}

export async function deleteOrder(id: string): Promise<void> {
  if (isDemoMode) {
    const orders = getLocalOrders();
    const filtered = orders.filter(o => o.id !== id);
    saveLocalOrders(filtered);
    return;
  }

  try {
    await supabase.from('order_items').delete().eq('order_id', id);
    const { error } = await supabase.from('orders').delete().eq('id', id);
    if (error) throw error;
  } catch (err) {
    console.error('Error eliminando pedido en Supabase:', err);
    throw err;
  }
}

// ==========================================================
// GESTIÓN DE PRODUCTOS Y SERVICIOS
// ==========================================================

export const INITIAL_DEMO_PRODUCTS: Product[] = [
  {
    id: 'prod-1',
    name: 'Limpieza Sencilla',
    price: 150.00,
    category: 'servicio',
    description: 'Lavado general exterior, agujetas y media suela básica.',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'prod-2',
    name: 'Limpieza Detallada',
    price: 200.00,
    category: 'servicio',
    description: 'Lavado profundo interior/exterior, desinfección y acondicionado de materiales.',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'prod-3',
    name: 'Gorra',
    price: 150.00,
    category: 'servicio',
    description: 'Limpieza especializada de gorras con hormado y eliminación de sudor.',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'prod-4',
    name: 'Blanqueamiento de Suela',
    price: 50.00,
    category: 'complemento',
    description: 'Tratamiento desamarilleador de suelas de goma/transparentes.',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'prod-5',
    name: 'Restauración / Pintura',
    price: 350.00,
    category: 'restauracion',
    description: 'Repintado de media suela o piel dañada con pintura acrílica especializada.',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
];

function getLocalProducts(): Product[] {
  const data = localStorage.getItem(LOCAL_STORAGE_PRODUCTS_KEY);
  if (!data) {
    localStorage.setItem(LOCAL_STORAGE_PRODUCTS_KEY, JSON.stringify(INITIAL_DEMO_PRODUCTS));
    return INITIAL_DEMO_PRODUCTS;
  }
  try {
    return JSON.parse(data);
  } catch {
    return INITIAL_DEMO_PRODUCTS;
  }
}

function saveLocalProducts(products: Product[]) {
  localStorage.setItem(LOCAL_STORAGE_PRODUCTS_KEY, JSON.stringify(products));
}

export async function fetchProducts(): Promise<Product[]> {
  if (isDemoMode) {
    return getLocalProducts();
  }

  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: true });

    if (error) throw error;
    // Si no hay productos en la BD aún, retornar iniciales como fallback
    if (!data || data.length === 0) {
      return getLocalProducts();
    }
    return data as Product[];
  } catch (err) {
    console.warn('Error al obtener productos de Supabase, usando respaldo local:', err);
    return getLocalProducts();
  }
}

export async function saveProduct(productData: Partial<Product>): Promise<Product> {
  if (!productData.name?.trim()) {
    throw new Error('El nombre del producto/servicio es obligatorio');
  }
  if (productData.price === undefined || productData.price < 0) {
    throw new Error('El precio debe ser un número mayor o igual a 0');
  }

  const isEditing = Boolean(productData.id);

  if (isDemoMode) {
    const products = getLocalProducts();
    let updated: Product;
    if (isEditing) {
      const idx = products.findIndex(p => p.id === productData.id);
      updated = {
        ...(products[idx] || {}),
        ...productData,
        price: Number(productData.price),
        updated_at: new Date().toISOString()
      } as Product;
      if (idx !== -1) products[idx] = updated;
    } else {
      updated = {
        id: `prod-local-${Date.now()}`,
        name: productData.name.trim(),
        price: Number(productData.price),
        category: productData.category || 'servicio',
        description: productData.description || '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      products.push(updated);
    }
    saveLocalProducts(products);
    return updated;
  }

  try {
    let saved: Product;
    if (isEditing) {
      const { data, error } = await supabase
        .from('products')
        .update({
          name: productData.name.trim(),
          price: Number(productData.price),
          category: productData.category || 'servicio',
          description: productData.description || null
        })
        .eq('id', productData.id)
        .select()
        .single();
      if (error) throw error;
      saved = data;
    } else {
      const { data, error } = await supabase
        .from('products')
        .insert([{
          name: productData.name.trim(),
          price: Number(productData.price),
          category: productData.category || 'servicio',
          description: productData.description || null
        }])
        .select()
        .single();
      if (error) throw error;
      saved = data;
    }
    return saved;
  } catch (err) {
    console.warn('Error guardando producto en Supabase (usando respaldo local):', err);
    // Respaldo local si la tabla aún no se ha creado en el SQL Editor de Supabase
    const products = getLocalProducts();
    let updated: Product;
    if (isEditing) {
      const idx = products.findIndex(p => p.id === productData.id);
      updated = {
        ...(products[idx] || {}),
        ...productData,
        price: Number(productData.price),
        updated_at: new Date().toISOString()
      } as Product;
      if (idx !== -1) products[idx] = updated;
    } else {
      updated = {
        id: `prod-local-${Date.now()}`,
        name: productData.name.trim(),
        price: Number(productData.price),
        category: productData.category || 'servicio',
        description: productData.description || '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      products.push(updated);
    }
    saveLocalProducts(products);
    return updated;
  }
}

export async function deleteProduct(id: string): Promise<void> {
  const products = getLocalProducts();
  const filtered = products.filter(p => p.id !== id);
  saveLocalProducts(filtered);

  if (isDemoMode) return;

  try {
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) console.warn('Aviso borrando producto en Supabase:', error.message);
  } catch (err) {
    console.warn('Error eliminando producto en Supabase:', err);
  }
}

// ==========================================
// SERVICIOS PARA SOLICITUDES DE COLECTA (INSTAGRAM / WEB)
// ==========================================

const INITIAL_DEMO_PICKUPS: PickupRequest[] = [
  {
    id: 'demo-pickup-1',
    request_number: 'COL-00001',
    customer_name: 'Alejandro Morales',
    customer_phone: '526141234567',
    address: 'Av. Las Águilas 4512',
    neighborhood: 'Campestre',
    references: 'Casa blanca con portón negro frente al parque',
    preferred_date: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    preferred_time_slot: 'Mañana (9:00 AM - 1:00 PM)',
    item_count: 2,
    services: ['Limpieza Detallada', 'Blanqueamiento de suela'],
    shoes_details: 'Nike Dunk Low Panda y Adidas Forum',
    notes: 'Por favor avisar antes de llegar',
    photos: [],
    status: 'pending',
    created_at: new Date(Date.now() - 3600000 * 3).toISOString(),
    updated_at: new Date(Date.now() - 3600000 * 3).toISOString()
  }
];

function getLocalPickups(): PickupRequest[] {
  const data = localStorage.getItem(LOCAL_STORAGE_PICKUPS_KEY);
  if (!data) {
    localStorage.setItem(LOCAL_STORAGE_PICKUPS_KEY, JSON.stringify(INITIAL_DEMO_PICKUPS));
    return INITIAL_DEMO_PICKUPS;
  }
  try {
    return JSON.parse(data);
  } catch {
    return INITIAL_DEMO_PICKUPS;
  }
}

function saveLocalPickups(pickups: PickupRequest[]) {
  localStorage.setItem(LOCAL_STORAGE_PICKUPS_KEY, JSON.stringify(pickups));
}

export async function fetchPickupRequests(): Promise<PickupRequest[]> {
  if (isDemoMode) {
    return getLocalPickups().sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
  }

  try {
    const { data, error } = await supabase
      .from('pickup_requests')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    if (!data || data.length === 0) {
      return getLocalPickups();
    }
    return data as PickupRequest[];
  } catch (err) {
    console.warn('Error al obtener colectas de Supabase (usando respaldo local):', err);
    return getLocalPickups().sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
  }
}

export async function createPickupRequest(
  pickupData: Omit<PickupRequest, 'id' | 'created_at' | 'updated_at'>
): Promise<PickupRequest> {
  if (!pickupData.customer_name?.trim()) {
    throw new Error('El nombre es obligatorio');
  }
  if (!pickupData.customer_phone?.trim()) {
    throw new Error('El teléfono es obligatorio');
  }
  if (!pickupData.address?.trim()) {
    throw new Error('La dirección es obligatoria');
  }

  const newPickup: PickupRequest = {
    id: `pickup-${Date.now()}`,
    request_number: `COL-${Math.floor(1000 + Math.random() * 9000)}`,
    customer_name: pickupData.customer_name.trim(),
    customer_phone: pickupData.customer_phone.trim(),
    address: pickupData.address.trim(),
    neighborhood: pickupData.neighborhood?.trim() || '',
    references: pickupData.references?.trim() || '',
    preferred_date: pickupData.preferred_date,
    preferred_time_slot: pickupData.preferred_time_slot || 'Mañana (9:00 AM - 1:00 PM)',
    item_count: pickupData.item_count || 1,
    services: pickupData.services || [],
    shoes_details: pickupData.shoes_details?.trim() || '',
    notes: pickupData.notes?.trim() || '',
    photos: pickupData.photos || [],
    status: 'pending',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  // Guardar siempre en local como respaldo
  const localPickups = getLocalPickups();
  localPickups.unshift(newPickup);
  saveLocalPickups(localPickups);

  if (isDemoMode) {
    return newPickup;
  }

  try {
    const { data, error } = await supabase
      .from('pickup_requests')
      .insert([{
        customer_name: newPickup.customer_name,
        customer_phone: newPickup.customer_phone,
        address: newPickup.address,
        neighborhood: newPickup.neighborhood,
        references: newPickup.references,
        preferred_date: newPickup.preferred_date,
        preferred_time_slot: newPickup.preferred_time_slot,
        item_count: newPickup.item_count,
        services: newPickup.services,
        shoes_details: newPickup.shoes_details,
        notes: newPickup.notes,
        photos: newPickup.photos,
        status: 'pending'
      }])
      .select()
      .single();

    if (error) {
      console.warn('Error al guardar colecta en Supabase, guardado en respaldo local:', error);
      return newPickup;
    }

    return data as PickupRequest;
  } catch (err) {
    console.warn('Error guardando colecta en Supabase, usando respaldo:', err);
    return newPickup;
  }
}

export async function updatePickupRequestStatus(id: string, status: PickupStatus): Promise<PickupRequest> {
  const pickups = getLocalPickups();
  const idx = pickups.findIndex(p => p.id === id);
  if (idx !== -1) {
    pickups[idx] = { ...pickups[idx], status, updated_at: new Date().toISOString() };
    saveLocalPickups(pickups);
  }

  if (isDemoMode) {
    return pickups[idx];
  }

  try {
    const { data, error } = await supabase
      .from('pickup_requests')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data as PickupRequest;
  } catch (err) {
    console.warn('Error actualizando estado de colecta en Supabase:', err);
    return idx !== -1 ? pickups[idx] : ({ id, status } as any);
  }
}

export async function deletePickupRequest(id: string): Promise<void> {
  const pickups = getLocalPickups();
  const filtered = pickups.filter(p => p.id !== id);
  saveLocalPickups(filtered);

  if (isDemoMode) return;

  try {
    const { error } = await supabase.from('pickup_requests').delete().eq('id', id);
    if (error) console.warn('Aviso borrando colecta en Supabase:', error.message);
  } catch (err) {
    console.warn('Error eliminando colecta en Supabase:', err);
  }
}

export function generatePickupWhatsAppStoreLink(pickup: PickupRequest, storePhone: string = '6147324931'): string {
  let cleanStorePhone = storePhone.replace(/\D/g, '');
  if (cleanStorePhone.length === 10) {
    cleanStorePhone = '52' + cleanStorePhone;
  }

  const servicesList = pickup.services && pickup.services.length > 0 
    ? pickup.services.join(', ') 
    : 'Limpieza / Restauracion';

  let text = `*SOLICITUD DE COLECTA A DOMICILIO - MR CLEAN SNEAKERS*\n\n`;
  if (pickup.request_number) {
    text += `*Folio:* #${pickup.request_number}\n`;
  }
  text += `*Cliente:* ${pickup.customer_name}\n`;
  text += `*WhatsApp:* ${pickup.customer_phone}\n`;
  text += `*Direccion:* ${pickup.address}\n`;
  if (pickup.neighborhood) {
    text += `*Colonia:* ${pickup.neighborhood}\n`;
  }
  if (pickup.references) {
    text += `*Referencias:* ${pickup.references}\n`;
  }
  text += `*Fecha deseada:* ${pickup.preferred_date}\n`;
  text += `*Turno/Horario:* ${pickup.preferred_time_slot}\n`;
  text += `*Cantidad de pares/articulos:* ${pickup.item_count}\n`;
  text += `*Servicios requeridos:* ${servicesList}\n`;
  if (pickup.shoes_details) {
    text += `*Modelos/Detalles:* ${pickup.shoes_details}\n`;
  }
  if (pickup.notes) {
    text += `*Notas extras:* ${pickup.notes}\n`;
  }
  if (pickup.photos && pickup.photos.length > 0) {
    text += `*Fotos adjuntas:* ${pickup.photos.length} imagen(es)\n`;
  }
  text += `\nEnviado desde el enlace de Instagram de Mr Clean Sneakers`;

  return `https://wa.me/${cleanStorePhone}?text=${encodeURIComponent(text)}`;
}

export function generatePickupWhatsAppClientLink(pickup: PickupRequest): string {
  let cleanClientPhone = pickup.customer_phone.replace(/\D/g, '');
  if (cleanClientPhone.length === 10) {
    cleanClientPhone = '52' + cleanClientPhone;
  }

  const text = `*MR CLEAN SNEAKERS*\n\nHola *${pickup.customer_name}*,\n\nRecibimos tu solicitud de colecta a domicilio para el dia *${pickup.preferred_date}* en el turno *${pickup.preferred_time_slot}*.\n\n*Direccion:* ${pickup.address}${pickup.neighborhood ? ` (${pickup.neighborhood})` : ''}\n*Articulos:* ${pickup.item_count} par(es)\n\n¿Nos confirmas si esta todo listo para pasar por ellos? Quedamos a tu orden.`;

  return `https://wa.me/${cleanClientPhone}?text=${encodeURIComponent(text)}`;
}

// ==========================================
// SERVICIOS PARA PROMOCIONES Y OFERTAS
// ==========================================

const INITIAL_DEMO_PROMOTIONS: Promotion[] = [
  {
    id: 'promo-demo-1',
    title: 'Promo 5+ Pares a $100 c/u',
    description: 'A partir de 5 pares tu limpieza queda a solo $100 cada par',
    promo_type: 'bulk_pairs',
    min_pairs: 5,
    special_price_per_pair: 100.00,
    is_active: true,
    highlight_badge: 'SUPER PROMO',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'promo-demo-2',
    title: 'Combo 3 Pares por $400',
    description: 'Trae 3 pares y paga solo $400 en total (Ahorra hasta $200)',
    promo_type: 'package_price',
    min_pairs: 3,
    package_price: 400.00,
    is_active: true,
    highlight_badge: 'POPULAR',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
];

function getLocalPromotions(): Promotion[] {
  const data = localStorage.getItem(LOCAL_STORAGE_PROMOTIONS_KEY);
  if (!data) {
    localStorage.setItem(LOCAL_STORAGE_PROMOTIONS_KEY, JSON.stringify(INITIAL_DEMO_PROMOTIONS));
    return INITIAL_DEMO_PROMOTIONS;
  }
  try {
    return JSON.parse(data);
  } catch {
    return INITIAL_DEMO_PROMOTIONS;
  }
}

function saveLocalPromotions(promotions: Promotion[]) {
  localStorage.setItem(LOCAL_STORAGE_PROMOTIONS_KEY, JSON.stringify(promotions));
}

export async function fetchPromotions(): Promise<Promotion[]> {
  if (isDemoMode) {
    return getLocalPromotions();
  }

  try {
    const { data, error } = await supabase
      .from('promotions')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    if (!data || data.length === 0) {
      return getLocalPromotions();
    }
    return data as Promotion[];
  } catch (err) {
    console.warn('Error al obtener promociones de Supabase (usando respaldo local):', err);
    return getLocalPromotions();
  }
}

export async function savePromotion(promoData: Partial<Promotion>): Promise<Promotion> {
  if (!promoData.title?.trim()) {
    throw new Error('El título de la promoción es obligatorio');
  }

  const isEditing = Boolean(promoData.id);

  if (isDemoMode) {
    const promos = getLocalPromotions();
    let updated: Promotion;
    if (isEditing) {
      const idx = promos.findIndex(p => p.id === promoData.id);
      updated = {
        ...(promos[idx] || {}),
        ...promoData,
        updated_at: new Date().toISOString()
      } as Promotion;
      if (idx !== -1) promos[idx] = updated;
    } else {
      updated = {
        id: `promo-local-${Date.now()}`,
        title: promoData.title.trim(),
        description: promoData.description || '',
        promo_type: promoData.promo_type || 'bulk_pairs',
        min_pairs: Number(promoData.min_pairs) || 5,
        special_price_per_pair: promoData.special_price_per_pair !== undefined ? Number(promoData.special_price_per_pair) : 100,
        discount_value: promoData.discount_value !== undefined ? Number(promoData.discount_value) : 0,
        package_price: promoData.package_price !== undefined ? Number(promoData.package_price) : 0,
        is_active: promoData.is_active !== undefined ? promoData.is_active : true,
        highlight_badge: promoData.highlight_badge || null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      promos.unshift(updated);
    }
    saveLocalPromotions(promos);
    return updated;
  }

  try {
    let saved: Promotion;
    if (isEditing) {
      const { data, error } = await supabase
        .from('promotions')
        .update({
          title: promoData.title.trim(),
          description: promoData.description || null,
          promo_type: promoData.promo_type || 'bulk_pairs',
          min_pairs: Number(promoData.min_pairs) || 5,
          special_price_per_pair: promoData.special_price_per_pair !== undefined ? Number(promoData.special_price_per_pair) : 100,
          discount_value: promoData.discount_value !== undefined ? Number(promoData.discount_value) : 0,
          package_price: promoData.package_price !== undefined ? Number(promoData.package_price) : 0,
          is_active: promoData.is_active !== undefined ? promoData.is_active : true,
          highlight_badge: promoData.highlight_badge || null,
          updated_at: new Date().toISOString()
        })
        .eq('id', promoData.id)
        .select()
        .single();

      if (error) throw error;
      saved = data;
    } else {
      const { data, error } = await supabase
        .from('promotions')
        .insert([{
          title: promoData.title.trim(),
          description: promoData.description || null,
          promo_type: promoData.promo_type || 'bulk_pairs',
          min_pairs: Number(promoData.min_pairs) || 5,
          special_price_per_pair: promoData.special_price_per_pair !== undefined ? Number(promoData.special_price_per_pair) : 100,
          discount_value: promoData.discount_value !== undefined ? Number(promoData.discount_value) : 0,
          package_price: promoData.package_price !== undefined ? Number(promoData.package_price) : 0,
          is_active: promoData.is_active !== undefined ? promoData.is_active : true,
          highlight_badge: promoData.highlight_badge || null
        }])
        .select()
        .single();

      if (error) throw error;
      saved = data;
    }
    return saved;
  } catch (err) {
    console.warn('Error guardando promoción en Supabase, usando respaldo:', err);
    const promos = getLocalPromotions();
    let updated: Promotion;
    if (isEditing) {
      const idx = promos.findIndex(p => p.id === promoData.id);
      updated = {
        ...(promos[idx] || {}),
        ...promoData,
        updated_at: new Date().toISOString()
      } as Promotion;
      if (idx !== -1) promos[idx] = updated;
    } else {
      updated = {
        id: `promo-local-${Date.now()}`,
        title: promoData.title.trim(),
        description: promoData.description || '',
        promo_type: promoData.promo_type || 'bulk_pairs',
        min_pairs: Number(promoData.min_pairs) || 5,
        special_price_per_pair: promoData.special_price_per_pair !== undefined ? Number(promoData.special_price_per_pair) : 100,
        discount_value: promoData.discount_value !== undefined ? Number(promoData.discount_value) : 0,
        package_price: promoData.package_price !== undefined ? Number(promoData.package_price) : 0,
        is_active: promoData.is_active !== undefined ? promoData.is_active : true,
        highlight_badge: promoData.highlight_badge || null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      promos.unshift(updated);
    }
    saveLocalPromotions(promos);
    return updated;
  }
}

export async function togglePromotionActive(id: string, is_active: boolean): Promise<Promotion> {
  const promos = getLocalPromotions();
  const idx = promos.findIndex(p => p.id === id);
  if (idx !== -1) {
    promos[idx] = { ...promos[idx], is_active, updated_at: new Date().toISOString() };
    saveLocalPromotions(promos);
  }

  if (isDemoMode) {
    return promos[idx];
  }

  try {
    const { data, error } = await supabase
      .from('promotions')
      .update({ is_active, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data as Promotion;
  } catch (err) {
    console.warn('Error cambiando estado activo de promo en Supabase:', err);
    return idx !== -1 ? promos[idx] : ({ id, is_active } as any);
  }
}

export async function deletePromotion(id: string): Promise<void> {
  const promos = getLocalPromotions();
  const filtered = promos.filter(p => p.id !== id);
  saveLocalPromotions(filtered);

  if (isDemoMode) return;

  try {
    const { error } = await supabase.from('promotions').delete().eq('id', id);
    if (error) console.warn('Aviso borrando promoción en Supabase:', error.message);
  } catch (err) {
    console.warn('Error eliminando promoción en Supabase:', err);
  }
}

// ==========================================================
// GESTIÓN DE PORTAFOLIO Y EVIDENCIA DE CALIDAD (FOTOS TERMINADOS)
// ==========================================================

const INITIAL_DEMO_PORTFOLIO: PortfolioItem[] = [];

const DEMO_PORTFOLIO_IDS = new Set(['portfolio-1', 'portfolio-2', 'portfolio-3', 'portfolio-4']);

function getLocalPortfolio(): PortfolioItem[] {
  const local = localStorage.getItem(LOCAL_STORAGE_PORTFOLIO_KEY);
  if (!local) {
    return [];
  }
  try {
    const parsed = JSON.parse(local);
    if (!Array.isArray(parsed)) {
      return [];
    }
    // Filtrar los 4 ejemplos demostrativos antiguos si existían en el almacenamiento local del navegador
    const cleaned = parsed.filter(item => !DEMO_PORTFOLIO_IDS.has(item.id));
    if (cleaned.length !== parsed.length) {
      localStorage.setItem(LOCAL_STORAGE_PORTFOLIO_KEY, JSON.stringify(cleaned));
    }
    return cleaned;
  } catch {
    return [];
  }
}

function saveLocalPortfolio(items: PortfolioItem[]) {
  localStorage.setItem(LOCAL_STORAGE_PORTFOLIO_KEY, JSON.stringify(items));
}

export async function fetchPortfolioItems(onlyActive = false, onlyFeatured = false): Promise<PortfolioItem[]> {
  if (isDemoMode) {
    let items = getLocalPortfolio();
    if (onlyActive) items = items.filter(i => i.is_active);
    if (onlyFeatured) items = items.filter(i => i.is_featured);
    return [...items].sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
  }

  try {
    let query = supabase
      .from('portfolio_items')
      .select('*')
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (onlyActive) {
      query = query.eq('is_active', true);
    }
    if (onlyFeatured) {
      query = query.eq('is_featured', true);
    }

    const { data, error } = await query;
    if (error) throw error;
    if (data) {
      saveLocalPortfolio(data);
      return data as PortfolioItem[];
    }
    return [];
  } catch (err) {
    console.warn('Error al obtener portafolio de Supabase (usando respaldo local):', err);
    let items = getLocalPortfolio();
    if (onlyActive) items = items.filter(i => i.is_active);
    if (onlyFeatured) items = items.filter(i => i.is_featured);
    return items;
  }
}



export async function savePortfolioItem(itemData: Partial<PortfolioItem>): Promise<PortfolioItem> {
  if (!itemData.title?.trim()) {
    throw new Error('El nombre o modelo del trabajo es obligatorio');
  }
  if (!itemData.after_photo?.trim()) {
    throw new Error('La foto del resultado final es obligatoria');
  }

  const isEditing = Boolean(itemData.id && isUuid(itemData.id));

  if (isDemoMode) {
    const items = getLocalPortfolio();
    let updated: PortfolioItem;
    if (itemData.id) {
      const idx = items.findIndex(i => i.id === itemData.id);
      updated = {
        ...(items[idx] || {}),
        ...itemData,
        updated_at: new Date().toISOString()
      } as PortfolioItem;
      if (idx !== -1) items[idx] = updated;
    } else {
      updated = {
        id: `portfolio-local-${Date.now()}`,
        title: itemData.title.trim(),
        category: itemData.category || 'Limpieza Profunda',
        service_name: itemData.service_name || '',
        description: itemData.description || '',
        before_photo: itemData.before_photo || null,
        after_photo: itemData.after_photo.trim(),
        additional_photos: itemData.additional_photos || [],
        is_featured: itemData.is_featured !== undefined ? itemData.is_featured : false,
        display_order: itemData.display_order !== undefined ? Number(itemData.display_order) : items.length + 1,
        is_active: itemData.is_active !== undefined ? itemData.is_active : true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      items.unshift(updated);
    }
    saveLocalPortfolio(items);
    return updated;
  }

  try {
    let saved: PortfolioItem;
    if (isEditing) {
      const { data, error } = await supabase
        .from('portfolio_items')
        .update({
          title: itemData.title.trim(),
          category: itemData.category || 'Limpieza Profunda',
          service_name: itemData.service_name || null,
          description: itemData.description || null,
          before_photo: itemData.before_photo || null,
          after_photo: itemData.after_photo.trim(),
          additional_photos: itemData.additional_photos || [],
          is_featured: itemData.is_featured !== undefined ? itemData.is_featured : false,
          display_order: itemData.display_order !== undefined ? Number(itemData.display_order) : 0,
          is_active: itemData.is_active !== undefined ? itemData.is_active : true,
          updated_at: new Date().toISOString()
        })
        .eq('id', itemData.id)
        .select()
        .single();

      if (error) throw error;
      saved = data;
    } else {
      const { data, error } = await supabase
        .from('portfolio_items')
        .insert([{
          title: itemData.title.trim(),
          category: itemData.category || 'Limpieza Profunda',
          service_name: itemData.service_name || null,
          description: itemData.description || null,
          before_photo: itemData.before_photo || null,
          after_photo: itemData.after_photo.trim(),
          additional_photos: itemData.additional_photos || [],
          is_featured: itemData.is_featured !== undefined ? itemData.is_featured : false,
          display_order: itemData.display_order !== undefined ? Number(itemData.display_order) : 0,
          is_active: itemData.is_active !== undefined ? itemData.is_active : true
        }])
        .select()
        .single();

      if (error) throw error;
      saved = data;
    }

    // Actualizar también la copia local de respaldo
    const localItems = getLocalPortfolio().filter(i => i.id !== saved.id && i.id !== itemData.id);
    localItems.unshift(saved);
    saveLocalPortfolio(localItems);

    return saved;
  } catch (err: any) {
    console.error('Error guardando trabajo en Supabase:', err);
    throw new Error(err.message || 'Error al guardar en la base de datos de Supabase. Revisa si la tabla "portfolio_items" fue creada en Supabase.');
  }
}

export async function togglePortfolioActive(id: string, is_active: boolean): Promise<PortfolioItem> {
  const items = getLocalPortfolio();
  const idx = items.findIndex(i => i.id === id);
  if (idx !== -1) {
    items[idx] = { ...items[idx], is_active, updated_at: new Date().toISOString() };
    saveLocalPortfolio(items);
  }

  if (isDemoMode || !isUuid(id)) {
    return items[idx] || ({ id, is_active } as any);
  }

  try {
    const { data, error } = await supabase
      .from('portfolio_items')
      .update({ is_active, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data as PortfolioItem;
  } catch (err: any) {
    console.error('Error cambiando visibilidad de trabajo en Supabase:', err);
    throw new Error(err.message || 'Error al actualizar visibilidad en la base de datos');
  }
}

export async function togglePortfolioFeatured(id: string, is_featured: boolean): Promise<PortfolioItem> {
  const items = getLocalPortfolio();
  const idx = items.findIndex(i => i.id === id);
  if (idx !== -1) {
    items[idx] = { ...items[idx], is_featured, updated_at: new Date().toISOString() };
    saveLocalPortfolio(items);
  }

  if (isDemoMode || !isUuid(id)) {
    return items[idx] || ({ id, is_featured } as any);
  }

  try {
    const { data, error } = await supabase
      .from('portfolio_items')
      .update({ is_featured, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data as PortfolioItem;
  } catch (err: any) {
    console.error('Error cambiando destacado de trabajo en Supabase:', err);
    throw new Error(err.message || 'Error al actualizar destacado en la base de datos');
  }
}

export async function deletePortfolioItem(id: string): Promise<void> {
  const items = getLocalPortfolio();
  const filtered = items.filter(i => i.id !== id);
  saveLocalPortfolio(filtered);

  if (isDemoMode || !isUuid(id)) return;

  try {
    const { error } = await supabase.from('portfolio_items').delete().eq('id', id);
    if (error) throw error;
  } catch (err: any) {
    console.error('Error eliminando trabajo en Supabase:', err);
    throw new Error(err.message || 'Error al eliminar de la base de datos');
  }
}

// ==========================================
// 8. RESEÑAS Y SATISFACCIÓN DE CLIENTES (reviews)
// ==========================================

const INITIAL_DEMO_REVIEWS: Review[] = [
  {
    id: 'demo-review-1',
    order_id: 'demo-order-1',
    order_number: 'MC-000001',
    customer_name: 'Carlos Mendoza',
    customer_phone: '525512345678',
    rating: 5,
    comment: '¡El mejor servicio de limpieza de sneakers en la ciudad! Mis Jordan quedaron como nuevos, la gamuza impecable y un aroma súper fresco.',
    service_aspects: ['Limpieza Profunda', 'Cuidado de Materiales', 'Aroma Impecable', 'Puntualidad'],
    would_recommend: true,
    is_published: true,
    is_featured: true,
    created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
    updated_at: new Date(Date.now() - 86400000 * 3).toISOString()
  },
  {
    id: 'demo-review-2',
    order_id: 'demo-order-2',
    order_number: 'MC-000002',
    customer_name: 'Andrea Domínguez',
    customer_phone: '525587654321',
    rating: 5,
    comment: 'Superaron mis expectativas por completo. El blanqueamiento de suela quedó perfecto y la atención por WhatsApp fue rapidísima.',
    service_aspects: ['Blanqueamiento de Suelas', 'Atención Rápida', 'Excelente Trato'],
    would_recommend: true,
    is_published: true,
    is_featured: true,
    created_at: new Date(Date.now() - 86400000 * 1).toISOString(),
    updated_at: new Date(Date.now() - 86400000 * 1).toISOString()
  }
];

function getLocalReviews(): Review[] {
  const saved = localStorage.getItem(LOCAL_STORAGE_REVIEWS_KEY);
  if (saved !== null) {
    try {
      return JSON.parse(saved);
    } catch {
      // ignore
    }
  }
  localStorage.setItem(LOCAL_STORAGE_REVIEWS_KEY, JSON.stringify(INITIAL_DEMO_REVIEWS));
  return INITIAL_DEMO_REVIEWS;
}

function saveLocalReviews(items: Review[]) {
  localStorage.setItem(LOCAL_STORAGE_REVIEWS_KEY, JSON.stringify(items));
}

export async function fetchReviews(onlyPublished = false, onlyFeatured = false): Promise<Review[]> {
  if (isDemoMode) {
    let items = getLocalReviews();
    if (onlyPublished) {
      items = items.filter(i => i.is_published !== false);
    }
    if (onlyFeatured) {
      items = items.filter(i => i.is_featured === true);
    }
    return items.sort((a, b) => new Date(b.created_at || '').getTime() - new Date(a.created_at || '').getTime());
  }

  try {
    let query = supabase
      .from('reviews')
      .select('*')
      .order('created_at', { ascending: false });

    if (onlyPublished) {
      query = query.eq('is_published', true);
    }
    if (onlyFeatured) {
      query = query.eq('is_featured', true);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data || []) as Review[];
  } catch (err) {
    console.warn('Error cargando reseñas de Supabase, usando respaldo local:', err);
    let items = getLocalReviews();
    if (onlyPublished) {
      items = items.filter(i => i.is_published !== false);
    }
    if (onlyFeatured) {
      items = items.filter(i => i.is_featured === true);
    }
    return items;
  }
}

export async function fetchReviewByOrderId(orderId: string): Promise<Review | null> {
  const items = getLocalReviews();
  const localMatch = items.find(r => r.order_id === orderId) || null;

  if (isDemoMode || !isUuid(orderId)) {
    return localMatch;
  }

  try {
    const { data, error } = await supabase
      .from('reviews')
      .select('*')
      .eq('order_id', orderId)
      .maybeSingle();

    if (error) throw error;
    if (data) return data as Review;
    return localMatch;
  } catch (err) {
    console.warn('Error buscando reseña por order_id:', err);
    return localMatch;
  }
}

export async function fetchReviewByOrderNumber(orderNumber: string): Promise<Review | null> {
  const items = getLocalReviews();
  const localMatch = items.find(r => r.order_number?.toLowerCase() === orderNumber.toLowerCase()) || null;

  if (isDemoMode) {
    return localMatch;
  }

  try {
    const { data, error } = await supabase
      .from('reviews')
      .select('*')
      .eq('order_number', orderNumber)
      .maybeSingle();

    if (error) throw error;
    if (data) return data as Review;
    return localMatch;
  } catch (err) {
    console.warn('Error buscando reseña por order_number:', err);
    return localMatch;
  }
}

export async function createReview(
  reviewData: Omit<Review, 'id' | 'created_at' | 'updated_at'>
): Promise<Review> {
  const fallbackId = `review-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const newReview: Review = {
    ...reviewData,
    id: fallbackId,
    service_name: reviewData.service_name || undefined,
    service_aspects: reviewData.service_aspects || [],
    would_recommend: reviewData.would_recommend !== false,
    is_published: reviewData.is_published !== false,
    is_featured: reviewData.is_featured || false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  // Guardar siempre en localstorage
  const localItems = getLocalReviews();
  const existingIdx = localItems.findIndex(
    r => (reviewData.order_id && r.order_id === reviewData.order_id) || 
         (reviewData.order_number && r.order_number === reviewData.order_number && !reviewData.order_number.startsWith('HIST-'))
  );
  if (existingIdx !== -1) {
    localItems[existingIdx] = { ...localItems[existingIdx], ...newReview, id: localItems[existingIdx].id || fallbackId };
  } else {
    localItems.unshift(newReview);
  }
  saveLocalReviews(localItems);

  if (isDemoMode) {
    return newReview;
  }

  try {
    const payload: any = {
      order_number: reviewData.order_number,
      customer_name: reviewData.customer_name,
      customer_phone: reviewData.customer_phone || null,
      service_name: reviewData.service_name || null,
      rating: reviewData.rating,
      comment: reviewData.comment || null,
      service_aspects: reviewData.service_aspects || [],
      would_recommend: reviewData.would_recommend !== false,
      is_published: reviewData.is_published !== false,
      is_featured: reviewData.is_featured || false
    };

    if (reviewData.order_id && isUuid(reviewData.order_id)) {
      payload.order_id = reviewData.order_id;
    }

    let insertResult = await supabase
      .from('reviews')
      .insert([payload])
      .select()
      .single();

    // Si falló por falta de la columna service_name, reintentar sin ella
    if (insertResult.error && insertResult.error.message?.includes('service_name')) {
      delete payload.service_name;
      insertResult = await supabase
        .from('reviews')
        .insert([payload])
        .select()
        .single();
    }

    if (insertResult.error) throw insertResult.error;
    const data = insertResult.data;

    if (data?.id) {
      // Actualizar ID local con el ID de Supabase
      const updatedLocal = getLocalReviews().map(r => 
        (r.id === fallbackId || r.order_number === reviewData.order_number) ? { ...r, id: data.id } : r
      );
      saveLocalReviews(updatedLocal);
    }
    return (data || newReview) as Review;
  } catch (err: any) {
    console.warn('Aviso al insertar reseña en Supabase (se guardó copia local):', err);
    return newReview;
  }
}

export function generatePastReviewWhatsAppShareLink(customUrl?: string, customPhone?: string): string {
  const url = customUrl || `${window.location.origin}/dejar-resena`;
  const text = `¡Hola! 👋✨ En *Mr. Clean Sneakers* queremos agradecerte por confiar en nosotros para el cuidado de tu calzado.\n\nNos encantaría conocer tu experiencia. ¿Nos podrías regalar una breve reseña de 30 segundos? Sólo te pedirá tu nombre y el servicio realizado:\n👉 ${url}\n\n¡Muchas gracias por tu apoyo! ⭐👟`;
  
  if (customPhone) {
    const cleanPhone = customPhone.replace(/[^0-9]/g, '');
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
  }
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export async function toggleReviewPublished(identifier: string, is_published: boolean): Promise<Review> {
  const items = getLocalReviews();
  const idx = items.findIndex(i => i.id === identifier || i.order_number === identifier);
  let updatedItem: Review | null = null;
  if (idx !== -1) {
    items[idx] = { ...items[idx], is_published, updated_at: new Date().toISOString() };
    updatedItem = items[idx];
    saveLocalReviews(items);
  }

  if (isDemoMode) {
    return updatedItem || ({ id: identifier, is_published } as any);
  }

  try {
    if (isUuid(identifier)) {
      const { data, error } = await supabase
        .from('reviews')
        .update({ is_published, updated_at: new Date().toISOString() })
        .eq('id', identifier)
        .select()
        .single();
      if (error) console.warn('Aviso actualizando reseña en Supabase por ID:', error.message);
      if (data) return data as Review;
    } else {
      const { data, error } = await supabase
        .from('reviews')
        .update({ is_published, updated_at: new Date().toISOString() })
        .eq('order_number', identifier)
        .select()
        .single();
      if (error) console.warn('Aviso actualizando reseña en Supabase por Orden:', error.message);
      if (data) return data as Review;
    }
  } catch (err: any) {
    console.warn('Advertencia actualizando reseña en Supabase:', err);
  }
  return updatedItem || ({ id: identifier, is_published } as any);
}

export async function toggleReviewFeatured(identifier: string, is_featured: boolean): Promise<Review> {
  const items = getLocalReviews();
  const idx = items.findIndex(i => i.id === identifier || i.order_number === identifier);
  let updatedItem: Review | null = null;
  if (idx !== -1) {
    items[idx] = { ...items[idx], is_featured, updated_at: new Date().toISOString() };
    updatedItem = items[idx];
    saveLocalReviews(items);
  }

  if (isDemoMode) {
    return updatedItem || ({ id: identifier, is_featured } as any);
  }

  try {
    if (isUuid(identifier)) {
      const { data, error } = await supabase
        .from('reviews')
        .update({ is_featured, updated_at: new Date().toISOString() })
        .eq('id', identifier)
        .select()
        .single();
      if (error) console.warn('Aviso actualizando destacado de reseña en Supabase por ID:', error.message);
      if (data) return data as Review;
    } else {
      const { data, error } = await supabase
        .from('reviews')
        .update({ is_featured, updated_at: new Date().toISOString() })
        .eq('order_number', identifier)
        .select()
        .single();
      if (error) console.warn('Aviso actualizando destacado de reseña en Supabase por Orden:', error.message);
      if (data) return data as Review;
    }
  } catch (err: any) {
    console.warn('Advertencia actualizando destacado de reseña en Supabase:', err);
  }
  return updatedItem || ({ id: identifier, is_featured } as any);
}

export async function deleteReview(identifier: string): Promise<void> {
  const items = getLocalReviews();
  const filtered = items.filter(i => i.id !== identifier && i.order_number !== identifier);
  saveLocalReviews(filtered);

  if (isDemoMode) return;

  try {
    if (isUuid(identifier)) {
      const { error } = await supabase.from('reviews').delete().eq('id', identifier);
      if (error) console.warn('Aviso eliminando reseña en Supabase por ID:', error.message);
    } else {
      const { error } = await supabase.from('reviews').delete().eq('order_number', identifier);
      if (error) console.warn('Aviso eliminando reseña en Supabase por Orden:', error.message);
    }
  } catch (err: any) {
    console.warn('Advertencia eliminando reseña en Supabase:', err);
  }
}

// ==========================================================
// LOYALTY CARD (TARJETA DE SELLOS DIGITAL)
// 1 sello por orden entregada | 5 sellos = 1 limpieza básica gratis
// ==========================================================

function generateLoyaltyToken(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = 'MCL-';
  for (let i = 0; i < 10; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function normalizePhoneDigits(phone?: string): string {
  return (phone || '').replace(/\D/g, '');
}

function phonesMatch(a?: string, b?: string): boolean {
  const da = normalizePhoneDigits(a);
  const db = normalizePhoneDigits(b);
  if (!da || !db) return false;
  if (da === db) return true;
  if (da.length >= 10 && db.length >= 10) {
    return da.slice(-10) === db.slice(-10);
  }
  return false;
}

function getLocalLoyaltyTransactions(): LoyaltyTransaction[] {
  const data = localStorage.getItem(LOCAL_STORAGE_LOYALTY_TX_KEY);
  if (data) {
    try {
      return JSON.parse(data);
    } catch {}
  }
  return [];
}

function saveLocalLoyaltyTransactions(txs: LoyaltyTransaction[]): void {
  localStorage.setItem(LOCAL_STORAGE_LOYALTY_TX_KEY, JSON.stringify(txs));
}

function hydrateCustomerLoyalty(c: Customer): Customer {
  return {
    ...c,
    loyalty_token: c.loyalty_token || generateLoyaltyToken(),
    stamps_balance: typeof c.stamps_balance === 'number' ? c.stamps_balance : 0,
    total_stamps_earned: typeof c.total_stamps_earned === 'number' ? c.total_stamps_earned : 0,
    rewards_redeemed: typeof c.rewards_redeemed === 'number' ? c.rewards_redeemed : 0
  };
}

export async function ensureCustomerLoyaltyRecord(
  name: string,
  phone: string
): Promise<Customer | null> {
  if (!phone?.trim()) return null;

  if (isDemoMode) {
    const custs = getLocalCustomers();
    let idx = custs.findIndex(c => phonesMatch(c.phone, phone));
    if (idx !== -1) {
      const hydrated = hydrateCustomerLoyalty(custs[idx]);
      custs[idx] = hydrated;
      saveLocalCustomers(custs);
      return hydrated;
    }
    const created: Customer = {
      id: `cust-${Date.now()}`,
      name: name.trim() || 'Cliente',
      phone: phone.trim(),
      loyalty_token: generateLoyaltyToken(),
      stamps_balance: 0,
      total_stamps_earned: 0,
      rewards_redeemed: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    custs.push(created);
    saveLocalCustomers(custs);
    return created;
  }

  try {
    // Buscar por teléfono exacto primero y luego por coincidencia de últimos 10 dígitos (sin espacios/guiones)
    const { data: exactMatch } = await supabase
      .from('customers')
      .select('*')
      .eq('phone', phone.trim())
      .maybeSingle();

    let existing: Customer | undefined = (exactMatch as Customer) || undefined;

    if (!existing) {
      const { data: allCustomers } = await supabase
        .from('customers')
        .select('*');
      existing = (allCustomers || []).find((c: Customer) => phonesMatch(c.phone, phone));
    }
    if (existing) {
      if (!existing.loyalty_token) {
        const token = generateLoyaltyToken();
        const { data: updated } = await supabase
          .from('customers')
          .update({ loyalty_token: token })
          .eq('id', existing.id)
          .select()
          .single();
        return (updated as Customer) || { ...existing, loyalty_token: token };
      }
      return existing as Customer;
    }

    // Crear cliente nuevo con su Loyalty Card en 0
    const { data: inserted, error } = await supabase
      .from('customers')
      .insert([{
        name: name.trim() || 'Cliente',
        phone: phone.trim(),
        loyalty_token: generateLoyaltyToken(),
        stamps_balance: 0,
        total_stamps_earned: 0,
        rewards_redeemed: 0
      }])
      .select()
      .single();

    if (error) {
      console.warn('No se pudo crear cliente para loyalty:', error.message);
      return null;
    }
    return inserted as Customer;
  } catch (err) {
    console.warn('Error en ensureCustomerLoyaltyRecord:', err);
    return null;
  }
}

export async function awardLoyaltyStampForOrder(
  order: Pick<Order, 'id' | 'order_number' | 'customer_name' | 'customer_phone'>
): Promise<{ awarded: boolean; customer: Customer | null }> {
  const customer = await ensureCustomerLoyaltyRecord(order.customer_name, order.customer_phone);
  if (!customer || !customer.id) {
    return { awarded: false, customer: null };
  }

  if (isDemoMode) {
    const txs = getLocalLoyaltyTransactions();
    const alreadyAwarded = txs.some(tx => tx.order_id === order.id && tx.type === 'earn');
    if (alreadyAwarded) {
      return { awarded: false, customer };
    }

    const newTx: LoyaltyTransaction = {
      id: `ltx-${Date.now()}`,
      customer_id: customer.id,
      order_id: order.id,
      type: 'earn',
      stamps: 1,
      note: `Orden #${order.order_number} entregada`,
      created_at: new Date().toISOString()
    };
    txs.unshift(newTx);
    saveLocalLoyaltyTransactions(txs);

    const custs = getLocalCustomers();
    const idx = custs.findIndex(c => c.id === customer.id);
    if (idx !== -1) {
      const updated = hydrateCustomerLoyalty(custs[idx]);
      updated.stamps_balance = (updated.stamps_balance || 0) + 1;
      updated.total_stamps_earned = (updated.total_stamps_earned || 0) + 1;
      updated.updated_at = new Date().toISOString();
      custs[idx] = updated;
      saveLocalCustomers(custs);
      return { awarded: true, customer: updated };
    }
    return { awarded: true, customer };
  }

  try {
    // Verificar si ya se otorgó sello por esta orden
    const { data: existingTx } = await supabase
      .from('loyalty_transactions')
      .select('id')
      .eq('order_id', order.id)
      .eq('type', 'earn')
      .maybeSingle();

    if (existingTx) {
      return { awarded: false, customer };
    }

    // Insertar transacción (el índice único uq_loyalty_earn_per_order evita duplicados)
    const { error: txError } = await supabase
      .from('loyalty_transactions')
      .insert([{
        customer_id: customer.id,
        order_id: order.id,
        type: 'earn',
        stamps: 1,
        note: `Orden #${order.order_number} entregada`
      }]);

    if (txError) {
      // Si es violación de unique constraint (23505), ya se había otorgado
      if (txError.code === '23505') {
        return { awarded: false, customer };
      }
      throw txError;
    }

    const nextBalance = (customer.stamps_balance || 0) + 1;
    const nextTotal = (customer.total_stamps_earned || 0) + 1;

    const { data: updatedCustomer, error: updError } = await supabase
      .from('customers')
      .update({
        stamps_balance: nextBalance,
        total_stamps_earned: nextTotal
      })
      .eq('id', customer.id)
      .select()
      .single();

    if (updError) throw updError;
    return { awarded: true, customer: updatedCustomer as Customer };
  } catch (err) {
    console.warn('Error otorgando sello de lealtad:', err);
    return { awarded: false, customer };
  }
}

export async function fetchLoyaltyCardByToken(
  token: string
): Promise<{ customer: Customer; transactions: LoyaltyTransaction[] } | null> {
  if (!token?.trim()) return null;

  if (isDemoMode) {
    const custs = getLocalCustomers().map(hydrateCustomerLoyalty);
    const found = custs.find(c => c.loyalty_token === token);
    if (!found || !found.id) return null;
    const txs = getLocalLoyaltyTransactions().filter(tx => tx.customer_id === found.id);
    return { customer: found, transactions: txs };
  }

  try {
    const { data: customer, error } = await supabase
      .from('customers')
      .select('*')
      .eq('loyalty_token', token)
      .single();

    if (error || !customer) return null;

    const { data: txs } = await supabase
      .from('loyalty_transactions')
      .select('*')
      .eq('customer_id', customer.id)
      .order('created_at', { ascending: false })
      .limit(50);

    return {
      customer: customer as Customer,
      transactions: (txs || []) as LoyaltyTransaction[]
    };
  } catch (err) {
    console.error('Error cargando Loyalty Card por token:', err);
    return null;
  }
}

export async function fetchLoyaltyCardByPhone(
  phone: string,
  fallbackName?: string
): Promise<{ customer: Customer; transactions: LoyaltyTransaction[] } | null> {
  if (!phone?.trim()) return null;

  const customer = await ensureCustomerLoyaltyRecord(fallbackName || 'Cliente', phone);
  if (!customer || !customer.id) return null;

  if (isDemoMode) {
    const txs = getLocalLoyaltyTransactions().filter(tx => tx.customer_id === customer.id);
    return { customer, transactions: txs };
  }

  try {
    const { data: txs } = await supabase
      .from('loyalty_transactions')
      .select('*')
      .eq('customer_id', customer.id)
      .order('created_at', { ascending: false })
      .limit(20);

    return {
      customer,
      transactions: (txs || []) as LoyaltyTransaction[]
    };
  } catch {
    return { customer, transactions: [] };
  }
}

export async function redeemLoyaltyReward(
  customerId: string,
  orderId?: string,
  note?: string
): Promise<Customer> {
  if (isDemoMode) {
    const custs = getLocalCustomers();
    const idx = custs.findIndex(c => c.id === customerId);
    if (idx === -1) throw new Error('Cliente no encontrado');
    const current = hydrateCustomerLoyalty(custs[idx]);
    if ((current.stamps_balance || 0) < LOYALTY_STAMPS_GOAL) {
      throw new Error(`El cliente necesita al menos ${LOYALTY_STAMPS_GOAL} sellos para canjear.`);
    }
    current.stamps_balance = (current.stamps_balance || 0) - LOYALTY_STAMPS_GOAL;
    current.rewards_redeemed = (current.rewards_redeemed || 0) + 1;
    current.updated_at = new Date().toISOString();
    custs[idx] = current;
    saveLocalCustomers(custs);

    const txs = getLocalLoyaltyTransactions();
    txs.unshift({
      id: `ltx-${Date.now()}`,
      customer_id: customerId,
      order_id: orderId || null,
      type: 'redeem',
      stamps: -LOYALTY_STAMPS_GOAL,
      note: note || `Canje: ${LOYALTY_REWARD_LABEL}`,
      created_at: new Date().toISOString()
    });
    saveLocalLoyaltyTransactions(txs);
    return current;
  }

  const { data: customer, error: fetchErr } = await supabase
    .from('customers')
    .select('*')
    .eq('id', customerId)
    .single();

  if (fetchErr || !customer) throw new Error('Cliente no encontrado');
  const currentBalance = customer.stamps_balance || 0;
  if (currentBalance < LOYALTY_STAMPS_GOAL) {
    throw new Error(`El cliente necesita al menos ${LOYALTY_STAMPS_GOAL} sellos para canjear.`);
  }

  const { error: txErr } = await supabase
    .from('loyalty_transactions')
    .insert([{
      customer_id: customerId,
      order_id: orderId || null,
      type: 'redeem',
      stamps: -LOYALTY_STAMPS_GOAL,
      note: note || `Canje: ${LOYALTY_REWARD_LABEL}`
    }]);

  if (txErr) throw txErr;

  const { data: updated, error: updErr } = await supabase
    .from('customers')
    .update({
      stamps_balance: currentBalance - LOYALTY_STAMPS_GOAL,
      rewards_redeemed: (customer.rewards_redeemed || 0) + 1
    })
    .eq('id', customerId)
    .select()
    .single();

  if (updErr) throw updErr;
  return updated as Customer;
}

export async function adjustLoyaltyStamps(
  customerId: string,
  delta: number,
  note?: string
): Promise<Customer> {
  if (delta === 0) throw new Error('El ajuste debe ser distinto de 0');
  const txType: LoyaltyTransactionType = delta > 0 ? 'manual_add' : 'manual_remove';

  if (isDemoMode) {
    const custs = getLocalCustomers();
    const idx = custs.findIndex(c => c.id === customerId);
    if (idx === -1) throw new Error('Cliente no encontrado');
    const current = hydrateCustomerLoyalty(custs[idx]);
    const nextBalance = Math.max(0, (current.stamps_balance || 0) + delta);
    current.stamps_balance = nextBalance;
    if (delta > 0) {
      current.total_stamps_earned = (current.total_stamps_earned || 0) + delta;
    }
    current.updated_at = new Date().toISOString();
    custs[idx] = current;
    saveLocalCustomers(custs);

    const txs = getLocalLoyaltyTransactions();
    txs.unshift({
      id: `ltx-${Date.now()}`,
      customer_id: customerId,
      order_id: null,
      type: txType,
      stamps: delta,
      note: note || (delta > 0 ? 'Ajuste manual (+1 sello)' : 'Ajuste manual (-1 sello)'),
      created_at: new Date().toISOString()
    });
    saveLocalLoyaltyTransactions(txs);
    return current;
  }

  const { data: customer, error: fetchErr } = await supabase
    .from('customers')
    .select('*')
    .eq('id', customerId)
    .single();

  if (fetchErr || !customer) throw new Error('Cliente no encontrado');
  const currentBalance = customer.stamps_balance || 0;
  const nextBalance = Math.max(0, currentBalance + delta);
  const actualDelta = nextBalance - currentBalance;
  if (actualDelta === 0) return customer as Customer;

  const { error: txErr } = await supabase
    .from('loyalty_transactions')
    .insert([{
      customer_id: customerId,
      order_id: null,
      type: txType,
      stamps: actualDelta,
      note: note || (actualDelta > 0 ? `Ajuste manual (+${actualDelta} sello)` : `Ajuste manual (${actualDelta} sello)`)
    }]);

  if (txErr) throw txErr;

  const { data: updated, error: updErr } = await supabase
    .from('customers')
    .update({
      stamps_balance: nextBalance,
      total_stamps_earned: actualDelta > 0
        ? (customer.total_stamps_earned || 0) + actualDelta
        : (customer.total_stamps_earned || 0)
    })
    .eq('id', customerId)
    .select()
    .single();

  if (updErr) throw updErr;
  return updated as Customer;
}

export function generateLoyaltyWhatsAppLink(customer: Customer): string {
  let cleanPhone = normalizePhoneDigits(customer.phone);
  if (cleanPhone.length === 10) {
    cleanPhone = '52' + cleanPhone;
  }
  const stamps = customer.stamps_balance || 0;
  const cardUrl = `${window.location.origin}/tarjeta/${customer.loyalty_token}`;
  const remaining = Math.max(0, LOYALTY_STAMPS_GOAL - stamps);
  const statusLine =
    stamps >= LOYALTY_STAMPS_GOAL
      ? `¡Felicidades! Ya completaste tus ${LOYALTY_STAMPS_GOAL} sellos y tienes disponible: ${LOYALTY_REWARD_LABEL} en tu próxima orden.`
      : `Llevas ${stamps} de ${LOYALTY_STAMPS_GOAL} sellos (te faltan ${remaining} para tu ${LOYALTY_REWARD_LABEL}).`;

  const text = `MR CLEAN SNEAKERS\n\nHola ${customer.name}, te compartimos tu Loyalty Card digital.\n\n${statusLine}\n\nConsulta tus sellos y tu código QR personal aquí:\n${cardUrl}`;
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}






