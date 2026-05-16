"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CurrentUserId = void 0;
const common_1 = require("@nestjs/common");
exports.CurrentUserId = (0, common_1.createParamDecorator)((_, ctx) => {
    const request = ctx.switchToHttp().getRequest();
    if (!request.user?.userId) {
        throw new common_1.UnauthorizedException('未获取到当前登录用户');
    }
    return request.user.userId;
});
//# sourceMappingURL=current-user.decorator.js.map