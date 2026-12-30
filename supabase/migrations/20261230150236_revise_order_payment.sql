create function public.revise_order_payment(
  p_order_id uuid, p_payment_id uuid, p_action text,
  p_order_item_id uuid default null, p_payment_method_id uuid default null, p_amount numeric default null
) returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare
  original public.order_payments%rowtype;
  replacement uuid;
begin
  if p_action is null or p_action not in ('void', 'replace') then
    raise exception 'Acción de cobro no válida.';
  end if;
  if p_action = 'replace' and (p_amount is null or p_amount <= 0 or
    p_amount <> round(p_amount, 2) or p_order_item_id is null or p_payment_method_id is null) then
    raise exception 'Selecciona el producto, el método de pago y un importe válido.';
  end if;

  -- La política de actualización limita la anulación a administradores.
  update public.order_payments
    set voided_at = now(), void_reason = case when p_action = 'void'
      then 'Anulado desde el historial de cobros' else 'Corrección de cobro' end
    where payment_id = p_payment_id and order_id = p_order_id and voided_at is null
    returning * into original;
  if not found then
    raise exception 'El cobro ya no está vigente o no tienes permiso para anularlo.';
  end if;
  if p_action = 'void' then return original.payment_id; end if;

  -- Conservar la hora de recepción y la referencia del pago.
  insert into public.order_payments (order_id, payment_method_id, amount, paid_at, reference, notes)
    values (p_order_id, p_payment_method_id, p_amount, original.paid_at, original.reference, original.notes)
    returning payment_id into replacement;
  insert into public.order_payment_allocations (payment_id, order_item_id, amount)
    values (replacement, p_order_item_id, p_amount);
  return replacement;
end;
$$;
revoke all on function public.revise_order_payment(uuid,uuid,text,uuid,uuid,numeric) from public, anon;
grant execute on function public.revise_order_payment(uuid,uuid,text,uuid,uuid,numeric) to authenticated;
