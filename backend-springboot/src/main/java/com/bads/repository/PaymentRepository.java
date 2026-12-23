package com.bads.repository;

import com.bads.model.Payment;
import com.bads.model.PaymentStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    List<Payment> findByUserEmailOrderByCreatedAtDesc(String email);
    Optional<Payment> findByIdAndUserEmail(Long id, String email);
    Optional<Payment> findByIdempotencyKey(String idempotencyKey);
    long countByPurchaseTypeInAndStatus(List<String> purchaseTypes, PaymentStatus status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Payment p where p.id = :id")
    Optional<Payment> findByIdForUpdate(@Param("id") Long id);

    @Query("select coalesce(sum(p.amount), 0) from Payment p where p.status = :status")
    long sumAmountByStatus(@Param("status") PaymentStatus status);
}
