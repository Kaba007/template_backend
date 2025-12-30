-- Migration: Add EU-specific fields to invoices table
-- Date: 2025-01-15
-- Description: Adds fields for EU VAT calculations, reverse charge, and export declarations

-- Add new columns to invoices table
ALTER TABLE invoices
ADD COLUMN IF NOT EXISTS customer_vat_id_validated BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS customer_country_code VARCHAR(2),
ADD COLUMN IF NOT EXISTS reverse_charge_note TEXT,
ADD COLUMN IF NOT EXISTS export_declaration TEXT;

-- Add comment to columns
COMMENT ON COLUMN invoices.customer_vat_id_validated IS 'Was customer VAT ID validated in VIES system?';
COMMENT ON COLUMN invoices.customer_country_code IS 'ISO 2-letter country code of customer (CZ, DE, US...)';
COMMENT ON COLUMN invoices.reverse_charge_note IS 'Reverse charge note for EU B2B transactions';
COMMENT ON COLUMN invoices.export_declaration IS 'Export declaration for non-EU exports';

-- Add index for faster queries by country
CREATE INDEX IF NOT EXISTS idx_invoices_customer_country ON invoices(customer_country_code);

-- Add index for VAT mode + country (common query pattern)
CREATE INDEX IF NOT EXISTS idx_invoices_vat_mode_country ON invoices(vat_mode, customer_country_code);

-- Migration complete
-- Note: Existing invoices will have NULL values for new fields
-- Run invoice recalculation if needed: POST /api/invoices/{id}/recalculate
