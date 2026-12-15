package cl.aquachile.aquaseleccion.service;

import cl.aquachile.aquaseleccion.domain.Cargo;
import cl.aquachile.aquaseleccion.domain.Trabajador;
import cl.aquachile.aquaseleccion.dto.ApiDtos;
import cl.aquachile.aquaseleccion.repository.CargoRepository;
import cl.aquachile.aquaseleccion.repository.TrabajadorRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class TrabajadorService {
    private final TrabajadorRepository trabajadorRepository;
    private final CargoRepository cargoRepository;

    public TrabajadorService(TrabajadorRepository trabajadorRepository, CargoRepository cargoRepository) {
        this.trabajadorRepository = trabajadorRepository;
        this.cargoRepository = cargoRepository;
    }

    @Transactional(readOnly = true)
    public List<Trabajador> buscar(String q) {
        String texto = q == null ? "" : q.trim();
        if (texto.isEmpty()) {
            return trabajadorRepository.findTop25ByEstadoOrderByApellidoPaternoAscNombresAsc("activo");
        }
        return trabajadorRepository.buscar(texto);
    }

    @Transactional(readOnly = true)
    public Trabajador obtener(Integer id) {
        return trabajadorRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Trabajador no encontrado."));
    }

    @Transactional
    public Trabajador crear(ApiDtos.TrabajadorRequest request) {
        validar(request, null);
        Trabajador trabajador = new Trabajador();
        aplicar(trabajador, request);
        return trabajadorRepository.save(trabajador);
    }

    @Transactional
    public Trabajador actualizar(Integer id, ApiDtos.TrabajadorRequest request) {
        Trabajador trabajador = obtener(id);
        validar(request, id);
        aplicar(trabajador, request);
        return trabajadorRepository.save(trabajador);
    }

    @Transactional
    public void eliminar(Integer id) {
        trabajadorRepository.delete(obtener(id));
    }

    private void aplicar(Trabajador trabajador, ApiDtos.TrabajadorRequest request) {
        Cargo cargo = cargoRepository.findById(request.idCargo())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "El cargo no existe."));

        trabajador.setRut(request.rut().trim());
        trabajador.setNombres(request.nombres().trim());
        trabajador.setApellidoPaterno(request.apellidoPaterno().trim());
        trabajador.setApellidoMaterno(request.apellidoMaterno() == null ? "" : request.apellidoMaterno().trim());
        trabajador.setCorreo(request.correo().trim());
        trabajador.setTelefono(request.telefono().trim());
        trabajador.setCargo(cargo);
        trabajador.setUnidad(request.unidad().trim());
        trabajador.setFechaIngreso(request.fechaIngreso());
        trabajador.setEstado(request.estado() == null || request.estado().isBlank() ? "activo" : request.estado());
    }

    private void validar(ApiDtos.TrabajadorRequest request, Integer idActual) {
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Faltan los datos del trabajador.");
        }
        if (request.rut() == null || request.rut().isBlank()
                || request.nombres() == null || request.nombres().isBlank()
                || request.apellidoPaterno() == null || request.apellidoPaterno().isBlank()
                || request.correo() == null || request.correo().isBlank()
                || request.telefono() == null || request.telefono().isBlank()
                || request.idCargo() == null
                || request.unidad() == null || request.unidad().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Completa RUT, nombres, apellidos, correo, telefono, cargo y unidad.");
        }
        Trabajador porRut = trabajadorRepository.findAll().stream()
                .filter(t -> t.getRut().equalsIgnoreCase(request.rut().trim()))
                .findFirst().orElse(null);
        if (porRut != null && !porRut.getIdTrabajador().equals(idActual)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El RUT ya esta registrado.");
        }
        Trabajador porCorreo = trabajadorRepository.findAll().stream()
                .filter(t -> t.getCorreo().equalsIgnoreCase(request.correo().trim()))
                .findFirst().orElse(null);
        if (porCorreo != null && !porCorreo.getIdTrabajador().equals(idActual)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El correo ya esta registrado.");
        }
    }
}
