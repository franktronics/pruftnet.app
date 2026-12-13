import { Schema } from 'effect'

export const DecimalString = Schema.String.pipe(Schema.check(Schema.isPattern(/^(0|[1-9][0-9]*)$/)))
export const CaptureId = Schema.String.pipe(Schema.check(Schema.isPattern(/^[0-9a-f]{32}$/)))

export class PacketKey extends Schema.Class<PacketKey>('PacketKey')({
    captureId: CaptureId,
    packetId: DecimalString,
}) {}

export class ReplayCaptureSource extends Schema.TaggedClass<ReplayCaptureSource>()('Replay', {
    fileId: Schema.NonEmptyString,
}) {}

export class LiveCaptureInterface extends Schema.Class<LiveCaptureInterface>(
    'LiveCaptureInterface',
)({
    name: Schema.NonEmptyString,
    promiscuous: Schema.Boolean,
    monitorMode: Schema.Boolean,
    linkType: Schema.NullOr(Schema.Int),
    timestampType: Schema.NullOr(Schema.NonEmptyString),
}) {}

export class LiveCaptureSource extends Schema.TaggedClass<LiveCaptureSource>()('Live', {
    interfaces: Schema.NonEmptyArray(LiveCaptureInterface),
    bpfFilter: Schema.String.pipe(Schema.check(Schema.isMaxLength(4096))),
    snaplen: Schema.Number.pipe(
        Schema.check(Schema.isInt()),
        Schema.check(Schema.isBetween({ minimum: 64, maximum: 262_144 })),
    ),
    pcapBufferSizeBytes: Schema.Number.pipe(
        Schema.check(Schema.isInt()),
        Schema.check(Schema.isBetween({ minimum: 1_048_576, maximum: 536_870_912 })),
    ),
    readTimeoutMs: Schema.Number.pipe(
        Schema.check(Schema.isInt()),
        Schema.check(Schema.isBetween({ minimum: 0, maximum: 10_000 })),
    ),
    dispatchBatchSize: Schema.Number.pipe(
        Schema.check(Schema.isInt()),
        Schema.check(Schema.isBetween({ minimum: 1, maximum: 4096 })),
    ),
    ringSlots: Schema.Number.pipe(
        Schema.check(Schema.isInt()),
        Schema.check(Schema.isBetween({ minimum: 64, maximum: 262_144 })),
    ),
    captureQueueBytes: Schema.Number.pipe(
        Schema.check(Schema.isInt()),
        Schema.check(Schema.isBetween({ minimum: 1_048_576, maximum: 1_073_741_824 })),
    ),
    maxTotalRingBytes: Schema.Number.pipe(
        Schema.check(Schema.isInt()),
        Schema.check(Schema.isBetween({ minimum: 1_048_576, maximum: 1_073_741_824 })),
    ),
    spoolMaxTotalBytes: DecimalString,
    spoolSegmentBytes: DecimalString,
    spoolMaxSegments: Schema.Number.pipe(
        Schema.check(Schema.isInt()),
        Schema.check(Schema.isBetween({ minimum: 0, maximum: 65_536 })),
    ),
    spoolRingMode: Schema.Boolean,
    spoolTemporary: Schema.Boolean,
}) {}

export const CaptureSource = Schema.Union([ReplayCaptureSource, LiveCaptureSource])
export type CaptureSource = Schema.Schema.Type<typeof CaptureSource>

export const CaptureSessionState = Schema.Literals([
    'starting',
    'running',
    'stopping',
    'stopped',
    'completed',
    'failed',
])

export class CaptureSession extends Schema.Class<CaptureSession>('CaptureSession')({
    captureId: CaptureId,
    state: CaptureSessionState,
    source: CaptureSource,
    registryRevision: DecimalString,
    startedAtNs: DecimalString,
    stoppedAtNs: Schema.NullOr(DecimalString),
    failure: Schema.NullOr(Schema.String),
}) {}

export const DurableCaptureState = Schema.Literals([
    'preparing',
    'capturing',
    'stopping',
    'stopped',
    'failed',
    'interrupted',
    'recovering',
    'deleting',
    'deleted',
])
export type DurableCaptureState = Schema.Schema.Type<typeof DurableCaptureState>

export class CaptureFailure extends Schema.Class<CaptureFailure>('CaptureFailure')({
    code: Schema.NonEmptyString,
    message: Schema.NonEmptyString,
    recoverable: Schema.Boolean,
}) {}

export class CaptureRecord extends Schema.Class<CaptureRecord>('CaptureRecord')({
    captureId: CaptureId,
    state: DurableCaptureState,
    source: CaptureSource,
    interfaceNames: Schema.Array(Schema.String),
    sourceFormat: Schema.Literals(['pcapng', 'pcap']),
    registryRevision: DecimalString,
    startedAtNs: DecimalString,
    stoppedAtNs: Schema.NullOr(DecimalString),
    packetCount: DecimalString,
    retainedBytes: DecimalString,
    retainedPortionOnly: Schema.Boolean,
    failure: Schema.NullOr(CaptureFailure),
}) {}

export class CaptureRecordList extends Schema.Class<CaptureRecordList>('CaptureRecordList')({
    captures: Schema.Array(CaptureRecord),
}) {}

export class OpenCaptureResult extends Schema.Class<OpenCaptureResult>('OpenCaptureResult')({
    capture: CaptureRecord,
    session: CaptureSession,
}) {}

export const ExportFormat = Schema.Literals(['pcapng', 'pcap'])
export type ExportFormat = Schema.Schema.Type<typeof ExportFormat>
export const ExportId = Schema.String.pipe(Schema.check(Schema.isPattern(/^[0-9a-f]{32}$/)))

export const ExportProgressPhase = Schema.Literals([
    'preparing',
    'encoding',
    'reusing',
    'finalizing',
    'delivering',
])
export type ExportProgressPhase = Schema.Schema.Type<typeof ExportProgressPhase>

export const ExportJobState = Schema.Literals(['running', 'completed', 'failed'])
export type ExportJobState = Schema.Schema.Type<typeof ExportJobState>
export const MAX_RECENT_EXPORT_JOBS = 8

export class ExportJobFailure extends Schema.Class<ExportJobFailure>('ExportJobFailure')({
    title: Schema.String,
    message: Schema.String,
    retryable: Schema.Boolean,
}) {}

export class ExportJob extends Schema.Class<ExportJob>('ExportJob')({
    exportId: ExportId,
    captureId: CaptureId,
    captureStartedAtNs: DecimalString,
    format: ExportFormat,
    destinationKind: Schema.Literals(['desktop', 'server']),
    destinationLabel: Schema.NonEmptyString.pipe(Schema.check(Schema.isMaxLength(4096))),
    state: ExportJobState,
    phase: ExportProgressPhase,
    packetsTotal: DecimalString,
    packetsWritten: DecimalString,
    bytesWritten: DecimalString,
    estimatedBytes: DecimalString,
    retainedPortionOnly: Schema.NullOr(Schema.Boolean),
    checksumSha256: Schema.NullOr(Schema.String),
    finalSize: Schema.NullOr(DecimalString),
    downloadPath: Schema.NullOr(Schema.String),
    failure: Schema.NullOr(ExportJobFailure),
    startedAtNs: DecimalString,
    finishedAtNs: Schema.NullOr(DecimalString),
}) {}

export class ExportJobList extends Schema.Class<ExportJobList>('ExportJobList')({
    exports: Schema.Array(ExportJob),
}) {}

export class CaptureStorageUsage extends Schema.Class<CaptureStorageUsage>('CaptureStorageUsage')({
    captureCount: DecimalString,
    databaseBytes: DecimalString,
    captureBytes: DecimalString,
    exportBytes: DecimalString,
}) {}

export class ResetCaptureStorageRequest extends Schema.Class<ResetCaptureStorageRequest>(
    'ResetCaptureStorageRequest',
)({
    /** Stops the running capture first instead of refusing the reset. */
    stopActiveCapture: Schema.Boolean,
}) {}

export class CaptureStorageResetResult extends Schema.Class<CaptureStorageResetResult>(
    'CaptureStorageResetResult',
)({
    deletedCaptures: DecimalString,
    reclaimedBytes: DecimalString,
    usage: CaptureStorageUsage,
}) {}

export class DesktopExportDestination extends Schema.TaggedClass<DesktopExportDestination>()(
    'Desktop',
    { destinationToken: Schema.NonEmptyString },
) {}

export class ServerExportDestination extends Schema.TaggedClass<ServerExportDestination>()(
    'Server',
    {},
) {}

export const ExportDestination = Schema.Union([DesktopExportDestination, ServerExportDestination])
export type ExportDestination = Schema.Schema.Type<typeof ExportDestination>

export class CreateExportRequest extends Schema.Class<CreateExportRequest>('CreateExportRequest')({
    captureId: CaptureId,
    format: ExportFormat,
    destination: ExportDestination,
    destinationLabel: Schema.NonEmptyString.pipe(Schema.check(Schema.isMaxLength(4096))),
}) {}

export class StartCaptureRequest extends Schema.Class<StartCaptureRequest>('StartCaptureRequest')({
    source: CaptureSource,
}) {}

export class CaptureIdRequest extends Schema.Class<CaptureIdRequest>('CaptureIdRequest')({
    captureId: CaptureId,
}) {}

export class CaptureInterfaceRequest extends Schema.Class<CaptureInterfaceRequest>(
    'CaptureInterfaceRequest',
)({
    name: Schema.NonEmptyString,
    monitorMode: Schema.Boolean,
}) {}

export class CaptureInterfaceAddress extends Schema.Class<CaptureInterfaceAddress>(
    'CaptureInterfaceAddress',
)({
    family: Schema.Literals(['IPv4', 'IPv6']),
    address: Schema.NonEmptyString,
}) {}

export class CaptureInterface extends Schema.Class<CaptureInterface>('CaptureInterface')({
    name: Schema.NonEmptyString,
    description: Schema.String,
    addresses: Schema.Array(CaptureInterfaceAddress),
    isLoopback: Schema.Boolean,
    isUp: Schema.Boolean,
    isRunning: Schema.Boolean,
    isWireless: Schema.Boolean,
}) {}

export class CaptureLinkType extends Schema.Class<CaptureLinkType>('CaptureLinkType')({
    value: Schema.Int,
    name: Schema.String,
    description: Schema.String,
    isDefault: Schema.Boolean,
    parserSupported: Schema.Boolean,
}) {}

export class CaptureTimestampType extends Schema.Class<CaptureTimestampType>(
    'CaptureTimestampType',
)({
    value: Schema.Int,
    name: Schema.String,
    description: Schema.String,
}) {}

export class CaptureInterfaceCapabilities extends Schema.Class<CaptureInterfaceCapabilities>(
    'CaptureInterfaceCapabilities',
)({
    name: Schema.NonEmptyString,
    canSetMonitorMode: Schema.Boolean,
    linkTypes: Schema.Array(CaptureLinkType),
    timestampTypes: Schema.Array(CaptureTimestampType),
    warnings: Schema.Array(Schema.String),
}) {}

export class PacketSummaryColumn extends Schema.Class<PacketSummaryColumn>('PacketSummaryColumn')({
    key: Schema.Literals(['source', 'destination', 'protocol', 'length', 'info']),
    value: Schema.String.pipe(Schema.check(Schema.isMaxLength(256))),
}) {}

export const PacketSummaryParseCondition = Schema.Literals([
    'complete',
    'partial',
    'malformed',
    'resourceLimit',
])
export type PacketSummaryParseCondition = Schema.Schema.Type<typeof PacketSummaryParseCondition>

export class PacketSummary extends Schema.Class<PacketSummary>('PacketSummary')({
    cursor: DecimalString,
    key: PacketKey,
    timestampNs: DecimalString,
    interfaceId: Schema.Number.pipe(
        Schema.check(Schema.isInt()),
        Schema.check(Schema.isGreaterThanOrEqualTo(0)),
    ),
    capturedLength: Schema.Number.pipe(
        Schema.check(Schema.isInt()),
        Schema.check(Schema.isGreaterThanOrEqualTo(0)),
    ),
    wireLength: Schema.Number.pipe(
        Schema.check(Schema.isInt()),
        Schema.check(Schema.isGreaterThanOrEqualTo(0)),
    ),
    linkType: Schema.Number.pipe(
        Schema.check(Schema.isInt()),
        Schema.check(Schema.isGreaterThanOrEqualTo(0)),
    ),
    captureFlags: Schema.Number.pipe(
        Schema.check(Schema.isInt()),
        Schema.check(Schema.isGreaterThanOrEqualTo(0)),
    ),
    parseCondition: PacketSummaryParseCondition,
    protocolPath: Schema.Array(
        Schema.Number.pipe(Schema.check(Schema.isInt()), Schema.check(Schema.isGreaterThan(0))),
    ),
    columns: Schema.Array(PacketSummaryColumn),
    analysisRevision: DecimalString,
}) {}

const PacketSummaryFilterText = Schema.String.pipe(Schema.check(Schema.isMaxLength(256)))
const PacketSummaryRowIndex = Schema.Number.pipe(
    Schema.check(Schema.isInt()),
    Schema.check(Schema.isBetween({ minimum: 0, maximum: Number.MAX_SAFE_INTEGER })),
)

export class PacketSummaryFilter extends Schema.Class<PacketSummaryFilter>('PacketSummaryFilter')({
    search: PacketSummaryFilterText,
    minRelativeTimestampNs: Schema.NullOr(DecimalString),
    maxRelativeTimestampNs: Schema.NullOr(DecimalString),
    protocolIds: Schema.Array(
        Schema.Number.pipe(Schema.check(Schema.isInt()), Schema.check(Schema.isGreaterThan(0))),
    ).pipe(Schema.check(Schema.isMaxLength(256))),
    interfaceIds: Schema.Array(
        Schema.Number.pipe(
            Schema.check(Schema.isInt()),
            Schema.check(Schema.isGreaterThanOrEqualTo(0)),
        ),
    ).pipe(Schema.check(Schema.isMaxLength(256))),
    minWireLength: Schema.NullOr(
        Schema.Number.pipe(
            Schema.check(Schema.isInt()),
            Schema.check(Schema.isGreaterThanOrEqualTo(0)),
            Schema.check(Schema.isLessThanOrEqualTo(0xffffffff)),
        ),
    ),
    maxWireLength: Schema.NullOr(
        Schema.Number.pipe(
            Schema.check(Schema.isInt()),
            Schema.check(Schema.isGreaterThanOrEqualTo(0)),
            Schema.check(Schema.isLessThanOrEqualTo(0xffffffff)),
        ),
    ),
    parseConditions: Schema.Array(PacketSummaryParseCondition).pipe(
        Schema.check(Schema.isMaxLength(4)),
    ),
    source: PacketSummaryFilterText,
    destination: PacketSummaryFilterText,
}) {}

export class ReadPacketSummariesRequest extends Schema.Class<ReadPacketSummariesRequest>(
    'ReadPacketSummariesRequest',
)({
    captureId: CaptureId,
    afterCursor: Schema.optional(DecimalString),
    limit: Schema.Number.pipe(
        Schema.check(Schema.isInt()),
        Schema.check(Schema.isBetween({ minimum: 1, maximum: 1024 })),
    ),
}) {}

export class StreamPacketSummariesRequest extends Schema.Class<StreamPacketSummariesRequest>(
    'StreamPacketSummariesRequest',
)({
    captureId: CaptureId,
    afterCursor: Schema.optional(DecimalString),
}) {}

export class PacketSummaryBatch extends Schema.Class<PacketSummaryBatch>('PacketSummaryBatch')({
    originTimestampNs: Schema.optional(DecimalString),
    captureId: CaptureId,
    firstCursor: Schema.NullOr(DecimalString),
    lastCursor: Schema.NullOr(DecimalString),
    oldestAvailableCursor: Schema.NullOr(DecimalString),
    newestAvailableCursor: Schema.NullOr(DecimalString),
    gapBeforeFirst: Schema.Boolean,
    captureComplete: Schema.Boolean,
    summaries: Schema.Array(PacketSummary),
}) {}

export class PacketSummaryManifestRequest extends Schema.Class<PacketSummaryManifestRequest>(
    'PacketSummaryManifestRequest',
)({
    captureId: CaptureId,
    filter: Schema.NullOr(PacketSummaryFilter),
}) {}

export class PacketSummaryManifest extends Schema.Class<PacketSummaryManifest>(
    'PacketSummaryManifest',
)({
    initialSummaries: Schema.optional(Schema.Array(PacketSummary)),
    indexing: Schema.optional(Schema.Boolean),
    captureId: CaptureId,
    revision: DecimalString,
    rowCount: PacketSummaryRowIndex,
    totalRowCount: PacketSummaryRowIndex,
    originTimestampNs: Schema.NullOr(DecimalString),
    lastTimestampNs: Schema.NullOr(DecimalString),
    hasGaps: Schema.Boolean,
    captureComplete: Schema.Boolean,
}) {}

export class ReadPacketSummaryRangeRequest extends Schema.Class<ReadPacketSummaryRangeRequest>(
    'ReadPacketSummaryRangeRequest',
)({
    captureId: CaptureId,
    revision: DecimalString,
    filter: Schema.NullOr(PacketSummaryFilter),
    startIndex: PacketSummaryRowIndex,
    limit: Schema.Number.pipe(
        Schema.check(Schema.isInt()),
        Schema.check(Schema.isBetween({ minimum: 1, maximum: 2048 })),
    ),
}) {}

export class PacketSummaryRange extends Schema.Class<PacketSummaryRange>('PacketSummaryRange')({
    captureId: CaptureId,
    revision: DecimalString,
    startIndex: PacketSummaryRowIndex,
    summaries: Schema.Array(PacketSummary).pipe(Schema.check(Schema.isMaxLength(2048))),
}) {}

export class RegistryRevisionRequest extends Schema.Class<RegistryRevisionRequest>(
    'RegistryRevisionRequest',
)({
    registryRevision: DecimalString,
}) {}

export class ProtocolDescriptor extends Schema.Class<ProtocolDescriptor>('ProtocolDescriptor')({
    id: Schema.Number.pipe(Schema.check(Schema.isInt()), Schema.check(Schema.isGreaterThan(0))),
    key: Schema.NonEmptyString,
    displayName: Schema.NonEmptyString,
    visibilityFlags: Schema.Number.pipe(
        Schema.check(Schema.isInt()),
        Schema.check(Schema.isGreaterThanOrEqualTo(0)),
    ),
}) {}

export class FieldDescriptor extends Schema.Class<FieldDescriptor>('FieldDescriptor')({
    id: Schema.Number.pipe(Schema.check(Schema.isInt()), Schema.check(Schema.isGreaterThan(0))),
    protocolId: Schema.Number.pipe(
        Schema.check(Schema.isInt()),
        Schema.check(Schema.isGreaterThan(0)),
    ),
    key: Schema.NonEmptyString,
    displayName: Schema.NonEmptyString,
    valueType: Schema.Literals([
        'protocol',
        'unsigned',
        'signed',
        'boolean',
        'bytes',
        'string',
        'generatedText',
    ]),
    visibilityFlags: Schema.Number.pipe(
        Schema.check(Schema.isInt()),
        Schema.check(Schema.isGreaterThanOrEqualTo(0)),
    ),
}) {}

export class RegistrySnapshot extends Schema.Class<RegistrySnapshot>('RegistrySnapshot')({
    registryRevision: DecimalString,
    protocols: Schema.Array(ProtocolDescriptor),
    fields: Schema.Array(FieldDescriptor),
}) {}

export class InterfaceCaptureStats extends Schema.Class<InterfaceCaptureStats>(
    'InterfaceCaptureStats',
)({
    interfaceId: Schema.Number.pipe(
        Schema.check(Schema.isInt()),
        Schema.check(Schema.isGreaterThanOrEqualTo(0)),
    ),
    interfaceName: Schema.String,
    linkType: Schema.Int,
    packetsObserved: DecimalString,
    captureQueueAccepted: DecimalString,
    captureQueueFullDrops: DecimalString,
    captureQueueOversizeDrops: DecimalString,
    invalidCallbackDrops: DecimalString,
    pcapDispatchCalls: DecimalString,
    pcapDispatchErrors: DecimalString,
    pcapStatsReadFailures: DecimalString,
    pcapReceived: DecimalString,
    pcapKernelDrops: DecimalString,
    pcapInterfaceDrops: DecimalString,
    captureQueueDepth: DecimalString,
    captureQueueCapacityPackets: DecimalString,
    captureQueueCapacityBytes: DecimalString,
    captureQueueBytes: DecimalString,
    captureQueueMaxDepth: DecimalString,
    captureQueueMaxBytes: DecimalString,
    captureThreadRunning: Schema.Boolean,
}) {}

export class CaptureStats extends Schema.Class<CaptureStats>('CaptureStats')({
    captureId: CaptureId,
    interfaces: Schema.Array(InterfaceCaptureStats),
    packetsObserved: DecimalString,
    captureQueueAccepted: DecimalString,
    captureQueueFullDrops: DecimalString,
    captureQueueOversizeDrops: DecimalString,
    invalidCallbackDrops: DecimalString,
    pcapDispatchCalls: DecimalString,
    pcapDispatchErrors: DecimalString,
    pcapStatsReadFailures: DecimalString,
    pcapReceived: DecimalString,
    pcapKernelDrops: DecimalString,
    pcapInterfaceDrops: DecimalString,
    captureQueueDepth: DecimalString,
    captureQueueCapacityPackets: DecimalString,
    captureQueueCapacityBytes: DecimalString,
    captureQueueBytes: DecimalString,
    captureQueueMaxDepth: DecimalString,
    captureQueueMaxBytes: DecimalString,
    packetsPersisted: DecimalString,
    spoolBytesWritten: DecimalString,
    spoolWriteRate: DecimalString,
    spoolSegments: DecimalString,
    spoolQuotaBytes: DecimalString,
    spoolBytesRetained: DecimalString,
    spoolEvictedPackets: DecimalString,
    spoolEvictedBytes: DecimalString,
    spoolWriteFailures: DecimalString,
    spoolFlushFailures: DecimalString,
    lastCommittedPacketId: DecimalString,
    writerInFlight: DecimalString,
    terminalWriteLosses: DecimalString,
    packetsAvailableForAnalysis: DecimalString,
    packetsAnalyzed: DecimalString,
    analysisBacklogPackets: DecimalString,
    analysisBacklogBytes: DecimalString,
    analysisErrors: DecimalString,
    analysisResourceLimits: DecimalString,
    summaryCount: DecimalString,
    summaryOldestCursor: Schema.NullOr(DecimalString),
    summaryNewestCursor: Schema.NullOr(DecimalString),
    analysisGapCount: DecimalString,
    analysisEvictedBeforeAnalysis: DecimalString,
    analysisRejects: DecimalString,
    writerRunning: Schema.Boolean,
    analyzerRunning: Schema.Boolean,
}) {}

export class CaptureStatSample extends Schema.Class<CaptureStatSample>('CaptureStatSample')({
    sampledAtNs: DecimalString,
    stats: CaptureStats,
}) {}

export class CaptureStatSampleList extends Schema.Class<CaptureStatSampleList>(
    'CaptureStatSampleList',
)({
    samples: Schema.Array(CaptureStatSample),
}) {}

export class ListCaptureStatSamplesRequest extends Schema.Class<ListCaptureStatSamplesRequest>(
    'ListCaptureStatSamplesRequest',
)({
    captureId: CaptureId,
    limit: Schema.Number.pipe(
        Schema.check(Schema.isInt()),
        Schema.check(Schema.isBetween({ minimum: 1, maximum: 10_000 })),
    ),
}) {}

export class ReadCaptureEventsRequest extends Schema.Class<ReadCaptureEventsRequest>(
    'ReadCaptureEventsRequest',
)({
    captureId: CaptureId,
    afterCursor: Schema.optional(DecimalString),
    limit: Schema.Number.pipe(
        Schema.check(Schema.isInt()),
        Schema.check(Schema.isBetween({ minimum: 1, maximum: 512 })),
    ),
}) {}

export class CaptureEvent extends Schema.Class<CaptureEvent>('CaptureEvent')({
    cursor: DecimalString,
    timestampNs: DecimalString,
    severity: Schema.Literals(['info', 'warning', 'error', 'fatal']),
    code: Schema.String,
    message: Schema.String,
    recoverable: Schema.Boolean,
    interfaceId: Schema.NullOr(
        Schema.Number.pipe(
            Schema.check(Schema.isInt()),
            Schema.check(Schema.isGreaterThanOrEqualTo(0)),
        ),
    ),
}) {}

export class CaptureEventBatch extends Schema.Class<CaptureEventBatch>('CaptureEventBatch')({
    captureId: CaptureId,
    gapBeforeFirst: Schema.Boolean,
    events: Schema.Array(CaptureEvent),
}) {}
