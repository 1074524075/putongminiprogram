import { ConfigService } from '@nestjs/config';
type UploadParams = {
    originalName?: string;
    mimeType?: string;
    folder?: string;
    buffer: Buffer;
};
export declare class StorageService {
    private readonly configService;
    constructor(configService: ConfigService);
    private sanitizeFolder;
    private guessExt;
    uploadImage(params: UploadParams): Promise<{
        provider: string;
        key: string;
        url: string;
    }>;
}
export {};
