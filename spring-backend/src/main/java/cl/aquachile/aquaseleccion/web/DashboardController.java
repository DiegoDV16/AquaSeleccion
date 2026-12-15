package cl.aquachile.aquaseleccion.web;

import cl.aquachile.aquaseleccion.repository.CandidatoRepository;
import cl.aquachile.aquaseleccion.repository.SolicitudEvaluacionRepository;
import cl.aquachile.aquaseleccion.repository.TrabajadorRepository;
import cl.aquachile.aquaseleccion.repository.UsuarioRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
@Tag(name = "Dashboard", description = "Indicadores generales del proceso")
public class DashboardController {
    private final CandidatoRepository candidatoRepository;
    private final SolicitudEvaluacionRepository solicitudRepository;
    private final UsuarioRepository usuarioRepository;
    private final TrabajadorRepository trabajadorRepository;

    public DashboardController(
            CandidatoRepository candidatoRepository,
            SolicitudEvaluacionRepository solicitudRepository,
            UsuarioRepository usuarioRepository,
            TrabajadorRepository trabajadorRepository
    ) {
        this.candidatoRepository = candidatoRepository;
        this.solicitudRepository = solicitudRepository;
        this.usuarioRepository = usuarioRepository;
        this.trabajadorRepository = trabajadorRepository;
    }

    @GetMapping("/resumen")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','JEFATURA')")
    @Operation(summary = "Devuelve contadores generales")
    public Map<String, Object> resumen() {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("ok", true);
        body.put("candidatos", candidatoRepository.count());
        body.put("solicitudes", solicitudRepository.count());
        body.put("usuarios", usuarioRepository.count());
        body.put("trabajadores", trabajadorRepository.count());
        return body;
    }
}
