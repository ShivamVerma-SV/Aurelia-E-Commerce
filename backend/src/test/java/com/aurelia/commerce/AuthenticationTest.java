package com.aurelia.commerce;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import com.aurelia.commerce.repository.AccountRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import tools.jackson.databind.ObjectMapper;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class AuthenticationTest {
    @LocalServerPort int port;
    @Autowired ObjectMapper json;
    @Autowired AccountRepository accounts;
    @Autowired PasswordEncoder passwordEncoder;

    @Test
    void customerRegistersLogsInAndRevokesItsJwtAtLogout() throws Exception {
        String form = """
                {"name":"Test Customer","email":"Auth@example.test","password":"test-password"}
                """;
        var register = send("POST", "/auth/register", form, null);
        assertEquals(201, register.statusCode(), register.body());
        var session = json.readTree(register.body());
        assertEquals("CUSTOMER", session.path("user").path("role").asText());
        assertFalse(register.body().contains("password"));
        var account = accounts.findByEmail("auth@example.test").orElseThrow();
        assertTrue(passwordEncoder.matches("test-password", account.passwordHash()));
        assertEquals(409, send("POST", "/auth/register", form, null).statusCode());
        assertEquals(401, send("POST", "/auth/login", form.replace("test-password", "wrong-password"), null).statusCode());

        var login = send("POST", "/auth/login", form, null);
        assertEquals(200, login.statusCode(), login.body());
        String token = json.readTree(login.body()).path("token").asText();
        assertEquals(200, send("GET", "/auth/me", null, token).statusCode());
        assertEquals(403, send("GET", "/admin/dashboard", null, token).statusCode());
        assertEquals(204, send("POST", "/auth/logout", null, token).statusCode());
        assertEquals(401, send("GET", "/auth/me", null, token).statusCode());
    }

    private HttpResponse<String> send(String method, String path, String body, String token) throws Exception {
        var request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/v1" + path));
        if (body != null) request.header("Content-Type", "application/json");
        if (token != null) request.header("Authorization", "Bearer " + token);
        request.method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body));
        try (var client = HttpClient.newHttpClient()) {
            return client.send(request.build(), HttpResponse.BodyHandlers.ofString());
        }
    }
}
