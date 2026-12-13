package com.aurelia.commerce.repository;

import java.util.Optional;

import com.aurelia.commerce.entity.Account;
import com.aurelia.commerce.enums.Role;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AccountRepository extends JpaRepository<Account, Long> {
    Optional<Account> findByEmail(String email);
    long countByRole(Role role);
}
