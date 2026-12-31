create function public.record_order_item_payment(
  p_order_id uuid, p_order_item_id uuid, p_payment_method_id uuid, p_amount numeric
) returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare
  payment uuid;
begin
  if p_amount is null or p_amount <= 0 or p_amount >= 10000000000 or p_amount <> round(p_amount, 2) then
    raise exception 'El importe debe ser positivo y tener hasta dos decimales.';
  end if;
  if not exists (select 1 from public.order_items
    where order_item_id = p_order_item_id and order_id = p_order_id and is_active) then
    raise exception 'El detalle no está disponible en este pedido.';
  end if;

  -- Los triggers bloquean el pedido y comprueban ambos saldos.
  insert into public.order_payments (order_id, payment_method_id, amount)
    values (p_order_id, p_payment_method_id, p_amount) returning payment_id into payment;
  insert into public.order_payment_allocations (payment_id, order_item_id, amount)
    values (payment, p_order_item_id, p_amount);
  return payment;
end;
$$;
revoke all on function public.record_order_item_payment(uuid,uuid,uuid,numeric) from public, anon;
grant execute on function public.record_order_item_payment(uuid,uuid,uuid,numeric) to authenticated;
