"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizePublicBaseUrl = normalizePublicBaseUrl;
exports.resolvePublicBaseUrl = resolvePublicBaseUrl;
exports.buildPublicUrl = buildPublicUrl;
function normalizePublicBaseUrl(value) {
    return (value || '').trim().replace(/\/+$/, '');
}
function resolvePublicBaseUrl(params) {
    const configured = normalizePublicBaseUrl(params.configured);
    if (configured) {
        return configured;
    }
    const protocol = (params.protocol || 'https').trim();
    const host = (params.host || '').trim();
    if (!host) {
        return '';
    }
    return `${protocol}://${host}`.replace(/\/+$/, '');
}
function buildPublicUrl(baseUrl, path) {
    if (!baseUrl) {
        return path.startsWith('/') ? path : `/${path}`;
    }
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${baseUrl}${normalizedPath}`;
}
//# sourceMappingURL=url.helper.js.map