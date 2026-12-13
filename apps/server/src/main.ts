import { CliError as CliParseError } from 'effect/cli'
import { NodeRuntime, NodeServices } from '@effect/platform-node'
import { Cause, Console, Effect, Exit, Option } from 'effect'

import { cliLayer, runCli } from './cli/app'
import { extractLogLevel, LogLevelFlag } from './cli/options'
import { CliError, ExitCode } from './errors'

function exitCodeOf(exit: Exit.Exit<unknown, unknown>): number {
    if (Exit.isSuccess(exit) || Cause.hasInterruptsOnly(exit.cause)) return ExitCode.success
    const failure = Cause.findErrorOption(exit.cause)
    if (Option.isSome(failure) && failure.value instanceof CliError) return failure.value.exitCode
    if (Option.isSome(failure) && CliParseError.isCliError(failure.value)) return ExitCode.usage
    return ExitCode.failure
}

function reportFailure(cause: Cause.Cause<unknown>) {
    if (Cause.hasInterruptsOnly(cause)) return Effect.void
    const failure = Cause.findErrorOption(cause)
    // effect/cli has already printed usage errors with the relevant help.
    if (Option.isSome(failure) && CliParseError.isCliError(failure.value)) return Effect.void
    if (Option.isSome(failure) && failure.value instanceof CliError) {
        const { message, hint } = failure.value
        return Console.error(hint ? `Error: ${message}\nHint: ${hint}` : `Error: ${message}`)
    }
    return Console.error(Cause.pretty(cause))
}

const { args, logLevel } = extractLogLevel(process.argv)

const userArgs = args.slice(2)

// Without a command, show help instead of silently exiting.
runCli(userArgs.length > 0 ? userArgs : ['--help']).pipe(
    Effect.provideService(LogLevelFlag, logLevel),
    Effect.tapCause(reportFailure),
    Effect.provide([cliLayer, NodeServices.layer]),
    NodeRuntime.runMain({
        disableErrorReporting: true,
        teardown: (exit, onExit) => onExit(exitCodeOf(exit)),
    }),
)
