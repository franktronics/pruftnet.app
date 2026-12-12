import { RpcClient, RpcSerialization } from 'effect/rpc'
import { FetchHttpClient, HttpClient, HttpClientRequest } from 'effect/http'
import { Layer } from 'effect'

function getRpcUrl() {
    if (typeof window === 'undefined') {
        return 'http://127.0.0.1:3000/rpc'
    }

    return window.pruftnet?.rpcUrl ?? new URL('/rpc', window.location.origin).toString()
}

export function getRpcEndpoint() {
    return new URL(getRpcUrl())
}

const rpcUrl = getRpcUrl()

export const RpcClientLive = RpcClient.layerProtocolHttp({
    url: rpcUrl,
    // The protocol joins `url` with an empty path segment, which appends a slash after the path or
    // the desktop token query. Send the configured URL unchanged instead.
    transformClient: HttpClient.mapRequest(HttpClientRequest.setUrl(new URL(rpcUrl))),
}).pipe(Layer.provide(RpcSerialization.layerNdjson), Layer.provide(FetchHttpClient.layer))
