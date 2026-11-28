package com.darktolight.api.controllers;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
public class HealthController {

    @GetMapping({"/", "/health", "/api/v1/health"})
    public Map<String, String> health() {
        return Map.of("service", "darktolight-api", "status", "UP");
    }
}
