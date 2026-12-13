package com.aurelia.commerce.dto;

import com.aurelia.commerce.entity.Account;
import com.aurelia.commerce.enums.Role;
import jakarta.validation.constraints.*;

public final class AuthDtos {
    private AuthDtos() {}

    public record Register(@NotBlank @Size(max = 100) String name,
                           @NotBlank @Email @Size(max = 254) String email,
                           @NotBlank @Size(min = 8, max = 72) String password) {}

    public record Login(@NotBlank @Email @Size(max = 254) String email,
                        @NotBlank @Size(max = 72) String password) {}

    public record Profile(long id, String name, String email, Role role) {
        public static Profile of(Account account) {
            return new Profile(account.id(), account.name(), account.email(), account.role());
        }
    }

    public record Session(String token, Profile user) {}
}
