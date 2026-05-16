export declare function normalizePublicBaseUrl(value?: string | null): string;
export declare function resolvePublicBaseUrl(params: {
    configured?: string | null;
    protocol?: string | null;
    host?: string | null;
}): string;
export declare function buildPublicUrl(baseUrl: string, path: string): string;
