"""Generate the synthetic demo and verify SQL semantics. Requires: pip install duckdb."""
from pathlib import Path
import duckdb

root = Path(__file__).resolve().parents[1]
db = duckdb.connect()
assert db.execute("SELECT 1 AS id, 'hello' AS msg").fetchall() == [(1, 'hello')]
sample = root / 'public/samples/orders.parquet'
sample.parent.mkdir(parents=True, exist_ok=True)
db.execute(f"""COPY (
    SELECT i + 1 AS order_id,
        DATE '2026-01-01' + CAST(i % 90 AS INTEGER) AS order_date,
        ['North', 'South', 'East', 'West'][1 + i % 4] AS region,
        ['Analytics', 'Storage', 'Compute'][1 + i % 3] AS product,
        CAST(1 + i % 8 AS INTEGER) AS quantity,
        CAST((1 + i % 8) * (19.5 + i % 5 * 10) AS DECIMAL(10,2)) AS revenue
    FROM range(240) AS orders(i)
) TO '{sample}' (FORMAT PARQUET)""")
db.execute(f"CREATE VIEW data AS SELECT * FROM read_parquet('{sample}')")
assert db.execute('SELECT COUNT(*) FROM data').fetchone()[0] == 240
assert len(db.execute('DESCRIBE data').fetchall()) == 6
assert len(db.execute('SELECT region, SUM(revenue) FROM data GROUP BY region').fetchall()) == 4
# A replacement file with a different schema must replace the old view.
import tempfile
with tempfile.TemporaryDirectory() as folder:
    replacement = Path(folder) / 'replacement.parquet'
    db.execute(f"COPY (SELECT 'replacement' AS message) TO '{replacement}' (FORMAT PARQUET)")
    db.execute(f"CREATE OR REPLACE VIEW data AS SELECT * FROM read_parquet('{replacement}')")
    assert db.execute('SELECT * FROM data').fetchall() == [('replacement',)]
print('PASS: literal query, Parquet read, schema, aggregation, replacement; 240 sample rows generated.')
