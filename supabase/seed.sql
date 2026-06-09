-- Insert default firm
insert into firms (id, name, email, phone, upi_id)
values (
'00000000-0000-0000-0000-000000000001',
'TaxZone Consultancy',
'info@taxzone.in',
'+919876543210',
'taxzone@upi'
) on conflict do nothing;

-- Insert default admin user (use actual email for testing)
-- Note: This user must be created in Supabase Auth dashboard first
-- insert into profiles (id, full_name, phone, role, firm_id)
-- values (
-- '<ADMIN_USER_UUID_FROM_AUTH>',
-- 'Admin User',
-- '+919876543210',
-- 'admin',
-- '00000000-0000-0000-0000-000000000001'
-- );

-- Insert services
insert into services (id, firm_id, name, description, base_price, sac_code) values
('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'ITR Filing (Individual)', 'Income Tax Return for salaried/individual', 1500, '998213'),
('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'ITR Filing (Business/Firm)', 'Income Tax Return for business/professional', 5000, '998213'),
('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'GST Registration', 'New GST registration', 3000, '998213'),
('10000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', 'GST Return Filing (Monthly)', 'GSTR-1 and GSTR-3B', 2000, '998213'),
('10000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000001', 'GST Return Filing (Quarterly)', 'GSTR-1 and GSTR-3B quarterly', 1500, '998213'),
('10000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000001', 'Company Registration (Pvt Ltd)', 'Private Limited Company incorporation', 15000, '998213'),
('10000000-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000001', 'Company Registration (LLP)', 'Limited Liability Partnership registration', 12000, '998213'),
('10000000-0000-0000-0000-000000000008', '00000000-0000-0000-0000-000000000001', 'ROC Annual Filing', 'Annual return and financial statements', 8000, '998213'),
('10000000-0000-0000-0000-000000000009', '00000000-0000-0000-0000-000000000001', 'Gumasta / Shop Act License', 'Shop and establishment license', 2500, '998213'),
('10000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000001', 'TDS Return Filing', 'Quarterly TDS return', 3000, '998213'),
('10000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000001', 'Accounting & Bookkeeping', 'Monthly accounting services', 5000, '998213'),
('10000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'MSME Registration', 'Udyam registration', 1000, '998213'),
('10000000-0000-0000-0000-000000000013', '00000000-0000-0000-0000-000000000001', 'FSSAI License', 'Food business license', 3500, '998213'),
('10000000-0000-0000-0000-000000000014', '00000000-0000-0000-0000-000000000001', 'Income Tax Notice Handling', 'Response to IT notices', 5000, '998213')
on conflict do nothing;

-- Insert document templates for ITR Individual
insert into service_document_templates (service_id, title, description, is_required, allowed_file_types, sort_order)
select id, 'PAN Card', 'Clear copy of PAN card', true, array['image/jpeg', 'image/png', 'application/pdf'], 1
from services where name = 'ITR Filing (Individual)'
on conflict do nothing;

insert into service_document_templates (service_id, title, description, is_required, allowed_file_types, sort_order)
select id, 'Aadhar Card', 'Clear copy of Aadhar card', true, array['image/jpeg', 'image/png', 'application/pdf'], 2
from services where name = 'ITR Filing (Individual)'
on conflict do nothing;

insert into service_document_templates (service_id, title, description, is_required, allowed_file_types, sort_order)
select id, 'Form 16', 'From employer for the financial year', true, array['application/pdf'], 3
from services where name = 'ITR Filing (Individual)'
on conflict do nothing;

insert into service_document_templates (service_id, title, description, is_required, allowed_file_types, sort_order)
select id, 'Bank Statements', 'All accounts, last 12 months', true, array['application/pdf'], 4
from services where name = 'ITR Filing (Individual)'
on conflict do nothing;

insert into service_document_templates (service_id, title, description, is_required, allowed_file_types, sort_order)
select id, 'Investment Proofs', '80C/80D proofs (LIC, PPF, mediclaim)', false, array['image/jpeg', 'image/png', 'application/pdf'], 5
from services where name = 'ITR Filing (Individual)'
on conflict do nothing;

-- Insert document templates for GST Monthly
insert into service_document_templates (service_id, title, description, is_required, allowed_file_types, sort_order)
select id, 'Sales Invoices', 'All sales invoices for the month', true, array['application/pdf'], 1
from services where name = 'GST Return Filing (Monthly)'
on conflict do nothing;

insert into service_document_templates (service_id, title, description, is_required, allowed_file_types, sort_order)
select id, 'Purchase Invoices', 'All purchase invoices for the month', true, array['application/pdf'], 2
from services where name = 'GST Return Filing (Monthly)'
on conflict do nothing;

insert into service_document_templates (service_id, title, description, is_required, allowed_file_types, sort_order)
select id, 'Bank Statement', 'Current account statement for the month', true, array['application/pdf'], 3
from services where name = 'GST Return Filing (Monthly)'
on conflict do nothing;
