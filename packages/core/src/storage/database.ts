import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'

import { drizzle } from 'drizzle-orm/node-sqlite'
import { migrate } from 'drizzle-orm/node-sqlite/migrator'
import { Context, Effect, Layer, Semaphore } from 'effect'

import { AppDataPaths } from './app-data-paths'
import { DatabaseError } from './errors'
import { InstanceLock } from './instance-lock'
import { checkDatabaseIntegrity } from './integrity-check'
import { SummaryQueryWorker, type SummaryIndexQuery, type SummaryIndexResult } from './query-worker'

export type DrizzleDatabase = ReturnType<typeof drizzle>

export interface DatabaseService {
    readonly summaryIndex: (
        query: SummaryIndexQuery,
    ) => Effect.Effect<SummaryIndexResult, DatabaseError>
    readonly read: <A>(
        operation: string,
        use: (database: DrizzleDatabase) => A,
    ) => Effect.Effect<A, DatabaseError>
    readonly write: <A>(
        operation: string,
        use: (database: DrizzleDatabase) => A,
    ) => Effect.Effect<A, DatabaseError>
    /** Rebuilds the file and truncates the WAL so space freed by bulk deletion returns to the OS. */
    readonly compact: () => Effect.Effect<void, DatabaseError>
}

export interface DatabaseLayerOptions {
    readonly migrationsFolder?: string
}

function databaseFailure(operation: string, cause: unknown) {
    return new DatabaseError({
        operation,
        message: `SQLite operation failed: ${operation}`,
        cause,
    })
}

export class Database extends Context.Service<Database, DatabaseService>()(
    '@repo/core/storage/Database',
) {
    static layerWith(options: DatabaseLayerOptions = {}) {
        return Layer.effect(
            Database,
            Effect.gen(function* () {
                const paths = yield* AppDataPaths
                const lock = yield* InstanceLock
                // A full check reads the whole file, so its cost grows with captured history.
                // Only an unreleased lock implies the previous writer may have damaged it.
                if (lock.previousShutdown === 'unclean') {
                    yield* Effect.tryPromise({
                        try: () => checkDatabaseIntegrity(paths.databasePath),
                        catch: (cause) => databaseFailure('check integrity', cause),
                    })
                }
                const database = yield* Effect.acquireRelease(
                    Effect.try({
                        try: () => {
                            let connection: DatabaseSync | undefined
                            try {
                                connection = new DatabaseSync(paths.databasePath, {
                                    enableForeignKeyConstraints: true,
                                    enableDoubleQuotedStringLiterals: false,
                                    timeout: 5_000,
                                    readBigInts: true,
                                })
                                connection.exec('PRAGMA journal_mode = WAL')
                                connection.exec('PRAGMA foreign_keys = ON')
                                connection.exec('PRAGMA busy_timeout = 5000')
                                const database = drizzle({ client: connection })
                                migrate(database, {
                                    migrationsFolder:
                                        options.migrationsFolder ??
                                        process.env.PRUFTNET_MIGRATIONS_DIR ??
                                        fileURLToPath(new URL('../../drizzle', import.meta.url)),
                                    migrationsTable: 'schema_migrations',
                                })
                                return { connection, database }
                            } catch (cause) {
                                connection?.close()
                                throw cause
                            }
                        },
                        catch: (cause) => databaseFailure('open and migrate', cause),
                    }),
                    ({ connection }) =>
                        Effect.sync(() => {
                            connection.exec('PRAGMA wal_checkpoint(TRUNCATE)')
                            connection.close()
                        }).pipe(Effect.orDie),
                )
                const run = <A>(operation: string, use: (connection: DrizzleDatabase) => A) =>
                    Effect.try({
                        try: () => use(database.database),
                        catch: (cause) => databaseFailure(operation, cause),
                    })
                const queryWorker = yield* Effect.acquireRelease(
                    Effect.sync(() => new SummaryQueryWorker(paths.databasePath)),
                    (worker) => Effect.promise(() => worker.close()),
                )
                const queryPermit = yield* Semaphore.make(1)
                return Database.of({
                    summaryIndex: (query) =>
                        queryPermit.withPermits(1)(
                            Effect.tryPromise({
                                try: (signal) => queryWorker.query(query, signal),
                                catch: (cause) => databaseFailure('index packet summaries', cause),
                            }),
                        ),
                    read: run,
                    write: run,
                    compact: () =>
                        Effect.try({
                            try: () => {
                                database.connection.exec('VACUUM')
                                database.connection.exec('PRAGMA wal_checkpoint(TRUNCATE)')
                            },
                            catch: (cause) => databaseFailure('compact', cause),
                        }),
                })
            }),
        )
    }

    static readonly layer = Database.layerWith()
}
