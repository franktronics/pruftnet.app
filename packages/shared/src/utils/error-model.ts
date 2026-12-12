import { Effect, Schema } from 'effect'

export const ErrorSeveritySchema = Schema.Literals(['error', 'warning'])

export const BasicErrorFields = {
    title: Schema.String,
    message: Schema.optional(Schema.String),
    whatToDo: Schema.optional(Schema.String),
    retryable: Schema.optional(Schema.Boolean),
    severity: ErrorSeveritySchema.pipe(
        Schema.withDecodingDefault(Effect.succeed('error' as const)),
        Schema.withConstructorDefault(Effect.succeed('error' as const)),
    ),
}

export const BasicErrorSchema = Schema.Struct(BasicErrorFields)

export type ErrorSeverity = Schema.Schema.Type<typeof ErrorSeveritySchema>
export type BasicError = Schema.Schema.Type<typeof BasicErrorSchema>
