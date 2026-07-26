package com.superstar.hub.controller;

import com.superstar.hub.model.User;
import com.superstar.hub.repository.UserRepository;
import com.superstar.hub.service.JwtService;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest request) {
        if (userRepository.existsByUsername(request.getUsername())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Username already taken"));
        }

        User user = User.builder()
                .username(request.getUsername())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(request.getRole() != null ? request.getRole() : "viewer")
                .build();

        userRepository.save(user);
        String token = jwtService.generateToken(user.getUsername());

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "access_token", token,
                "user", Map.of("id", user.getId(), "username", user.getUsername(), "role", user.getRole())
        ));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {
        User user = userRepository.findByUsername(request.getUsername()).orElse(null);

        if (user == null || !passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Invalid credentials"));
        }

        String token = jwtService.generateToken(user.getUsername());

        return ResponseEntity.ok(Map.of(
                "access_token", token,
                "user", Map.of("id", user.getId(), "username", user.getUsername(), "role", user.getRole())
        ));
    }

    @Data
    public static class RegisterRequest {
        private String username;
        private String email;
        private String password;
        private String role;
    }

    @Data
    public static class LoginRequest {
        private String username;
        private String password;
    }
}
