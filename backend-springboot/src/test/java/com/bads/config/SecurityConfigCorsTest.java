package com.bads.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.cors.CorsConfiguration;

class SecurityConfigCorsTest {
    @Test
    void allowsProductionAndProjectPreviewOriginsButNotUnrelatedDomains() {
        SecurityConfig securityConfig = new SecurityConfig();
        ReflectionTestUtils.setField(securityConfig, "allowedOrigins", "https://extra.example.com");
        ReflectionTestUtils.setField(securityConfig, "allowedOriginPatterns", "");
        var source = securityConfig.corsConfigurationSource();

        assertOriginAllowed(source.getCorsConfiguration(requestFor("https://b-ads-cameroon.vercel.app")),
            "https://b-ads-cameroon.vercel.app");
        assertOriginAllowed(source.getCorsConfiguration(requestFor("https://b-ads-cameroon-git-fix-mavo237.vercel.app")),
            "https://b-ads-cameroon-git-fix-mavo237.vercel.app");
        assertOriginAllowed(source.getCorsConfiguration(requestFor("https://extra.example.com")),
            "https://extra.example.com");
        CorsConfiguration configuration = source.getCorsConfiguration(
            requestFor("https://b-ads-cameroon.vercel.app.attacker.example")
        );
        assertNotNull(configuration);
        assertNull(configuration.checkOrigin("https://b-ads-cameroon.vercel.app.attacker.example"));
    }

    private MockHttpServletRequest requestFor(String origin) {
        MockHttpServletRequest request = new MockHttpServletRequest("OPTIONS", "/api/auth/register");
        request.addHeader("Origin", origin);
        return request;
    }

    private void assertOriginAllowed(CorsConfiguration configuration, String origin) {
        assertNotNull(configuration);
        assertEquals(origin, configuration.checkOrigin(origin));
    }
}
