alter table public.orders
  drop constraint if exists orders_payment_method_check;

alter table public.orders
  add constraint orders_payment_method_check
  check (payment_method in ('transfer', 'cod', 'digital'));

create or replace function public.create_order(
  p_customer_name text,
  p_customer_phone text,
  p_delivery_address text,
  p_fulfillment text,
  p_payment_method text,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item jsonb;
  v_product public.products%rowtype;
  v_product_id text;
  v_quantity integer;
  v_subtotal integer := 0;
  v_delivery_fee integer;
  v_order public.orders%rowtype;
begin
  if length(trim(coalesce(p_customer_name, ''))) not between 2 and 100 then
    raise exception 'Nama pemesan harus berisi 2–100 karakter.';
  end if;
  if length(regexp_replace(coalesce(p_customer_phone, ''), '[^0-9]', '', 'g')) not between 9 and 16 then
    raise exception 'Nomor WhatsApp tidak valid.';
  end if;
  if coalesce(p_fulfillment, '') not in ('delivery', 'pickup') then
    raise exception 'Pilih pengantaran atau ambil sendiri.';
  end if;
  if coalesce(p_payment_method, '') not in ('cod', 'digital') then
    raise exception 'Metode pembayaran tidak valid.';
  end if;
  if p_fulfillment = 'delivery' and length(trim(coalesce(p_delivery_address, ''))) not between 5 and 500 then
    raise exception 'Alamat pengantaran harus berisi 5–500 karakter.';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Keranjang pesanan tidak valid.';
  end if;
  if jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 30 then
    raise exception 'Keranjang pesanan tidak valid.';
  end if;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_product_id := v_item ->> 'id';
    if coalesce(v_item ->> 'quantity', '') !~ '^[0-9]+$' then
      raise exception 'Jumlah menu tidak valid.';
    end if;
    v_quantity := (v_item ->> 'quantity')::integer;
    if v_quantity not between 1 and 20 then
      raise exception 'Jumlah per menu harus antara 1–20.';
    end if;

    select * into v_product
    from public.products
    where id = v_product_id and is_available
    for share;

    if not found then
      raise exception 'Salah satu menu sudah tidak tersedia. Muat ulang katalog.';
    end if;
    v_subtotal := v_subtotal + (v_product.price * v_quantity);
  end loop;

  v_delivery_fee := case when p_fulfillment = 'delivery' then 8000 else 0 end;
  insert into public.orders (
    customer_name, customer_phone, delivery_address, fulfillment,
    payment_method, subtotal, delivery_fee, total
  )
  values (
    trim(p_customer_name),
    regexp_replace(p_customer_phone, '[^0-9]', '', 'g'),
    case when p_fulfillment = 'delivery' then trim(p_delivery_address) else '' end,
    p_fulfillment, p_payment_method, v_subtotal, v_delivery_fee,
    v_subtotal + v_delivery_fee
  )
  returning * into v_order;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_product_id := v_item ->> 'id';
    v_quantity := (v_item ->> 'quantity')::integer;
    select * into v_product from public.products where id = v_product_id;
    insert into public.order_items (order_id, product_id, product_name, unit_price, quantity)
    values (v_order.id, v_product.id, v_product.name, v_product.price, v_quantity);
  end loop;

  return jsonb_build_object(
    'order_code', v_order.order_code,
    'tracking_token', v_order.tracking_token,
    'status', v_order.status,
    'total', v_order.total
  );
end;
$$;

create or replace function public.get_order_status(p_tracking_token uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'order_code', o.order_code,
    'status', o.status,
    'payment_method', o.payment_method,
    'payment_status', o.payment_status,
    'fulfillment', o.fulfillment,
    'total', o.total,
    'created_at', o.created_at,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', i.product_name,
        'quantity', i.quantity,
        'unit_price', i.unit_price,
        'line_total', i.line_total
      ) order by i.id)
      from public.order_items i
      where i.order_id = o.id
    ), '[]'::jsonb)
  )
  from public.orders o
  where o.tracking_token = p_tracking_token;
$$;
