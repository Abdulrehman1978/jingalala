-- Enable required extensions
create extension if not exists pg_trgm; -- For search optimization

-- Create ENUM types for type safety
create type user_role as enum ('admin', 'consultant', 'client');
create type engagement_status as enum ('pending', 'in_progress', 'review', 'filed', 'completed', 'on_hold');
create type task_status as enum ('pending', 'in_progress', 'done');
create type document_status as enum ('pending', 'approved', 'rejected');
create type invoice_status as enum ('draft', 'sent', 'paid');
create type notification_type as enum ('task_update', 'document_uploaded', 'document_rejected', 'invoice_sent', 'deadline_reminder', 'status_changed', 'comment_received');
create type payment_method as enum ('cash', 'upi', 'bank_transfer', 'cheque');
create type recurring_frequency as enum ('monthly', 'quarterly', 'yearly');

-- Firms (even for single firm — enables clean RLS and future-proofing)
create table firms (
id uuid primary key default gen_random_uuid(),
name text not null,
logo_url text,
gstin text,
address text,
phone text,
email text,
upi_id text, -- e.g. "firmname@bank" used for UPI QR on invoices
created_at timestamptz default now(),
updated_at timestamptz default now()
);

-- Users (extends Supabase auth.users)
create table profiles (
id uuid references auth.users primary key,
full_name text not null,
phone text,
role user_role not null,
firm_id uuid references firms(id) not null,
expo_push_token text,
created_at timestamptz default now(),
updated_at timestamptz default now()
);

-- Clients
create table clients (
id uuid primary key default gen_random_uuid(),
firm_id uuid references firms(id) not null,
profile_id uuid references profiles(id),
pan_number text,
gstin text,
business_name text not null,
business_type text, -- individual, proprietorship, pvt_ltd, llp, etc.
assigned_consultant_id uuid references profiles(id),
deleted_at timestamptz,
created_at timestamptz default now(),
updated_at timestamptz default now(),
constraint unique_pan_per_firm unique (firm_id, pan_number),
constraint unique_gstin_per_firm unique (firm_id, gstin)
);

-- Services offered
create table services (
id uuid primary key default gen_random_uuid(),
firm_id uuid references firms(id) not null,
name text not null,
description text,
base_price numeric check (base_price >= 0),
sac_code text default '998213', -- SAC code for CA/professional services
created_at timestamptz default now(),
updated_at timestamptz default now()
);

-- Service document templates (drives auto-generated checklists)
create table service_document_templates (
id uuid primary key default gen_random_uuid(),
service_id uuid references services(id) not null on delete cascade,
title text not null, -- e.g. "Form 16", "Bank Statement"
description text, -- e.g. "All accounts, last 12 months"
is_required boolean default true,
allowed_file_types text[], -- e.g. ['image/jpeg', 'application/pdf']
sort_order int,
created_at timestamptz default now()
);

-- Client engagements (a client enrolled in a service for a period)
create table engagements (
id uuid primary key default gen_random_uuid(),
client_id uuid references clients(id) not null,
service_id uuid references services(id) not null,
consultant_id uuid references profiles(id),
created_by uuid references profiles(id),
status engagement_status not null default 'pending',
financial_year text, -- e.g. "2024-25" (for ITR)
period text, -- e.g. "April", "Q1" (for GST monthly/quarterly)
due_date date,
is_recurring boolean default false,
recurring_frequency recurring_frequency,
parent_engagement_id uuid references engagements(id),
archived_at timestamptz, -- for completed filings that shouldn't clutter active list
deleted_at timestamptz,
created_at timestamptz default now(),
updated_at timestamptz default now()
);

-- Engagement internal notes (separate table for proper RLS isolation)
create table engagement_internal_notes (
id uuid primary key default gen_random_uuid(),
engagement_id uuid references engagements(id) not null on delete cascade,
note text not null,
created_by uuid references profiles(id) not null,
created_at timestamptz default now()
);

-- Document requests (client-facing to-do: "please upload this document")
create table document_requests (
id uuid primary key default gen_random_uuid(),
engagement_id uuid references engagements(id) not null on delete cascade,
title text not null, -- e.g. "PAN Card", "Form 16"
description text,
is_required boolean default true,
allowed_file_types text[],
sort_order int,
fulfilled_at timestamptz, -- set when client uploads against this request
created_at timestamptz default now()
);

-- Consultant internal tasks (separate from document requests)
create table tasks (
id uuid primary key default gen_random_uuid(),
engagement_id uuid references engagements(id) not null on delete cascade,
title text not null,
description text,
assigned_to uuid references profiles(id),
created_by uuid references profiles(id),
status task_status not null default 'pending',
due_date date,
deleted_at timestamptz,
created_at timestamptz default now(),
updated_at timestamptz default now()
);

-- Documents uploaded by client or consultant
create table documents (
id uuid primary key default gen_random_uuid(),
engagement_id uuid references engagements(id) not null on delete cascade,
document_request_id uuid references document_requests(id) on delete set null, -- links upload to request (nullable)
uploaded_by uuid references profiles(id) not null,
file_name text not null,
storage_path text not null, -- path: firm_id/client_id/engagement_id/filename
file_type text not null,
file_size_kb int check (file_size_kb <= 5120), -- max 5MB
label text,
status document_status not null default 'pending',
rejection_reason text, -- filled by consultant when rejecting
seen_at timestamptz, -- when consultant viewed the document
deleted_at timestamptz,
created_at timestamptz default now(),
updated_at timestamptz default now()
);

-- Engagement comments (client ↔ consultant chat thread per engagement)
create table engagement_comments (
id uuid primary key default gen_random_uuid(),
engagement_id uuid references engagements(id) not null on delete cascade,
user_id uuid references profiles(id) not null,
message text not null,
created_at timestamptz default now()
);

-- Invoice number sequence and generation function
create sequence invoice_number_seq;

create or replace function generate_invoice_number()
returns text as $$
begin
return 'TZ-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('invoice_number_seq')::text, 4, '0');
end;
$$ language plpgsql;

-- Invoices
create table invoices (
id uuid primary key default gen_random_uuid(),
client_id uuid references clients(id) not null,
engagement_id uuid references engagements(id) on delete set null,
created_by uuid references profiles(id),
amount numeric not null check (amount >= 0), -- pre-GST
gst_amount numeric not null check (gst_amount >= 0), -- 18% GST
total_amount numeric not null check (total_amount >= 0),
status invoice_status not null default 'draft',
due_date date,
paid_at timestamptz,
invoice_number text unique default generate_invoice_number(),
payment_method payment_method,
payment_reference text, -- UPI transaction ID or cheque number
-- GST invoice fields
place_of_supply text,
reverse_charge boolean default false,
deleted_at timestamptz,
created_at timestamptz default now(),
updated_at timestamptz default now(),
-- Financial integrity constraints
constraint valid_gst check (gst_amount = round(amount * 0.18, 2)),
constraint valid_total check (total_amount = amount + gst_amount)
);

-- Overdue computed view (never manually set overdue status)
create view invoices_with_status as
select *,
case
when status = 'paid' then 'paid'
when due_date < current_date and status != 'paid' then 'overdue'
else status::text
end as computed_status
from invoices
where deleted_at is null;

-- Engagement progress view (DB-calculated)
create view engagement_progress as
select
e.id,
e.status,
count(dr.id) as total_requests,
count(dr.fulfilled_at) as fulfilled_requests,
case
when count(dr.id) = 0 then 0
else round((count(dr.fulfilled_at)::decimal / count(dr.id)) * 100)
end as completion_percentage
from engagements e
left join document_requests dr on dr.engagement_id = e.id
where e.deleted_at is null
group by e.id, e.status;

-- Notifications
create table notifications (
id uuid primary key default gen_random_uuid(),
user_id uuid references profiles(id) not null on delete cascade,
title text not null,
body text not null,
type notification_type not null,
deep_link text, -- e.g. "/(consultant)/clients/abc123" — used for notification routing
is_read boolean default false,
created_at timestamptz default now()
);

-- Activity / Audit log
create table activity_logs (
id uuid primary key default gen_random_uuid(),
firm_id uuid references firms(id) not null,
user_id uuid references profiles(id) on delete set null,
entity_type text not null, -- 'engagement', 'task', 'invoice', 'document', 'client'
entity_id uuid,
action text not null, -- 'created', 'status_changed', 'document_approved', 'invoice_sent', etc.
metadata jsonb, -- before/after state or extra context
created_at timestamptz default now()
);

-- Admin dashboard stats view
create view admin_dashboard_stats as
select
count(*) filter (where status in ('in_progress','review')) as active_engagements,
count(*) filter (where due_date < current_date and status not in ('completed', 'filed')) as overdue_engagements,
(select coalesce(sum(total_amount), 0) from invoices where status = 'paid' and deleted_at is null) as revenue_collected,
(select coalesce(sum(total_amount), 0) from invoices where status != 'paid' and deleted_at is null) as revenue_pending
from engagements
where deleted_at is null and archived_at is null;

create index on engagements(client_id) where deleted_at is null;
create index on engagements(consultant_id) where deleted_at is null;
create index on engagements(due_date) where deleted_at is null;
create index on engagements(status) where deleted_at is null and archived_at is null;
create index on tasks(assigned_to) where deleted_at is null;
create index on tasks(engagement_id) where deleted_at is null;
create index on invoices(client_id) where deleted_at is null;
create index on invoices(status) where deleted_at is null;
create index on documents(engagement_id) where deleted_at is null;
create index on documents(status) where deleted_at is null;
create index on engagement_comments(engagement_id);
create index on activity_logs(entity_id);
create index on activity_logs(firm_id, created_at desc);
create index on activity_logs(created_at desc);
create index on notifications(user_id, is_read);
create index on notifications(created_at desc);

-- Search optimization
create index on clients using gin (business_name gin_trgm_ops);

-- Helper function for current user role (improves RLS readability and performance)
create or replace function current_user_role()
returns user_role
language sql
stable
security definer
as $$
select role from profiles where id = auth.uid();
$$;

-- Helper function for current user firm
create or replace function current_user_firm()
returns uuid
language sql
stable
security definer
as $$
select firm_id from profiles where id = auth.uid();
$$;

-- Transactional engagement creation with templates
create or replace function create_engagement_with_templates(
p_client_id uuid,
p_service_id uuid,
p_consultant_id uuid,
p_financial_year text,
p_period text,
p_due_date date
)
returns uuid
language plpgsql
security definer
as $$
declare
v_engagement_id uuid;
v_firm_id uuid;
v_template record;
begin
-- Get firm_id for the client
select firm_id into v_firm_id from clients where id = p_client_id;

-- Create engagement
insert into engagements (
client_id,
service_id,
consultant_id,
created_by,
financial_year,
period,
due_date,
status
)
values (
p_client_id,
p_service_id,
p_consultant_id,
auth.uid(),
p_financial_year,
p_period,
p_due_date,
'pending'
)
returning id into v_engagement_id;

-- Create document requests from templates
for v_template in
select * from service_document_templates
where service_id = p_service_id
order by sort_order
loop
insert into document_requests (
engagement_id,
title,
description,
is_required,
allowed_file_types,
sort_order
)
values (
v_engagement_id,
v_template.title,
v_template.description,
v_template.is_required,
v_template.allowed_file_types,
v_template.sort_order
);
end loop;

-- Log activity
insert into activity_logs (
firm_id,
user_id,
entity_type,
entity_id,
action,
metadata
)
values (
v_firm_id,
auth.uid(),
'engagement',
v_engagement_id,
'created',
jsonb_build_object(
'service_id', p_service_id,
'consultant_id', p_consultant_id
)
);

return v_engagement_id;
end;
$$;

-- Auto-log engagement status changes
create or replace function log_engagement_status_change()
returns trigger
language plpgsql
security definer
as $$
declare
v_firm_id uuid;
begin
if old.status is distinct from new.status then
select firm_id into v_firm_id from clients where id = new.client_id;

insert into activity_logs (firm_id, user_id, entity_type, entity_id, action, metadata)
values (
  v_firm_id,
  auth.uid(),
  'engagement',
  new.id,
  'status_changed',
  jsonb_build_object('old_status', old.status, 'new_status', new.status)
);
end if;
return new;
end;
$$;

create trigger on_engagement_status_change
after update on engagements
for each row
execute function log_engagement_status_change();

-- Auto-log document approval/rejection
create or replace function log_document_status_change()
returns trigger
language plpgsql
security definer
as $$
declare
v_firm_id uuid;
begin
if old.status is distinct from new.status and new.status in ('approved', 'rejected') then
select c.firm_id into v_firm_id
from engagements e
join clients c on c.id = e.client_id
where e.id = new.engagement_id;

insert into activity_logs (firm_id, user_id, entity_type, entity_id, action, metadata)
values (
  v_firm_id,
  auth.uid(),
  'document',
  new.id,
  concat('document_', new.status),
  jsonb_build_object(
    'document_name', new.file_name,
    'rejection_reason', new.rejection_reason
  )
);
end if;
return new;
end;
$$;

create trigger on_document_status_change
after update on documents
for each row
execute function log_document_status_change();

-- Auto-update updated_at timestamps
create or replace function update_updated_at()
returns trigger
language plpgsql
as $$
begin
new.updated_at = now();
return new;
end;
$$;

create trigger set_updated_at before update on firms for each row execute function update_updated_at();
create trigger set_updated_at before update on profiles for each row execute function update_updated_at();
create trigger set_updated_at before update on clients for each row execute function update_updated_at();
create trigger set_updated_at before update on services for each row execute function update_updated_at();
create trigger set_updated_at before update on engagements for each row execute function update_updated_at();
create trigger set_updated_at before update on tasks for each row execute function update_updated_at();
create trigger set_updated_at before update on documents for each row execute function update_updated_at();
create trigger set_updated_at before update on invoices for each row execute function update_updated_at();

-- RLS
alter table firms enable row level security;
alter table profiles enable row level security;
alter table clients enable row level security;
alter table services enable row level security;
alter table service_document_templates enable row level security;
alter table engagements enable row level security;
alter table engagement_internal_notes enable row level security;
alter table document_requests enable row level security;
alter table tasks enable row level security;
alter table documents enable row level security;
alter table engagement_comments enable row level security;
alter table invoices enable row level security;
alter table notifications enable row level security;
alter table activity_logs enable row level security;

-- Firms: Users see only their firm
create policy "Users see own firm"
on firms for select
using (id = current_user_firm());

-- Profiles: Users see profiles in their firm
create policy "Users see firm profiles"
on profiles for select
using (firm_id = current_user_firm());

create policy "Users update own profile"
on profiles for update
using (id = auth.uid());

-- Clients: Admin sees all, consultant sees assigned, client sees self
create policy "Admin sees all clients"
on clients for all
using (current_user_role() = 'admin');

create policy "Consultant sees assigned clients"
on clients for select
using (
assigned_consultant_id = auth.uid()
or current_user_role() = 'admin'
);

create policy "Client sees own record"
on clients for select
using (profile_id = auth.uid());

-- Services: All firm members can read
create policy "Firm members see services"
on services for select
using (firm_id = current_user_firm());

create policy "Admin manages services"
on services for all
using (current_user_role() = 'admin');

-- Service document templates: Read by all firm members
create policy "Firm members see templates"
on service_document_templates for select
using (
service_id in (
select id from services where firm_id = current_user_firm()
)
);

-- Engagements: Scoped by role
create policy "Admin sees all engagements"
on engagements for all
using (current_user_role() = 'admin');

create policy "Consultant sees assigned engagements"
on engagements for select
using (
consultant_id = auth.uid()
or current_user_role() = 'admin'
);

create policy "Consultant updates assigned engagements"
on engagements for update
using (consultant_id = auth.uid());

create policy "Client sees own engagements"
on engagements for select
using (
client_id in (select id from clients where profile_id = auth.uid())
);

-- Engagement internal notes: NEVER visible to clients
create policy "Only staff see internal notes"
on engagement_internal_notes for all
using (current_user_role() in ('admin', 'consultant'));

-- Document requests: Visible to all engagement participants
create policy "Engagement participants see requests"
on document_requests for select
using (
engagement_id in (
select id from engagements where
client_id in (select id from clients where profile_id = auth.uid())
or consultant_id = auth.uid()
or current_user_role() = 'admin'
)
);

-- Tasks: Only staff see tasks
create policy "Staff see tasks"
on tasks for select
using (current_user_role() in ('admin', 'consultant'));

create policy "Assigned consultant updates tasks"
on tasks for update
using (assigned_to = auth.uid());

-- Documents: Scoped by engagement access
create policy "Engagement participants see documents"
on documents for select
using (
engagement_id in (
select id from engagements where
client_id in (select id from clients where profile_id = auth.uid())
or consultant_id = auth.uid()
or current_user_role() = 'admin'
)
);

create policy "Clients upload documents"
on documents for insert
with check (
uploaded_by = auth.uid()
and engagement_id in (
select id from engagements where client_id in (
select id from clients where profile_id = auth.uid()
)
)
);

create policy "Staff update document status"
on documents for update
using (current_user_role() in ('admin', 'consultant'));

-- Engagement comments: Visible to participants
create policy "Participants see comments"
on engagement_comments for all
using (
engagement_id in (
select id from engagements where
client_id in (select id from clients where profile_id = auth.uid())
or consultant_id = auth.uid()
or current_user_role() = 'admin'
)
);

-- Invoices: Clients can't update
create policy "Admin manages invoices"
on invoices for all
using (current_user_role() = 'admin');

create policy "Client sees own invoices"
on invoices for select
using (
client_id in (select id from clients where profile_id = auth.uid())
);

-- Notifications: Users see only their own
create policy "Users see own notifications"
on notifications for all
using (user_id = auth.uid());

-- Activity logs: Staff only
create policy "Staff see activity logs"
on activity_logs for select
using (current_user_role() in ('admin', 'consultant'));

-- Bucket: documents (private)
insert into storage.buckets (id, name, public) values ('documents', 'documents', false) on conflict do nothing;

-- Helper function to validate document upload path
create or replace function validate_document_path(storage_path text)
returns boolean
language plpgsql
security definer
as $$
declare
path_parts text[];
v_firm_id uuid;
v_client_id uuid;
v_engagement_id uuid;
begin
path_parts := string_to_array(storage_path, '/');

-- Validate path structure: firm_id/client_id/engagement_id/filename
if array_length(path_parts, 1) != 4 then
return false;
end if;

v_firm_id := path_parts[1]::uuid;
v_client_id := path_parts[2]::uuid;
v_engagement_id := path_parts[3]::uuid;

-- Verify firm matches user
if v_firm_id != current_user_firm() then
return false;
end if;

-- Verify engagement exists and user has access
return exists (
select 1 from engagements e
join clients c on c.id = e.client_id
where e.id = v_engagement_id
and c.id = v_client_id
and c.firm_id = v_firm_id
and (
c.profile_id = auth.uid()
or e.consultant_id = auth.uid()
or current_user_role() = 'admin'
)
);
end;
$$;

create policy "Users upload to valid paths"
on storage.objects for insert
with check (
bucket_id = 'documents'
and validate_document_path(name)
);

create policy "Users read accessible documents"
on storage.objects for select
using (
bucket_id = 'documents'
and validate_document_path(name)
);
