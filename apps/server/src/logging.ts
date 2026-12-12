import { Layer, LogLevel, Logger, References } from 'effect'

import type { LogFormat, LogLevelName } from '#server/settings/settings'

const loggers: Record<LogFormat, Layer.Layer<never>> = {
    pretty: Logger.layer([Logger.consolePretty()]),
    logfmt: Logger.layer([Logger.consoleLogFmt]),
    json: Logger.layer([Logger.consoleJson]),
}

const levels: Record<LogLevelName, LogLevel.LogLevel> = {
    all: 'All',
    trace: 'Trace',
    debug: 'Debug',
    info: 'Info',
    warning: 'Warn',
    error: 'Error',
    fatal: 'Fatal',
    none: 'None',
}

export function loggingLayer(format: LogFormat, level: LogLevelName) {
    return Layer.merge(loggers[format], Layer.succeed(References.MinimumLogLevel, levels[level]))
}
