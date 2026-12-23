-- stock decrement used by create-order (service role only)
create or replace function decrement_stock(pid text, n int) returns void language sql security definer set search_path = public as $$
  update products set stock = greatest(0, stock - n) where id = pid;
$$;
revoke all on function decrement_stock(text, int) from public, anon, authenticated;
