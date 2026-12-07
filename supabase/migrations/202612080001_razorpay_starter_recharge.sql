-- AstroVeda Razorpay Starter Recharge
-- ₹99 paid value + ₹20 promotional, non-withdrawable AstroVeda credits.
create table if not exists public.razorpay_webhook_events (
  id bigint generated always as identity primary key,
  event_id text not null unique,
  event_type text not null,
  gateway_order_id text,
  gateway_payment_id text,
  processed_at timestamptz not null default now()
);

alter table public.razorpay_webhook_events enable row level security;
revoke all on public.razorpay_webhook_events from public, anon, authenticated;
grant select, insert, update, delete on public.razorpay_webhook_events to service_role;

create or replace function public.fulfill_razorpay_starter_recharge(
  p_gateway_order_id text,
  p_gateway_payment_id text,
  p_amount_paise bigint,
  p_currency text,
  p_event_id text default null,
  p_event_type text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.payment_orders%rowtype;
  v_event_rows integer;
begin
  if coalesce(p_gateway_order_id, '') = '' or coalesce(p_gateway_payment_id, '') = '' then
    raise exception 'Missing Razorpay order/payment id';
  end if;

  if p_amount_paise <> 9900 or upper(coalesce(p_currency, '')) <> 'INR' then
    raise exception 'Unexpected Razorpay amount or currency';
  end if;

  if p_event_id is not null then
    insert into public.razorpay_webhook_events(event_id, event_type, gateway_order_id, gateway_payment_id)
    values (p_event_id, coalesce(p_event_type, 'unknown'), p_gateway_order_id, p_gateway_payment_id)
    on conflict (event_id) do nothing;

    get diagnostics v_event_rows = row_count;
    if v_event_rows = 0 then
      return jsonb_build_object('status', 'duplicate_event');
    end if;
  end if;

  select *
    into v_order
    from public.payment_orders
   where gateway = 'razorpay'
     and gateway_order_id = p_gateway_order_id
   for update;

  if not found then
    raise exception 'Razorpay order is not registered in AstroVeda';
  end if;

  if v_order.amount_paise <> 9900 or v_order.currency <> 'INR' then
    raise exception 'Registered order amount mismatch';
  end if;

  if v_order.status = 'paid' then
    if v_order.gateway_payment_id = p_gateway_payment_id then
      return jsonb_build_object('status', 'already_paid', 'payment_order_id', v_order.id);
    end if;
    raise exception 'Order was already fulfilled with a different payment id';
  end if;

  if v_order.status not in ('created', 'pending') then
    raise exception 'Order is not in a payable state';
  end if;

  update public.payment_orders
     set status = 'paid',
         gateway_payment_id = p_gateway_payment_id,
         verified_at = now()
   where id = v_order.id;

  insert into public.wallet_ledger(
    user_id, entry_type, amount_paise, reference_type, reference_id, description
  ) values
    (v_order.user_id, 'topup', 9900, 'payment_order', v_order.id::text, 'AstroVeda Starter Recharge - paid ₹99'),
    (v_order.user_id, 'adjustment', 2000, 'payment_order', v_order.id::text, 'AstroVeda promotional bonus - ₹20')
  on conflict (reference_type, reference_id, entry_type) do nothing;

  return jsonb_build_object(
    'status', 'paid',
    'payment_order_id', v_order.id,
    'credited_paise', 11900,
    'paid_paise', 9900,
    'bonus_paise', 2000
  );
end;
$$;

revoke all on function public.fulfill_razorpay_starter_recharge(text,text,bigint,text,text,text) from public, anon, authenticated;
grant execute on function public.fulfill_razorpay_starter_recharge(text,text,bigint,text,text,text) to service_role, postgres;
