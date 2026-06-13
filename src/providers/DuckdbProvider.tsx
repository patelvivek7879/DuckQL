import * as duckdb from '@duckdb/duckdb-wasm';
import duckdb_wasm from '@duckdb/duckdb-wasm/dist/duckdb-mvp.wasm?url';
import mvp_worker from '@duckdb/duckdb-wasm/dist/duckdb-browser-mvp.worker.js?url';
import duckdb_wasm_eh from '@duckdb/duckdb-wasm/dist/duckdb-eh.wasm?url';
import eh_worker from '@duckdb/duckdb-wasm/dist/duckdb-browser-eh.worker.js?url';
import React, { useEffect, useState } from 'react';

const MANUAL_BUNDLES: duckdb.DuckDBBundles = {
    mvp: {
        mainModule: duckdb_wasm,
        mainWorker: mvp_worker,
    },
    eh: {
        mainModule: duckdb_wasm_eh,
        mainWorker: eh_worker,
    },
};

type DuckdbContextValue = {
    db: duckdb.AsyncDuckDB | null;
    connection: Promise<duckdb.AsyncDuckDBConnection> | null;
};

const DuckdbContext = React.createContext<DuckdbContextValue | null>(null);

const DuckdbProvider = ({ children }: { children: React.ReactNode }) => {

    const [db, setDb] = useState<duckdb.AsyncDuckDB | null>(null)
    const [connection, setConnection] = useState<Promise<duckdb.AsyncDuckDBConnection> | null>(null)

    const ensureExtensionsLoaded = async () => {
        try {
            await connection?.query("INSTALL httpfs");
            await connection?.query("LOAD httpfs");
            console.log("Extensions loaded successfully.");
        } catch (e: any) {
            console.error("Error loading extensions:", e.message);
        }
    }


    const initDB = async () => {

        // Select a bundle based on browser checks
        const bundle = await duckdb.selectBundle(MANUAL_BUNDLES);

        // Instantiate the asynchronous version of DuckDB-wasm
        const worker = new Worker(bundle.mainWorker!);
        const logger = new duckdb.ConsoleLogger();
        const db = new duckdb.AsyncDuckDB(logger, worker);
        await db.instantiate(bundle.mainModule, bundle.pthreadWorker);
        setDb(db)

        try {
            const conn = db?.connect();
            setConnection(conn ?? null)
        } catch (e: any) {
            console.error("Error initializing DuckDB:", e.message);
        }

    }


    useEffect(() => {
        initDB();
    }, [])

    useEffect(() => {
        ensureExtensionsLoaded();
    }, [connection])


    return <DuckdbContext.Provider value={{ db, connection }}>
        {children}
    </DuckdbContext.Provider>
}


const useDuckdb = () => {

    const context = React.useContext(DuckdbContext);

    console.log("DuckDB Context:", context);

    const { db, connection } = context as DuckdbContextValue;

    const runQuery = (query: string) => {

        if (!context || !connection) {
            console.error("DuckDB connection is not available.");
            return;
        }

        connection.then((conn: duckdb.AsyncDuckDBConnection) => {
            conn.query(query).then((result: any) => {
                result.toArray()?.map((row: any) => console.log(JSON.stringify(row)));
            }).catch((err: any) => {
                console.error("Error running query:", err);
            });
        }).catch((err: any) => {
            console.error("Error getting connection:", err);
        });
    }

    const getSchema = (query: string) => {
        if (!context || !connection) {
            console.error("DuckDB connection is not available.");
            return;
        }

        connection.then((conn: duckdb.AsyncDuckDBConnection) => {
            conn.query(query).then((result: any) => {

                result.toArray()?.map((row: any)=>console.log(Object.entries(row)))

            }).catch((err: any) => {
                console.error("Error running query:", err);
            });
        }).catch((err: any) => {
            console.error("Error getting connection:", err);
        });
    }


    return {
        getSchema,
        runQuery,
        db
    }
}

export {
    DuckdbProvider,
    useDuckdb
}