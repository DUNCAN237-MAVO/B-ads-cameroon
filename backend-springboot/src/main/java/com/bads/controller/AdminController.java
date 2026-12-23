package com.bads.controller;

import com.bads.model.PaymentStatus;
import com.bads.repository.PaymentRepository;
import com.bads.repository.UserRepository;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private final PaymentRepository payments;
    private final UserRepository users;

    public AdminController(PaymentRepository payments, UserRepository users) {
        this.payments = payments;
        this.users = users;
    }

    @GetMapping("/metrics")
    public Map<String, Long> metrics() {
        long singleExports = payments.countByPurchaseTypeInAndStatus(List.of("EXPORT_SINGLE"), PaymentStatus.SUCCESSFUL);
        long exportPacks = payments.countByPurchaseTypeInAndStatus(List.of("EXPORT_PACK"), PaymentStatus.SUCCESSFUL);
        long subscriptions = payments.countByPurchaseTypeInAndStatus(
            List.of("PRO_SUBSCRIPTION", "BUSINESS_SUBSCRIPTION"),
            PaymentStatus.SUCCESSFUL
        );
        return Map.of(
            "totalRevenue", payments.sumAmountByStatus(PaymentStatus.SUCCESSFUL),
            "totalUsers", users.count(),
            "totalPaidExports", singleExports + exportPacks * 3,
            "totalSubscriptions", subscriptions
        );
    }
}
