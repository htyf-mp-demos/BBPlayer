declare module 'sql.js/dist/sql-asm.js' {
  interface QueryResult {
    columns: string[];
    values: (string | number | null | Uint8Array)[][];
  }
  interface Database {
    exec(sql: string): QueryResult[];
    close(): void;
  }
  interface SqlJs {
    Database: new (data?: Uint8Array) => Database;
  }
  const init: () => Promise<SqlJs>;
  export default init;
}
