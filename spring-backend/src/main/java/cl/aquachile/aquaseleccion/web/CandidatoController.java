package cl.aquachile.aquaseleccion.web;

import cl.aquachile.aquaseleccion.dto.ApiDtos;
import cl.aquachile.aquaseleccion.dto.ApiMapper;
import cl.aquachile.aquaseleccion.security.AuthUser;
import cl.aquachile.aquaseleccion.service.CandidatoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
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
@RequestMapping("/api/candidatos")
@Tag(name = "Candidatos", description = "CRUD de postulaciones y candidatos")
public class CandidatoController {
    private final CandidatoService candidatoService;

    public CandidatoController(CandidatoService candidatoService) {
        this.candidatoService = candidatoService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','ANALISTA','JEFATURA')")
    @Operation(summary = "Lista candidatos con su cargo y familia")
    public Map<String, Object> listar() {
        List<ApiDtos.CandidatoResponse> candidatos = candidatoService.listar().stream()
                .map(ApiMapper::candidato)
                .toList();
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("ok", true);
        body.put("candidatos", candidatos);
        return body;
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','ANALISTA','JEFATURA')")
    @Operation(summary = "Obtiene un candidato por ID")
    public Map<String, Object> obtener(@PathVariable Integer id) {
        return Map.of("ok", true, "candidato", ApiMapper.candidato(candidatoService.obtener(id)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','ANALISTA')")
    @Operation(summary = "Crea una postulacion interna o externa desde el modulo administrativo")
    public ResponseEntity<Map<String, Object>> crear(
            @RequestBody ApiDtos.CandidatoRequest request,
            @AuthenticationPrincipal AuthUser authUser
    ) {
        ApiDtos.CandidatoResponse candidato = ApiMapper.candidato(candidatoService.crear(request, authUser));
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("ok", true);
        body.put("mensaje", "Candidato registrado correctamente.");
        body.put("candidato", candidato);
        return ResponseEntity.status(HttpStatus.CREATED).body(body);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','ANALISTA')")
    @Operation(summary = "Actualiza un candidato")
    public Map<String, Object> actualizar(
            @PathVariable Integer id,
            @RequestBody ApiDtos.CandidatoRequest request,
            @AuthenticationPrincipal AuthUser authUser
    ) {
        return Map.of(
                "ok", true,
                "mensaje", "Candidato actualizado correctamente.",
                "candidato", ApiMapper.candidato(candidatoService.actualizar(id, request, authUser))
        );
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','ANALISTA')")
    @Operation(summary = "Elimina un candidato sin solicitudes asociadas")
    public Map<String, Object> eliminar(@PathVariable Integer id) {
        candidatoService.eliminar(id);
        return Map.of("ok", true, "mensaje", "Candidato eliminado correctamente.");
    }
}
