import { CliConfig, CliOutput, Command, GlobalFlag } from 'effect/cli'
import { releaseCommand, releaseName, releaseVersion } from '@repo/core'
import { Layer } from 'effect'

import { ExitCode } from '#server/errors'

import { configCommand } from './config'
import { doctorCommand } from './doctor'
import { interfacesCommand } from './interfaces'
import { serveCommand } from './serve'

const rootCommand = Command.make(releaseCommand).pipe(
    Command.withDescription(
        `${releaseName} local web server. It binds only to loopback addresses until authentication is implemented.`,
    ),
    Command.withSubcommands([serveCommand, doctorCommand, interfacesCommand, configCommand]),
)

const footer = [
    'EXIT CODES',
    `  ${ExitCode.success} success, ${ExitCode.failure} failure, ${ExitCode.usage} invalid usage or configuration, ${ExitCode.portUnavailable} port unavailable.`,
    '',
    'SETTINGS',
    '  Flags override environment variables, which override the configuration file. --log-level <all|trace|debug|info|warning|error|fatal|none> applies to every command (env: PRUFTNET_LOG_LEVEL, file key: logLevel).',
    '',
    '  Documentation: https://pruftnet.app',
].join('\n')

const defaultFormatter = CliOutput.defaultFormatter()

/**
 * CLI presentation: appends the exit code and settings summary to every help page, and prints the bare version so
 * scripts can compare it directly.
 */
const outputLayer = CliOutput.layer({
    ...defaultFormatter,
    formatVersion: (_name, version) => version,
    formatHelpDoc: (doc) => `${defaultFormatter.formatHelpDoc(doc).trimEnd()}\n\n${footer}\n`,
})

// `--log-level` is handled by the settings resolver (see LogLevelFlag), not the built-in flag.
const configLayer = CliConfig.layer({
    builtIns: GlobalFlag.BuiltIns.filter((flag) => flag !== GlobalFlag.LogLevel),
})

export const cliLayer = Layer.merge(outputLayer, configLayer)

/** Parses user arguments, without the Node executable and script path. */
export const runCli = Command.runWith(rootCommand, { version: releaseVersion })
