import { hasCustomerId } from '../customerResponse';
import type { Customer } from '../types';
import type { ApiResponse } from './apiClient';

export async function readApiResponse<T>(response: Response): Promise<ApiResponse<T>> {
  const body = await response.json().catch(() => null);
  if (!response.ok || body?.success !== true || body.error !== null) {
    throw new Error(body?.error?.message || (response.ok
      ? 'El servidor no confirmó la operación.'
      : `Error HTTP ${response.status}. No se pudo completar la solicitud.`));
  }
  return body;
}

export async function readCustomerResponse(response: Response, expectedId?: string) {
  const result = await readApiResponse<Customer>(response);
  if (!hasCustomerId(result.data) || (expectedId && result.data.customer_id !== expectedId)) {
    throw new Error('No se pudo confirmar el cliente. Comprueba el directorio antes de reintentar.');
  }
  return result;
}
