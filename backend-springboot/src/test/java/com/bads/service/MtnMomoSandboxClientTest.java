package com.bads.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

class MtnMomoSandboxClientTest {
    private static final String BASE_URL = "https://sandbox.momodeveloper.mtn.com";

    @Test
    void fallsBackToCaffeineWhenRedisIsUnavailable() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        StringRedisTemplate redis = mock(StringRedisTemplate.class);
        @SuppressWarnings("unchecked")
        ValueOperations<String, String> values = mock(ValueOperations.class);
        when(redis.opsForValue()).thenReturn(values);
        when(values.get("bads:momo:sandbox:access-token"))
            .thenThrow(new RedisConnectionFailureException("Redis is unavailable."));
        MtnMomoSandboxClient client = new MtnMomoSandboxClient(
            builder,
            redis,
            new ObjectMapper(),
            true,
            "sandbox",
            BASE_URL,
            "subscription-key",
            "api-user",
            "api-key",
            ""
        );

        server.expect(requestTo(BASE_URL + "/collection/token/"))
            .andExpect(method(HttpMethod.POST))
            .andRespond(withSuccess(
                "{\"access_token\":\"sandbox-token\",\"expires_in\":3600}",
                MediaType.APPLICATION_JSON
            ));

        for (int request = 0; request < 2; request++) {
            server.expect(requestTo(BASE_URL + "/collection/v1_0/requesttopay/reference"))
                .andExpect(method(HttpMethod.GET))
                .andExpect(header(HttpHeaders.AUTHORIZATION, "Bearer sandbox-token"))
                .andRespond(withSuccess("{\"status\":\"PENDING\"}", MediaType.APPLICATION_JSON));
        }

        assertEquals("PENDING", client.getStatus("reference").status());
        assertEquals("PENDING", client.getStatus("reference").status());
        verify(values, times(1)).get("bads:momo:sandbox:access-token");
        server.verify();
    }
}
