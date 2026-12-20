import type { AsyncDuckDB } from '@duckdb/duckdb-wasm';

const functions = new Set(['sum', 'avg', 'min', 'max', 'count', 'count_star', 'round', 'abs', 'ceil', 'floor', 'lower', 'upper', 'length', 'coalesce', 'nullif', 'date_trunc', 'date_part', 'year', 'month', 'day', '+', '-', '*', '/', '%']);
const types = new Set(['SELECT_NODE', 'BASE_TABLE', 'EMPTY', 'COLUMN_REF', 'STAR', 'VALUE_CONSTANT', 'FUNCTION', 'ORDER_MODIFIER', 'LIMIT_MODIFIER', 'DISTINCT_MODIFIER', 'ASCENDING', 'DESCENDING', 'ORDER_DEFAULT', 'COMPARE_EQUAL', 'COMPARE_NOTEQUAL', 'COMPARE_GREATERTHAN', 'COMPARE_GREATERTHANOREQUALTO', 'COMPARE_LESSTHAN', 'COMPARE_LESSTHANOREQUALTO', 'CONJUNCTION_AND', 'CONJUNCTION_OR', 'OPERATOR_NOT', 'OPERATOR_IS_NULL', 'OPERATOR_IS_NOT_NULL', 'OPERATOR_IN', 'OPERATOR_NOT_IN', 'CASE_EXPR', 'CAST']);
export function validateSelectAST(ast: unknown) {
  const root = ast as { error?: boolean; statements?: { node?: { type?: string } }[] };
  if (root.error || root.statements?.length !== 1 || root.statements[0].node?.type !== 'SELECT_NODE') throw new Error('Only one SELECT statement is allowed.');
  function visit(value: unknown) {
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value)) { value.forEach(visit); return; }
    const node = value as Record<string, unknown>;
    if (typeof node.type === 'string' && !types.has(node.type)) throw new Error(`SQL construct not allowed: ${node.type}`);
    if (node.type === 'BASE_TABLE' && (node.table_name !== 'data' || node.schema_name || node.catalog_name || node.at_clause)) throw new Error('Only the data view is available.');
    if (node.type === 'FUNCTION' && (!functions.has(String(node.function_name).toLowerCase()) || node.schema || node.catalog || node.export_state)) throw new Error('This function is not allowed in agent queries.');
    if (node.cte_map && (node.cte_map as { map?: unknown[] }).map?.length) throw new Error('CTEs are not supported; use a simple SELECT.');
    Object.values(node).forEach(visit);
  }
  visit(root.statements[0].node);
}
export async function runReadonlySQL(db: AsyncDuckDB, sql: string, signal: AbortSignal) {
  if (!sql.trim() || sql.length > 10000) throw new Error('SQL must contain at most 10,000 characters.');
  signal.throwIfAborted();
  const connection = await db.connect();
  let timedOut = false;
  const cancel = () => { void connection.cancelSent().catch(() => {}); };
  const timeout = setTimeout(() => { timedOut = true; cancel(); }, 10000);
  signal.addEventListener('abort', cancel);
  try {
    // Parsing a string is safe: the supplied SQL is never executed by this call.
    const parsed = await connection.query(`SELECT json_serialize_sql('${sql.replaceAll("'", "''")}') AS ast`);
    validateSelectAST(JSON.parse(String(parsed.toArray()[0].ast)));
    signal.throwIfAborted();
    if (timedOut) throw new Error('Query timed out.');
    const reader = await connection.send(sql);
    const rows: Record<string, unknown>[] = [];
    let truncated = false;
    let bytes = 0;
    for await (const batch of reader) {
      signal.throwIfAborted();
      if (timedOut) throw new Error('Query timed out.');
      for (const row of batch.toArray()) {
        const plain = JSON.parse(JSON.stringify(row, (_, value) => typeof value === 'bigint' ? value.toString() : value));
        const size = JSON.stringify(plain).length;
        if (rows.length >= 50 || bytes + size > 32000) { truncated = true; break; }
        rows.push(plain); bytes += size;
      }
      if (truncated) { await connection.cancelSent(); break; }
    }
    return { rows, truncated };
  } finally {
    clearTimeout(timeout); signal.removeEventListener('abort', cancel);
    await connection.close();
  }
}
