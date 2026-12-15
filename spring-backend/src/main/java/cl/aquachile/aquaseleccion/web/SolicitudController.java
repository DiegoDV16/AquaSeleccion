package cl.aquachile.aquaseleccion.web;

import cl.aquachile.aquaseleccion.dto.ApiDtos;
import cl.aquachile.aquaseleccion.dto.ApiMapper;
import cl.aquachile.aquaseleccion.service.SolicitudService;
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
@RequestMapping("/api/solicitudes")
@Tag(name = "Solicitudes", description = "CRUD de solicitudes de evaluacion")
public class SolicitudController {
    private final SolicitudService solicitudService;

    public SolicitudController(SolicitudService solicitudService) {
        this.solicitudService = solicitudService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','ANALISTA','JEFATURA')")
    @Operation(summary = "Lista las solicitudes de evaluacion")
    public Map<String, Object> listar() {
        List<ApiDtos.SolicitudResponse> solicitudes = solicitudService.listar().stream()
                .map(ApiMapper::solicitud)
                .toList();
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("ok", true);
        body.put("solicitudes", solicitudes);
        return body;
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','ANALISTA','JEFATURA')")
    @Operation(summary = "Obtiene una solicitud por ID")
    public Map<String, Object> obtener(@PathVariable Integer id) {
        return Map.of("ok", true, "solicitud", ApiMapper.solicitud(solicitudService.obtener(id)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','ANALISTA')")
    @Operation(summary = "Crea una solicitud de evaluacion")
    public ResponseEntity<Map<String, Object>> crear(@RequestBody ApiDtos.SolicitudRequest request) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("ok", true);
        body.put("mensaje", "Solicitud creada correctamente.");
        body.put("solicitud", ApiMapper.solicitud(solicitudService.crear(request)));
        return ResponseEntity.status(HttpStatus.CREATED).body(body);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','ANALISTA')")
    @Operation(summary = "Actualiza el estado, prioridad u observaciones de una solicitud")
    public Map<String, Object> actualizar(@PathVariable Integer id, @RequestBody ApiDtos.SolicitudRequest request) {
        return Map.of(
                "ok", true,
                "mensaje", "Solicitud actualizada correctamente.",
                "solicitud", ApiMapper.solicitud(solicitudService.actualizar(id, request))
        );
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','ANALISTA')")
    @Operation(summary = "Elimina una solicitud")
    public Map<String, Object> eliminar(@PathVariable Integer id) {
        solicitudService.eliminar(id);
        return Map.of("ok", true, "mensaje", "Solicitud eliminada correctamente.");
    }
}
