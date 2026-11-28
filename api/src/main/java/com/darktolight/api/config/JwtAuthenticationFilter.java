package com.darktolight.api.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserDetailsService userDetailsService;

    @Override
    protected void doFilterInternal(@NonNull HttpServletRequest request,
                                    @NonNull HttpServletResponse response,
                                    @NonNull FilterChain filterChain)
            throws ServletException, IOException {

        final String xAuthToken = request.getHeader("X-Auth-Token");
        final String authHeader = request.getHeader("Authorization");
        final String jwt;
        final String userEmail;

        // X-Auth-Token kay-khelli JWT ydouz f Hugging Face Spaces bla ma y-tblocka mn proxy dyal HF
        if (xAuthToken != null && !xAuthToken.isBlank()) {
            jwt = xAuthToken.startsWith("Bearer ") ? xAuthToken.substring(7).trim() : xAuthToken.trim();
        } else if (authHeader != null && authHeader.startsWith("Bearer ")) {
            jwt = authHeader.substring(7).trim();
        } else {
            // Ila makanch l-header wla ma-badiwch b Bearer, khellih ydouz l-filtre li morah (yt-bloca)
            filterChain.doFilter(request, response);
            return;
        }
        try {
            userEmail = jwtService.extractUsername(jwt); // F JWT dyalna, username hwa l-email

            if (userEmail != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                UserDetails userDetails = this.userDetailsService.loadUserByUsername(userEmail);

                if (jwtService.isTokenValid(jwt, userDetails)) {
                    UsernamePasswordAuthenticationToken authToken = new UsernamePasswordAuthenticationToken(
                            userDetails, null, userDetails.getAuthorities()
                    );
                    authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(authToken);
                }
            }
        } catch (Exception e) {
            // Token expira / ghalet / user tmse7 -> nkhelliwh anonymous, l-entry point ghadi yredd 401
            SecurityContextHolder.clearContext();
        }
        filterChain.doFilter(request, response);
    }
}