package cl.aquachile.aquaseleccion.service;

import cl.aquachile.aquaseleccion.domain.Candidato;
import cl.aquachile.aquaseleccion.domain.SolicitudEvaluacion;
import cl.aquachile.aquaseleccion.domain.Usuario;
import cl.aquachile.aquaseleccion.dto.ApiDtos;
import cl.aquachile.aquaseleccion.repository.CandidatoRepository;
import cl.aquachile.aquaseleccion.repository.SolicitudEvaluacionRepository;
import cl.aquachile.aquaseleccion.repository.UsuarioRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;

@Service
public class SolicitudService {
    private final SolicitudEvaluacionRepository solicitudRepository;
    private final CandidatoRepository candidatoRepository;
    private final UsuarioRepository usuarioRepository;

    public SolicitudService(
            SolicitudEvaluacionRepository solicitudRepository,
            CandidatoRepository candidatoRepository,
            UsuarioRepository usuarioRepository
    ) {
        this.solicitudRepository = solicitudRepository;
        this.candidatoRepository = candidatoRepository;
        this.usuarioRepository = usuarioRepository;
    }

    @Transactional(readOnly = true)
    public List<SolicitudEvaluacion> listar() {
        return solicitudRepository.findAllByOrderByFechaSolicitudDescIdSolicitudEvaluacionDesc();
    }

    @Transactional(readOnly = true)
    public SolicitudEvaluacion obtener(Integer id) {
        return solicitudRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Solicitud no encontrada."));
    }

    @Transactional
    public SolicitudEvaluacion crear(ApiDtos.SolicitudRequest request) {
        validar(request);
        Candidato candidato = candidatoRepository.findById(request.idCandidato())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "El candidato no existe."));
        Usuario evaluador = usuarioRepository.findById(request.idEvaluador())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "El evaluador no existe."));

        if (!"Evaluador".equalsIgnoreCase(evaluador.getRol().getRol())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El usuario seleccionado no tiene rol Evaluador.");
        }

        SolicitudEvaluacion solicitud = new SolicitudEvaluacion();
        solicitud.setCandidato(candidato);
        solicitud.setEvaluador(evaluador);
        solicitud.setEstado(request.estado() == null || request.estado().isBlank() ? "pendiente" : request.estado());
        solicitud.setPrioridad(request.prioridad() == null || request.prioridad().isBlank() ? "normal" : request.prioridad());
        solicitud.setFechaSolicitud(LocalDate.now());
        solicitud.setFechaAsignacion(LocalDate.now());
        solicitud.setObservaciones(request.observaciones() == null ? "" : request.observaciones().trim());
        return solicitudRepository.save(solicitud);
    }

    @Transactional
    public SolicitudEvaluacion actualizar(Integer id, ApiDtos.SolicitudRequest request) {
        validar(request);
        SolicitudEvaluacion solicitud = obtener(id);
        solicitud.setEstado(request.estado() == null || request.estado().isBlank() ? solicitud.getEstado() : request.estado());
        solicitud.setPrioridad(request.prioridad() == null || request.prioridad().isBlank() ? solicitud.getPrioridad() : request.prioridad());
        solicitud.setObservaciones(request.observaciones() == null ? solicitud.getObservaciones() : request.observaciones().trim());
        return solicitudRepository.save(solicitud);
    }

    @Transactional
    public void eliminar(Integer id) {
        solicitudRepository.delete(obtener(id));
    }

    private void validar(ApiDtos.SolicitudRequest request) {
        if (request == null || request.idCandidato() == null || request.idEvaluador() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Indica candidato y evaluador.");
        }
    }
}
