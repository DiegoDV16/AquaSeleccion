package cl.aquachile.aquaseleccion.web;

import cl.aquachile.aquaseleccion.dto.ApiDtos;
import cl.aquachile.aquaseleccion.dto.ApiMapper;
import cl.aquachile.aquaseleccion.service.TrabajadorService;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/trabajadores")
@Tag(name = "Trabajadores", description = "Base de trabajadores y busqueda para postulaciones internas")
public class TrabajadorController {
    private final TrabajadorService trabajadorService;

    public TrabajadorController(TrabajadorService trabajadorService) {
        this.trabajadorService = trabajadorService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','ANALISTA')")
    @Operation(summary = "Busca trabajadores activos por nombre, RUT, correo, cargo o familia")
    public Map<String, Object> buscar(@RequestParam(required = false) String q) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("ok", true);
        body.put("trabajadores", trabajadorService.buscar(q).stream().map(ApiMapper::trabajador).toList());
        return body;
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','ANALISTA')")
    @Operation(summary = "Obtiene un trabajador por ID")
    public Map<String, Object> obtener(@PathVariable Integer id) {
        return Map.of("ok", true, "trabajador", ApiMapper.trabajador(trabajadorService.obtener(id)));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    @Operation(summary = "Crea un trabajador")
    public ResponseEntity<Map<String, Object>> crear(@RequestBody ApiDtos.TrabajadorRequest request) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("ok", true);
        body.put("mensaje", "Trabajador creado correctamente.");
        body.put("trabajador", ApiMapper.trabajador(trabajadorService.crear(request)));
        return ResponseEntity.status(HttpStatus.CREATED).body(body);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    @Operation(summary = "Actualiza un trabajador")
    public Map<String, Object> actualizar(@PathVariable Integer id, @RequestBody ApiDtos.TrabajadorRequest request) {
        return Map.of(
                "ok", true,
                "mensaje", "Trabajador actualizado correctamente.",
                "trabajador", ApiMapper.trabajador(trabajadorService.actualizar(id, request))
        );
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    @Operation(summary = "Elimina un trabajador")
    public Map<String, Object> eliminar(@PathVariable Integer id) {
        trabajadorService.eliminar(id);
        return Map.of("ok", true, "mensaje", "Trabajador eliminado correctamente.");
    }
}
