import { CanActivate, ExecutionContext } from '@nestjs/common';
import { AuthTokenService } from './auth-token.service';
export declare class AuthGuard implements CanActivate {
    private readonly authTokenService;
    constructor(authTokenService: AuthTokenService);
    canActivate(context: ExecutionContext): boolean;
}
