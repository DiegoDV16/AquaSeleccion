package cl.aquachile.aquaseleccion.security;

import cl.aquachile.aquaseleccion.domain.Usuario;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

@Service
public class JwtService {
    private final SecretKey key;
    private final long expirationMs;
    private final long refreshExpirationMs;

    public JwtService(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.expiration-ms}") long expirationMs,
            @Value("${app.jwt.refresh-expiration-ms}") long refreshExpirationMs
    ) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expirationMs = expirationMs;
        this.refreshExpirationMs = refreshExpirationMs;
    }

    public String accessToken(Usuario usuario) {
        return buildToken(usuario, "access", expirationMs);
    }

    public String refreshToken(Usuario usuario) {
        return buildToken(usuario, "refresh", refreshExpirationMs);
    }

    private String buildToken(Usuario usuario, String type, long durationMs) {
        Date now = new Date();
        return Jwts.builder()
                .subject(String.valueOf(usuario.getIdUsuario()))
                .claim("correo", usuario.getCorreo())
                .claim("rol", usuario.getRol().getRol().toLowerCase())
                .claim("tipo", type)
                .issuedAt(now)
                .expiration(new Date(now.getTime() + durationMs))
                .signWith(key)
                .compact();
    }

    public Claims parse(String token) {
        return Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public long expirationMs() {
        return expirationMs;
    }

    public long refreshExpirationMs() {
        return refreshExpirationMs;
    }
}
