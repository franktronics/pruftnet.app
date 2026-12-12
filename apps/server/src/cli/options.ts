import { Flag } from 'effect/cli'
import { Context, Option } from 'effect'

import {
    configEnvironmentVariable,
    defaultPort,
    logFormats,
    loopbackHosts,
    settingEnvironmentVariable,
    type SettingFlags,
} from '#server/settings/settings'

const environmentHint = (variable: string) => ` [env: ${variable}]`

export const configOption = Flag.String('config').pipe(
    Flag.withAlias('c'),
    Flag.withDescription(
        `JSON configuration file. Defaults to the per-user file printed by "config path".${environmentHint(configEnvironmentVariable)}`,
    ),
    Flag.optional,
)

export const jsonOption = Flag.Boolean('json').pipe(
    Flag.withDescription('Print machine-readable JSON.'),
    Flag.withDefault(false),
    Flag.withoutNegation,
)

/** Options shared by every command that resolves server settings. */
export const settingOptions = {
    config: configOption,
    host: Flag.String('host').pipe(
        Flag.withDescription(
            `Loopback address to bind: ${loopbackHosts.join(', ')}. Default 127.0.0.1.${environmentHint(settingEnvironmentVariable('host'))}`,
        ),
        Flag.optional,
    ),
    port: Flag.Int('port').pipe(
        Flag.withAlias('p'),
        Flag.withDescription(
            `Port to listen on. Default ${defaultPort()}.${environmentHint(settingEnvironmentVariable('port'))}`,
        ),
        Flag.optional,
    ),
    // A boolean option cannot tell "absent" from "false", so each value has its own flag.
    strictPort: Flag.Boolean('strict-port').pipe(
        Flag.withDescription(
            `Fail instead of trying the next free port when the port is in use.${environmentHint(settingEnvironmentVariable('strictPort'))}`,
        ),
        Flag.withDefault(false),
        Flag.withoutNegation,
    ),
    noStrictPort: Flag.Boolean('no-strict-port').pipe(
        Flag.withDescription('Try the next free ports when the port is in use. Default.'),
        Flag.withDefault(false),
        Flag.withoutNegation,
    ),
    dataDir: Flag.String('data-dir').pipe(
        Flag.withDescription(
            `Directory for the database, captures and exports.${environmentHint(settingEnvironmentVariable('dataDir'))}`,
        ),
        Flag.optional,
    ),
    logFormat: Flag.Literals('log-format', logFormats).pipe(
        Flag.withDescription(
            `Log output format. Default pretty.${environmentHint(settingEnvironmentVariable('logFormat'))}`,
        ),
        Flag.optional,
    ),
}

/**
 * `--log-level` cannot be declared per command: effect/cli reserves it as a built-in global flag
 * that sets the minimum log level directly. It is removed before parsing and provided to
 * commands through this service, so it keeps flag precedence over the environment and file.
 */
export class LogLevelFlag extends Context.Service<LogLevelFlag, string | undefined>()(
    '@repo/server/cli/LogLevelFlag',
) {}

/** Removes `--log-level <level>` and `--log-level=<level>`; the last occurrence wins. */
export function extractLogLevel(args: ReadonlyArray<string>) {
    const remaining: string[] = []
    let logLevel: string | undefined
    for (let index = 0; index < args.length; index += 1) {
        const arg = args[index]!
        if (arg === '--log-level') {
            logLevel = args[index + 1] ?? ''
            index += 1
        } else if (arg.startsWith('--log-level=')) {
            logLevel = arg.slice('--log-level='.length)
        } else {
            remaining.push(arg)
        }
    }
    return { args: remaining, logLevel }
}

interface ParsedSettingOptions {
    readonly host: Option.Option<string>
    readonly port: Option.Option<number>
    readonly strictPort: boolean
    readonly noStrictPort: boolean
    readonly dataDir: Option.Option<string>
    readonly logFormat: Option.Option<string>
}

function strictPortFlag(parsed: ParsedSettingOptions) {
    if (parsed.strictPort) return true
    if (parsed.noStrictPort) return false
    return undefined
}

export function toSettingFlags(
    parsed: ParsedSettingOptions,
    logLevel: string | undefined,
): SettingFlags {
    return {
        host: Option.getOrUndefined(parsed.host),
        port: Option.getOrUndefined(parsed.port),
        strictPort: strictPortFlag(parsed),
        dataDir: Option.getOrUndefined(parsed.dataDir),
        logLevel,
        logFormat: Option.getOrUndefined(parsed.logFormat),
    }
}
