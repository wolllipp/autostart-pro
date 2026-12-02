package by.autostart.api.dto.payment;

import java.util.List;

public record PaymentLedgerResponse(Integer tuitionMinor, int paidMinor, Integer balanceMinor,
        List<PaymentEntryResponse> entries) {}
