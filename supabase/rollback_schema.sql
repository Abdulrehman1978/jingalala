-- Run this if you need to start over
DROP TABLE IF EXISTS activity_logs CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS invoices CASCADE;
DROP TABLE IF EXISTS engagement_comments CASCADE;
DROP TABLE IF EXISTS documents CASCADE;
DROP TABLE IF EXISTS tasks CASCADE;
DROP TABLE IF EXISTS document_requests CASCADE;
DROP TABLE IF EXISTS engagement_internal_notes CASCADE;
DROP TABLE IF EXISTS engagements CASCADE;
DROP TABLE IF EXISTS service_document_templates CASCADE;
DROP TABLE IF EXISTS services CASCADE;
DROP TABLE IF EXISTS clients CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;
DROP TABLE IF EXISTS firms CASCADE;

DROP VIEW IF EXISTS engagement_progress;
DROP VIEW IF EXISTS invoices_with_status;
DROP VIEW IF EXISTS admin_dashboard_stats;

DROP FUNCTION IF EXISTS create_engagement_with_templates CASCADE;
DROP FUNCTION IF EXISTS validate_document_path CASCADE;
DROP FUNCTION IF EXISTS current_user_firm CASCADE;
DROP FUNCTION IF EXISTS current_user_role CASCADE;
DROP FUNCTION IF EXISTS generate_invoice_number CASCADE;
DROP FUNCTION IF EXISTS log_document_status_change CASCADE;
DROP FUNCTION IF EXISTS log_engagement_status_change CASCADE;
DROP FUNCTION IF EXISTS update_updated_at CASCADE;

DROP SEQUENCE IF EXISTS invoice_number_seq;

DROP TYPE IF EXISTS recurring_frequency;
DROP TYPE IF EXISTS payment_method;
DROP TYPE IF EXISTS notification_type;
DROP TYPE IF EXISTS invoice_status;
DROP TYPE IF EXISTS document_status;
DROP TYPE IF EXISTS task_status;
DROP TYPE IF EXISTS engagement_status;
DROP TYPE IF EXISTS user_role;
