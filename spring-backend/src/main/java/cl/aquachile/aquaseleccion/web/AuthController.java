package cl.aquachile.aquaseleccion.web;

import cl.aquachile.aquaseleccion.domain.Usuario;
import cl.aquachile.aquaseleccion.dto.ApiDtos;
import cl.aquachile.aquaseleccion.dto.ApiMapper;
import cl.aquachile.aquaseleccion.repository.UsuarioRepository;
import cl.aquachile.aquaseleccion.security.AuthUser;
import cl.aquachile.aquaseleccion.security.JwtService;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Autenticacion", description = "Login, sesion y renovacion de tokens JWT")
public class AuthController {
    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthController(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @PostMapping("/login")
    @Operation(summary = "Inicia sesion y entrega access token y refresh token")
    public ResponseEntity<Map<String, Object>> login(@RequestBody ApiDtos.LoginRequest request) {
        if (request.correo() == null || request.correo().isBlank()
                || request.contrasena() == null || request.contrasena().isBlank()) {
            return ResponseEntity.badRequest().body(error("Ingresa tu correo institucional y contrasena."));
        }

        Usuario usuario = usuarioRepository.findByCorreoIgnoreCase(request.correo().trim())
                .orElse(null);

        if (usuario == null || !Boolean.TRUE.equals(usuario.getEstado())
                || !passwordEncoder.matches(request.contrasena(), usuario.getContrasena())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(error("Correo o contrasena incorrectos."));
        }

        return ResponseEntity.ok(tokensResponse(usuario));
    }

    @GetMapping("/session")
    @Operation(summary = "Devuelve el usuario autenticado a partir del JWT")
    public Map<String, Object> session(@AuthenticationPrincipal AuthUser authUser) {
        Usuario usuario = usuarioRepository.findById(authUser.id())
                .filter(u -> Boolean.TRUE.equals(u.getEstado()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sesion no iniciada."));

        return Map.of(
                "ok", true,
                "autenticado", true,
                "usuario", ApiMapper.usuario(usuario),
                "rol", ApiMapper.rol(usuario.getRol())
        );
    }

    @PostMapping("/refresh")
    @Operation(summary = "Renueva el access token usando un refresh token")
    public ResponseEntity<Map<String, Object>> refresh(@RequestBody ApiDtos.RefreshRequest request) {
        if (request.refreshToken() == null || request.refreshToken().isBlank()) {
            return ResponseEntity.badRequest().body(error("Falta el refresh token."));
        }

        try {
            Claims claims = jwtService.parse(request.refreshToken());
            if (!"refresh".equals(claims.get("tipo", String.class))) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(error("El token entregado no es de renovacion."));
            }

            Usuario usuario = usuarioRepository.findById(Integer.valueOf(claims.getSubject()))
                    .filter(u -> Boolean.TRUE.equals(u.getEstado()))
                    .orElse(null);

            if (usuario == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(error("La cuenta ya no esta activa."));
            }

            return ResponseEntity.ok(tokensResponse(usuario));
        } catch (JwtException | IllegalArgumentException exception) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(error("El refresh token es invalido o expiro."));
        }
    }

    @PostMapping("/logout")
    @Operation(summary = "Cierra la sesion del lado del cliente")
    public Map<String, Object> logout() {
        return Map.of("ok", true, "mensaje", "Sesion cerrada. Descarta los tokens en el cliente.");
    }

    private Map<String, Object> tokensResponse(Usuario usuario) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("ok", true);
        body.put("accessToken", jwtService.accessToken(usuario));
        body.put("refreshToken", jwtService.refreshToken(usuario));
        body.put("tokenType", "Bearer");
        body.put("expiresIn", jwtService.expirationMs() / 1000);
        body.put("refreshExpiresIn", jwtService.refreshExpirationMs() / 1000);
        body.put("usuario", ApiMapper.usuario(usuario));
        body.put("rol", ApiMapper.rol(usuario.getRol()));
        return body;
    }

    private Map<String, Object> error(String mensaje) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("ok", false);
        body.put("mensaje", mensaje);
        return body;
    }
}
