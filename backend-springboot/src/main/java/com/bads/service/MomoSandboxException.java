package com.bads.service;

public class MomoSandboxException extends RuntimeException {
    public MomoSandboxException(String message, Throwable cause) {
        super(message, cause);
    }

    public MomoSandboxException(String message) {
        super(message);
    }
}
