# DuckQL

Explore Parquet files with SQL directly in your browser. DuckQL removes the setup step between receiving a data file and answering a question: open a file, inspect its schema, and query it without running a database server.

## Screenshots

### Landing page

Upload a local Parquet file or open the bundled sample.

![DuckQL landing page with Parquet upload and sample dataset option](docs/screenshots/landing.png)

### SQL explorer

The sample dataset loaded in Brave, with six schema columns and 100 query results.

![DuckQL explorer showing the sample schema, SQL editor, and query results](docs/screenshots/explorer.png)

## Try it

Requires Node.js 22.12+ (or a newer supported LTS) and npm.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Choose **Try sample data** to explore 240 synthetic orders immediately, or drag in a `.parquet` file. The explorer opens at `/explore` and automatically runs:

```sql
SELECT * FROM data LIMIT 100;
```

Use **Run query** or **Cmd/Ctrl+Enter** while the editor is focused. The schema sidebar and results scroll independently. Expand results with **Fullscreen**; press **Escape** to return. **Open another file** replaces the current dataset.

Example queries for the bundled sample:

```sql
SELECT region, SUM(revenue) AS total_revenue
FROM data
GROUP BY region
ORDER BY total_revenue DESC;

SELECT order_date, product, quantity, revenue
FROM data
WHERE revenue > 250
ORDER BY order_date
LIMIT 25;
```

## Architecture

```text
File picker / bundled Parquet
         ↓
React → DuckDB WASM worker → browser-local virtual file
         ↓
       data view → schema sidebar
         ↓
Monaco SQL editor → DuckDB query → Arrow rows → virtualized results
```

- React and TypeScript implement the landing page and explorer; Vite builds the app.
- DuckDB WASM runs SQL in a web worker. Uploaded file bytes stay in the browser; DuckQL has no upload API.
- Each upload gets a unique virtual filename. The file is validated before replacing `data`; the previous buffer is then released.
- Monaco is bundled locally. TanStack Virtual renders only the visible result rows.
- Tailwind CSS supplies the layout and light/dark theme styles.

## Build and verification

```sh
npm run build
npm run preview
```

A reproducible SQL check also generates the bundled sample:

```sh
python3 -m pip install duckdb
python3 scripts/verify_sample.py
```

This checks the literal query `SELECT 1 AS id, 'hello' AS msg`, Parquet reads, schema, aggregation, and replacement with a different schema using native DuckDB. It does **not** substitute for browser/WASM integration testing.

For a browser smoke test: load the sample; run the literal query and confirm `1` / `hello`; upload `public/samples/orders.parquet`; query `data`; replace it with another Parquet file; check scrolling, fullscreen, and the keyboard shortcut.

## Sample data

`public/samples/orders.parquet` contains 240 deterministic, synthetic orders with six fields: `order_id`, `order_date`, `region`, `product`, `quantity`, and `revenue`. It contains no real customer data or external dataset dependencies. Regenerate it with the verification script above.

## Current limitations

- One active dataset per session. Refreshing clears uploaded data; reopening `/explore` requires selecting a file or sample again.
- Files and complete query results are held in browser memory. Use `LIMIT` with large datasets; row virtualization reduces rendering work, not query memory usage.
- The first visit downloads the DuckDB WASM runtime. There is no offline service worker.
- Static hosting must rewrite `/explore` requests to `index.html`.
- The landing page and sample query results were verified visually in Brave. Full browser regression coverage and a live Gemini round trip remain pending.

## Roadmap

- Add automated browser coverage for uploads, replacement, shortcuts, and fullscreen.
- Add saved queries and functional query tabs.
- Add CSV export and richer query status/error presentation.
- Support multiple datasets and joins.

## Gemini data agent

The explorer includes an **Ask your data** panel. Questions go to a small local Express server; Gemini requests SQL through `run_readonly_sql`; DuckDB WASM executes that SQL in the browser. Inline cards show the SQL, rows, elapsed time, truncation, and failures, followed by the streamed answer.

### Setup

Copy `.env.example` to `.env.local` and set:

```dotenv
GEMINI_API_KEY=your-key-here
GEMINI_MODEL=gemini-3.8-flash
```

`.env.local` is ignored by Git. Never use a `VITE_` prefix for the key. The browser never receives it. Select a model available to your Gemini account if the configured model returns an error.

```sh
npm ci
npm run dev:all
```

This runs Vite on port 5173 and the agent server on `127.0.0.1:8787`. Vite proxies `/api` to the server. Alternatively run `npm run dev` and `npm run dev:server` in separate terminals. For a production deployment, provide a same-origin `/api` reverse proxy to `npm run start:server`; Vite preview does not supply that proxy.

Open the sample dataset, choose **Ask your data**, enable the data-sharing checkbox, and ask **Which region generated the most revenue?** The checkbox explicitly authorizes sending your question, schema, SQL, and bounded result previews to Google Gemini. The full Parquet file is not uploaded by the agent.

### Protocol and boundaries

- `POST /api/chat` accepts `{ question, schema }` and returns SSE events: `token`, `tool_call`, `error`, and `done`.
- The client validates SQL through DuckDB's `json_serialize_sql` parser, then permits only one SELECT with allowlisted syntax and scalar/aggregate functions against `data`. External readers, table functions, CTEs, joins, writes, system catalogs, and unrecognized constructs fail closed. This intentionally supports a small SQL subset for the first version.
- A separate DuckDB connection runs each agent query, with a 10-second cancellation timer. Results sent to the model are capped at 50 rows and approximately 32,000 JSON characters. Oversized previews are marked truncated.
- `POST /api/chat/continue` accepts the original question/schema and a bounded `results` history containing SQL and rows or errors. The server reconstructs assistant tool calls and tool results; the model can correct one SQL failure. The client permits at most three tool calls and rejects unexpected tools.
- **Stop**, closing the panel, and leaving the explorer abort active fetches and attempt to cancel pending DuckDB work. A new dataset starts a fresh panel. Cancellation is cooperative; the WASM runtime may take time to return from an expensive operation.
- The server binds only to loopback, restricts browser origins, limits request bodies and active requests, and aborts upstream calls after 60 seconds. This is a local development service, not an authenticated public API.

`server/agent-core.ts` contains request schemas, prompts, message reconstruction, and the streaming Gemini client. `server/index.ts` is the Express adapter; a future Next.js migration can reuse the core. `shared/sse.ts` parses streaming frames on both sides.

### Agent checks

```sh
npm run test:agent
npm run typecheck:server
npm run build
```

Tests cover fragmented SSE, request limits, tool arguments, mocked Gemini continuations, HTTP validation/origin checks, and the actual DuckDB WASM runtime reading the bundled Parquet file and rejecting unsafe SQL syntax. They do not use a real Gemini key. A live model round trip and visual panel verification still require a configured key and browser access.
