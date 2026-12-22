-- ==========================================================
-- MR CLEAN SNEAKERS — MIGRACIÓN DE LOYALTY CARD (TARJETA DE SELLOS)
-- Regla: 1 sello por orden entregada | 5 sellos = 1 limpieza básica gratis
-- Empezando desde 0 a partir de las órdenes entregadas desde hoy.
-- (Copia y pega este archivo en el SQL Editor de Supabase)
-- ==========================================================

-- 1. Función para generar token único de Loyalty Card (prefijo MCL-)
CREATE OR REPLACE FUNCTION public.generate_loyalty_token()
RETURNS TEXT AS $$
DECLARE
  chars TEXT := 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  result TEXT := 'MCL-';
  i INTEGER;
BEGIN
  FOR i IN 1..10 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
  END LOOP;
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- 2. Agregar columnas de Loyalty Card a public.customers
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS loyalty_token TEXT UNIQUE DEFAULT public.generate_loyalty_token(),
  ADD COLUMN IF NOT EXISTS stamps_balance INTEGER NOT NULL DEFAULT 0 CHECK (stamps_balance >= 0),
  ADD COLUMN IF NOT EXISTS total_stamps_earned INTEGER NOT NULL DEFAULT 0 CHECK (total_stamps_earned >= 0),
  ADD COLUMN IF NOT EXISTS rewards_redeemed INTEGER NOT NULL DEFAULT 0 CHECK (rewards_redeemed >= 0);

-- Asignar loyalty_token a clientes existentes que aún no tengan uno (sellos inician en 0)
UPDATE public.customers
SET loyalty_token = public.generate_loyalty_token()
WHERE loyalty_token IS NULL;

-- Asegurar NOT NULL después de poblar registros existentes
ALTER TABLE public.customers
  ALTER COLUMN loyalty_token SET NOT NULL;

-- 3. Tabla de historial de movimientos de sellos (auditoría e idempotencia)
CREATE TABLE IF NOT EXISTS public.loyalty_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK (type IN ('earn', 'redeem', 'manual_add', 'manual_remove')),
  stamps INTEGER NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Índices de rendimiento e idempotencia
CREATE INDEX IF NOT EXISTS idx_customers_loyalty_token
  ON public.customers(loyalty_token);

CREATE INDEX IF NOT EXISTS idx_loyalty_transactions_customer_created
  ON public.loyalty_transactions(customer_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_loyalty_transactions_order_id
  ON public.loyalty_transactions(order_id)
  WHERE order_id IS NOT NULL;

-- Garantiza que una misma orden nunca otorgue más de 1 sello aunque cambie de estado varias veces
CREATE UNIQUE INDEX IF NOT EXISTS uq_loyalty_earn_per_order
  ON public.loyalty_transactions(order_id)
  WHERE type = 'earn' AND order_id IS NOT NULL;

-- 5. Seguridad: Row Level Security (RLS)
-- Clientes (anon) solo pueden leer su historial; solo el admin autenticado puede escribir.
ALTER TABLE public.loyalty_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public full control on loyalty_transactions" ON public.loyalty_transactions;
DROP POLICY IF EXISTS "Public read loyalty_transactions" ON public.loyalty_transactions;
DROP POLICY IF EXISTS "Authenticated manage loyalty_transactions" ON public.loyalty_transactions;

CREATE POLICY "Public read loyalty_transactions"
  ON public.loyalty_transactions FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Authenticated manage loyalty_transactions"
  ON public.loyalty_transactions FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

REVOKE ALL ON public.loyalty_transactions FROM anon;
GRANT SELECT ON public.loyalty_transactions TO anon;
GRANT ALL ON public.loyalty_transactions TO authenticated;
