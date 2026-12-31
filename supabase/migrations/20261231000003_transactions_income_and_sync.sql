-- MyDync — Enable synced Income transactions without dropping or resetting any data
-- Safely widens CHECK constraints on transactions.type and transaction_categories.kind
-- to allow 'income' alongside 'expense' and 'savings'.

alter table public.transactions
  drop constraint if exists transactions_type_check;
alter table public.transactions
  add constraint transactions_type_check check (type in ('expense', 'savings', 'income'));

alter table public.transaction_categories
  drop constraint if exists transaction_categories_kind_check;
alter table public.transaction_categories
  add constraint transaction_categories_kind_check check (kind in ('expense', 'savings', 'income'));
