import { ConfirmMockPaymentDto } from './dto/confirm-mock-payment.dto';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { PaymentsService } from './payments.service';
export declare class PaymentsController {
    private readonly paymentsService;
    constructor(paymentsService: PaymentsService);
    createPayment(dto: CreatePaymentDto, userId: string): Promise<{
        item: {
            id: string;
            payNo: string;
            bizType: "store_order" | "service_order";
            bizOrderId: string;
            amount: number;
            status: string;
            payChannel: string;
            mockPaySupported: boolean;
        };
    }>;
    confirmMockPayment(id: string, dto: ConfirmMockPaymentDto, userId: string): Promise<{
        item: {
            id: string;
            payNo: string;
            bizType: string;
            bizOrderId: string;
            amount: number;
            status: string;
            thirdPartyTradeNo: string;
            paidAt: Date | null;
        };
    }>;
}
