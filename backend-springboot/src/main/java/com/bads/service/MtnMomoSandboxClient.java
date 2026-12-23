package com.bads.service;

import com.bads.model.Payment;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Service
public class MtnMomoSandboxClient {
    private static final String TOKEN_CACHE_KEY = "bads:momo:sandbox:access-token";

    private final RestClient restClient;
    private final StringRedisTemplate redis;
    private final ObjectMapper objectMapper;
    private final String environment;
    private final String baseUrl;
    private final String subscriptionKey;
    private final String apiUser;
    private final String apiKey;
    private final String callbackUrl;

    public MtnMomoSandboxClient(
        RestClient.Builder restClientBuilder,
        StringRedisTemplate redis,
        ObjectMapper objectMapper,
        @Value("${app.momo.environment}") String environment,
        @Value("${app.momo.base-url}") String baseUrl,
        @Value("${app.momo.subscription-key}") String subscriptionKey,
        @Value("${app.momo.api-user}") String apiUser,
        @Value("${app.momo.api-key}") String apiKey,
        @Value("${app.momo.callback-url}") String callbackUrl
    ) {
        this.restClient = restClientBuilder.baseUrl(baseUrl).build();
        this.redis = redis;
        this.objectMapper = objectMapper;
        this.environment = environment;
        this.baseUrl = baseUrl;
        this.subscriptionKey = subscriptionKey;
        this.apiUser = apiUser;
        this.apiKey = apiKey;
        this.callbackUrl = callbackUrl;
    }

    public void assertSandboxConfigured() {
        if (!"sandbox".equalsIgnoreCase(environment)) {
            throw new MomoSandboxException("MTN MoMo is restricted to sandbox mode.");
        }
        if (!"https://sandbox.momodeveloper.mtn.com".equalsIgnoreCase(baseUrl.replaceAll("/+$", ""))
            || blank(subscriptionKey) || blank(apiUser) || blank(apiKey)) {
            throw new MomoSandboxException("MTN MoMo sandbox credentials are incomplete.");
        }
    }

    public void requestToPay(Payment payment) {
        assertSandboxConfigured();
        Map<String, Object> payer = Map.of(
            "partyIdType", "MSISDN",
            "partyId", normalizeMtnNumber(payment.getPhoneNumber())
        );
        Map<String, Object> body = new HashMap<>();
        body.put("amount", Long.toString(payment.getAmount()));
        body.put("currency", "XAF");
        body.put("externalId", "bads-payment-" + payment.getId());
        body.put("payer", payer);
        body.put("payerMessage", "B-ADS " + payment.getProductName());
        body.put("payeeNote", "Sandbox payment only");
        try {
            restClient.post()
                .uri("/collection/v1_0/requesttopay")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken())
                .header("X-Reference-Id", payment.getSandboxReference())
                .header("X-Target-Environment", "sandbox")
                .header("Ocp-Apim-Subscription-Key", subscriptionKey)
                .headers(headers -> {
                    if (!blank(callbackUrl)) headers.set("X-Callback-Url", callbackUrl);
                })
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .toBodilessEntity();
        } catch (RestClientException exception) {
            throw new MomoSandboxException("MTN MoMo sandbox did not accept the payment request.", exception);
        }
    }

    public ProviderStatus getStatus(String reference) {
        assertSandboxConfigured();
        try {
            JsonNode response = restClient.get()
                .uri("/collection/v1_0/requesttopay/{reference}", reference)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken())
                .header("X-Target-Environment", "sandbox")
                .header("Ocp-Apim-Subscription-Key", subscriptionKey)
                .retrieve()
                .body(JsonNode.class);
            if (response == null || !response.path("status").isTextual()) {
                throw new MomoSandboxException("MTN MoMo sandbox returned an invalid payment status.");
            }
            String transactionId = response.path("financialTransactionId").asText("");
            return new ProviderStatus(response.path("status").asText(), transactionId);
        } catch (RestClientException exception) {
            throw new MomoSandboxException("Could not retrieve the MTN MoMo sandbox payment status.", exception);
        }
    }

    private String accessToken() {
        String cachedToken = redis.opsForValue().get(TOKEN_CACHE_KEY);
        if (!blank(cachedToken)) return cachedToken;

        String credentials = Base64.getEncoder()
            .encodeToString((apiUser + ":" + apiKey).getBytes(StandardCharsets.UTF_8));
        try {
            JsonNode tokenResponse = restClient.post()
                .uri("/collection/token/")
                .header(HttpHeaders.AUTHORIZATION, "Basic " + credentials)
                .header("Ocp-Apim-Subscription-Key", subscriptionKey)
                .retrieve()
                .body(JsonNode.class);
            if (tokenResponse == null || !tokenResponse.path("access_token").isTextual()) {
                throw new MomoSandboxException("MTN MoMo sandbox did not return an access token.");
            }
            String token = tokenResponse.path("access_token").asText();
            long lifetimeSeconds = tokenResponse.path("expires_in").asLong(3600);
            redis.opsForValue().set(TOKEN_CACHE_KEY, token, Duration.ofSeconds(Math.max(60, lifetimeSeconds - 60)));
            return token;
        } catch (RestClientException exception) {
            throw new MomoSandboxException("Could not authenticate with the MTN MoMo sandbox.", exception);
        }
    }

    private String normalizeMtnNumber(String phone) {
        String digits = phone.replaceAll("\\D", "");
        return digits.startsWith("237") ? digits : "237" + digits;
    }

    private boolean blank(String value) {
        return value == null || value.isBlank();
    }

    public record ProviderStatus(String status, String transactionId) {}
}
