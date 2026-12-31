type Batch<T> = {
  data: T[] | null;
  error: { message: string } | null;
  count: number | null;
};

// El tamaño del bloque remoto es independiente de las páginas de la interfaz.
export async function readAll<T>(
  fetchRange: (from: number, to: number) => PromiseLike<Batch<T>>,
): Promise<{ data: T[]; error: string | null }> {
  const rows: T[] = [];
  const batchSize = 500;
  while (true) {
    const { data, error, count } = await fetchRange(rows.length, rows.length + batchSize - 1);
    if (error || !Array.isArray(data)) {
      throw new Error(error?.message || 'No se pudo consultar el listado.');
    }
    rows.push(...data);
    if (count !== null ? rows.length >= count : data.length < batchSize) break;
    if (!data.length) throw new Error('La consulta devolvió un listado incompleto.');
  }
  return { data: rows, error: null };
}
