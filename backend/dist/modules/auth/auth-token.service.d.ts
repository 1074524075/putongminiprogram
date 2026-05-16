import { ConfigService } from '@nestjs/config';
export type AuthTokenPayload = {
    userId: string;
    exp: number;
};
export declare class AuthTokenService {
    private readonly configService;
    constructor(configService: ConfigService);
    private getSecret;
    sign(userId: string): string;
    verify(token: string): AuthTokenPayload;
}
