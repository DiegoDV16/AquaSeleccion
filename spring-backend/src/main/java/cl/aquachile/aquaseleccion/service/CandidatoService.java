package cl.aquachile.aquaseleccion.service;

import cl.aquachile.aquaseleccion.domain.Candidato;
import cl.aquachile.aquaseleccion.domain.Cargo;
import cl.aquachile.aquaseleccion.domain.Trabajador;
import cl.aquachile.aquaseleccion.dto.ApiDtos;
import cl.aquachile.aquaseleccion.repository.CandidatoRepository;
import cl.aquachile.aquaseleccion.repository.CargoRepository;
import cl.aquachile.aquaseleccion.repository.SolicitudEvaluacionRepository;
import cl.aquachile.aquaseleccion.repository.TrabajadorRepository;
import cl.aquachile.aquaseleccion.security.AuthUser;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;

@Service
public class CandidatoService {
    private final CandidatoRepository candidatoRepository;
    private final CargoRepository cargoRepository;
    private final TrabajadorRepository trabajadorRepository;
    private final SolicitudEvaluacionRepository solicitudRepository;

    public CandidatoService(
            CandidatoRepository candidatoRepository,
            CargoRepository cargoRepository,
            TrabajadorRepository trabajadorRepository,
            SolicitudEvaluacionRepository solicitudRepository
    ) {
        this.candidatoRepository = candidatoRepository;
        this.cargoRepository = cargoRepository;
        this.trabajadorRepository = trabajadorRepository;
        this.solicitudRepository = solicitudRepository;
    }

    @Transactional(readOnly = true)
    public List<Candidato> listar() {
        return candidatoRepository.findAllByOrderByFechaSolicitudDescIdCandidatoDesc();
    }

    @Transactional(readOnly = true)
    public Candidato obtener(Integer id) {
        return candidatoRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Candidato no encontrado."));
    }

    @Transactional
    public Candidato crear(ApiDtos.CandidatoRequest request, AuthUser authUser) {
        Candidato candidato = new Candidato();
        candidato.setFechaSolicitud(LocalDate.now());
        candidato.setIdUsuario(authUser.id());
        aplicar(candidato, request);
        return candidatoRepository.save(candidato);
    }

    @Transactional
    public Candidato actualizar(Integer id, ApiDtos.CandidatoRequest request, AuthUser authUser) {
        Candidato candidato = obtener(id);
        candidato.setIdUsuario(authUser.id());
        aplicar(candidato, request);
        return candidatoRepository.save(candidato);
    }

    @Transactional
    public void eliminar(Integer id) {
        Candidato candidato = obtener(id);
        if (solicitudRepository.countByCandidato_IdCandidato(id) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "No se puede eliminar el candidato porque tiene solicitudes asociadas.");
        }
        candidatoRepository.delete(candidato);
    }

    private void aplicar(Candidato candidato, ApiDtos.CandidatoRequest request) {
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Faltan los datos del candidato.");
        }
        if (request.idCargo() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selecciona el cargo al que postula.");
        }

        Cargo cargo = cargoRepository.findById(request.idCargo())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "El cargo no existe."));

        if (request.idFamiliaCargo() != null
                && !request.idFamiliaCargo().equals(cargo.getFamiliaCargo().getIdFamiliaCargo())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El cargo no pertenece a la familia indicada.");
        }

        if (request.idTrabajador() != null) {
            Trabajador trabajador = trabajadorRepository.findById(request.idTrabajador())
                    .filter(t -> "activo".equalsIgnoreCase(t.getEstado()))
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                            "El trabajador no existe o no esta activo."));
            candidato.setIdTrabajador(trabajador.getIdTrabajador());
            candidato.setNombres(trabajador.getNombres());
            candidato.setApellidoPaterno(trabajador.getApellidoPaterno());
            candidato.setApellidoMaterno(trabajador.getApellidoMaterno());
            candidato.setCorreo(trabajador.getCorreo());
            candidato.setTelefono(trabajador.getTelefono());
        } else {
            if (request.nombres() == null || request.nombres().isBlank()
                    || request.apellidoPaterno() == null || request.apellidoPaterno().isBlank()
                    || request.correo() == null || request.correo().isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Indica trabajador o completa nombres, apellido paterno y correo.");
            }
            candidato.setIdTrabajador(null);
            candidato.setNombres(request.nombres().trim());
            candidato.setApellidoPaterno(request.apellidoPaterno().trim());
            candidato.setApellidoMaterno(request.apellidoMaterno() == null ? null : request.apellidoMaterno().trim());
            candidato.setCorreo(request.correo().trim());
            candidato.setTelefono(request.telefono() == null ? null : request.telefono().trim());
        }

        candidato.setCargo(cargo);
        candidato.setObservaciones(request.observaciones() == null ? "" : request.observaciones().trim());
    }
}
