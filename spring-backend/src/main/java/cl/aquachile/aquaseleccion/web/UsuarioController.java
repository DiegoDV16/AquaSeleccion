package cl.aquachile.aquaseleccion.web;

import cl.aquachile.aquaseleccion.dto.ApiDtos;
import cl.aquachile.aquaseleccion.dto.ApiMapper;
import cl.aquachile.aquaseleccion.service.UsuarioService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/usuarios")
@Tag(name = "Usuarios", description = "CRUD de usuarios y roles del sistema")
public class UsuarioController {
    private final UsuarioService usuarioService;

    public UsuarioController(UsuarioService usuarioService) {
        this.usuarioService = usuarioService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','JEFATURA')")
    @Operation(summary = "Lista los usuarios registrados")
    public Map<String, Object> listar() {
        List<ApiDtos.UsuarioResponse> usuarios = usuarioService.listar().stream()
                .map(ApiMapper::usuario)
                .toList();
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("ok", true);
        body.put("usuarios", usuarios);
        return body;
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','JEFATURA')")
    @Operation(summary = "Obtiene un usuario por ID")
    public Map<String, Object> obtener(@PathVariable Integer id) {
        return Map.of("ok", true, "usuario", ApiMapper.usuario(usuarioService.obtener(id)));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    @Operation(summary = "Crea un usuario")
    public ResponseEntity<Map<String, Object>> crear(@RequestBody ApiDtos.UsuarioRequest request) {
        ApiDtos.UsuarioResponse usuario = ApiMapper.usuario(usuarioService.crear(request));
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("ok", true);
        body.put("mensaje", "Usuario creado correctamente.");
        body.put("usuario", usuario);
        return ResponseEntity.status(HttpStatus.CREATED).body(body);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    @Operation(summary = "Actualiza un usuario")
    public Map<String, Object> actualizar(@PathVariable Integer id, @RequestBody ApiDtos.UsuarioRequest request) {
        return Map.of(
                "ok", true,
                "mensaje", "Usuario actualizado correctamente.",
                "usuario", ApiMapper.usuario(usuarioService.actualizar(id, request))
        );
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    @Operation(summary = "Elimina un usuario")
    public Map<String, Object> eliminar(@PathVariable Integer id) {
        usuarioService.eliminar(id);
        return Map.of("ok", true, "mensaje", "Usuario eliminado correctamente.");
    }
}
