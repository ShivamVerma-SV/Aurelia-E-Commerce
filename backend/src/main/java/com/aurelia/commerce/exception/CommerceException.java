package com.aurelia.commerce.exception;

import org.springframework.http.HttpStatus;

public final class CommerceException extends RuntimeException {
    private final HttpStatus status;

    public CommerceException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus status() {
        return status;
    }

    public static CommerceException missing(String message) {
        return new CommerceException(HttpStatus.NOT_FOUND, message);
    }

    public static CommerceException conflict(String message) {
        return new CommerceException(HttpStatus.CONFLICT, message);
    }
}
