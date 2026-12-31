export function hasCustomerId(value: unknown): value is { customer_id: string } {
  return !!value && typeof value === 'object' && !Array.isArray(value)
    && 'customer_id' in value && typeof value.customer_id === 'string'
    && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value.customer_id);
}
