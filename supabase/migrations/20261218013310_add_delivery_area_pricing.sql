create or replace function public.create_order(
  p_customer_name text,
  p_customer_phone text,
  p_delivery_address text,
  p_fulfillment text,
  p_delivery_area text,
  p_payment_method text,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order jsonb;
  v_total integer;
begin
  if p_fulfillment = 'delivery' and coalesce(p_delivery_area, '') not in ('campus', 'outside') then
    raise exception 'Pilih area pengantaran.';
  end if;
  if p_fulfillment = 'pickup' and p_delivery_area is not null then
    raise exception 'Area pengantaran tidak berlaku untuk ambil sendiri.';
  end if;

  v_order := public.create_order(
    p_customer_name,
    p_customer_phone,
    p_delivery_address,
    p_fulfillment,
    p_payment_method,
    p_items
  );
  if p_fulfillment = 'delivery' and p_delivery_area = 'campus' then
    update public.orders
    set delivery_fee = 0, total = subtotal
    where order_code = (v_order ->> 'order_code')
    returning total into v_total;
    if not found then
      raise exception 'Pesanan tidak ditemukan setelah dibuat.';
    end if;
    v_order := v_order || jsonb_build_object('total', v_total);
  end if;
  return v_order;
end;
$$;

revoke all on function public.create_order(text, text, text, text, text, text, jsonb) from public;
grant execute on function public.create_order(text, text, text, text, text, text, jsonb) to anon, authenticated;
