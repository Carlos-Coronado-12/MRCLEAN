-- ==========================================================
-- MR CLEAN SNEAKERS — MODO VACACIONES (BLOQUEO DE FECHAS EN /agendar)
-- Bloquea fechas del 21 de diciembre al 4 de enero y permite
-- apartar recolecciones a partir del 5 de enero.
-- (Copia y pega este archivo en el SQL Editor de Supabase)
-- ==========================================================

ALTER TABLE public.business_settings
  ADD COLUMN IF NOT EXISTS vacation_mode BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS vacation_start_date DATE,
  ADD COLUMN IF NOT EXISTS vacation_end_date DATE,
  ADD COLUMN IF NOT EXISTS vacation_message TEXT;

-- Activar el bloqueo inicial para las vacaciones del 21 dic al 4 ene
UPDATE public.business_settings
SET
  vacation_mode = TRUE,
  vacation_start_date = '2026-12-21',
  vacation_end_date = '2027-01-04',
  vacation_message = 'Estaremos de vacaciones del 21 de diciembre al 4 de enero. Ya puedes apartar tu recolección a partir del 5 de enero.'
WHERE vacation_start_date IS NULL;
