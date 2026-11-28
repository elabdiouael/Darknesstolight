package com.darktolight.api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.stream.Collectors;

@SpringBootApplication
public class ApiApplication {

	public static void main(String[] args) {
		configureDatabaseUrlFromEnv();
		SpringApplication.run(ApiApplication.class, args);
	}

	/**
	 * Kay-7wwel DATABASE_URL dyal Neon / Render / Supabase (postgresql://user:pass@host/db?sslmode=require)
	 * l JDBC URL + username + password automatiquement bla ma t-3ذب f l-config.
	 */
	private static void configureDatabaseUrlFromEnv() {
		String explicitJdbc = System.getenv("SPRING_DATASOURCE_URL");
		if (explicitJdbc != null && !explicitJdbc.isBlank()) {
			return;
		}
		String rawUrl = System.getenv("DATABASE_URL");
		if (rawUrl == null || rawUrl.isBlank()) {
			return;
		}
		rawUrl = rawUrl.trim();
		if (rawUrl.startsWith("jdbc:")) {
			System.setProperty("spring.datasource.url", rawUrl);
			return;
		}
		if (!rawUrl.startsWith("postgres://") && !rawUrl.startsWith("postgresql://")) {
			return;
		}
		try {
			URI uri = URI.create(rawUrl);
			String userInfo = uri.getRawUserInfo();
			if (userInfo != null && !userInfo.isEmpty()) {
				int colon = userInfo.indexOf(':');
				String user = URLDecoder.decode(colon >= 0 ? userInfo.substring(0, colon) : userInfo, StandardCharsets.UTF_8);
				String pass = colon >= 0 ? URLDecoder.decode(userInfo.substring(colon + 1), StandardCharsets.UTF_8) : "";
				if (isBlankEnv("SPRING_DATASOURCE_USERNAME")) {
					System.setProperty("spring.datasource.username", user);
				}
				if (isBlankEnv("SPRING_DATASOURCE_PASSWORD")) {
					System.setProperty("spring.datasource.password", pass);
				}
			}
			int port = uri.getPort() > 0 ? uri.getPort() : 5432;
			String path = uri.getRawPath() != null ? uri.getRawPath() : "";
			String rawQuery = uri.getRawQuery();
			String cleanQuery = "";
			if (rawQuery != null && !rawQuery.isBlank()) {
				cleanQuery = Arrays.stream(rawQuery.split("&"))
						.filter(p -> !p.startsWith("channel_binding="))
						.collect(Collectors.joining("&"));
			}
			String jdbcUrl = "jdbc:postgresql://" + uri.getHost() + ":" + port + path
					+ (cleanQuery.isEmpty() ? "" : "?" + cleanQuery);
			System.setProperty("spring.datasource.url", jdbcUrl);
		} catch (Exception ignored) {
			// Ila kan format ghrib, khlli Spring y-handle defaults
		}
	}

	private static boolean isBlankEnv(String key) {
		String val = System.getenv(key);
		return val == null || val.isBlank();
	}

}
