package cl.aquachile.aquaseleccion.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import java.time.LocalDate;
import java.util.List;

public final class ApiDtos {
    private ApiDtos() {
    }

    public record LoginRequest(String correo, @JsonAlias("clave") String contrasena) {
    }

    public record RefreshRequest(String refreshToken) {
    }

    public record UsuarioRequest(
            Integer idRol,
            String nombres,
            String apellidoPaterno,
            String apellidoMaterno,
            String correo,
            String contrasena,
            Boolean estado
    ) {
    }

    public record UsuarioResponse(
            Integer id,
            String nombres,
            String apellidoPaterno,
            String apellidoMaterno,
            String nombre,
            String correo,
            String rolId,
            String rolNombre,
            String rutaInicio,
            String estado
    ) {
    }

    public record RolResponse(Integer id, String clave, String nombre, String descripcion, String rutaInicio) {
    }

    public record CandidatoRequest(
            Integer idTrabajador,
            String nombres,
            String apellidoPaterno,
            String apellidoMaterno,
            String correo,
            String telefono,
            Integer idCargo,
            Integer idFamiliaCargo,
            String observaciones
    ) {
    }

    public record CandidatoResponse(
            Integer id,
            Integer idTrabajador,
            String nombres,
            String apellidoPaterno,
            String apellidoMaterno,
            String nombreCompleto,
            String correo,
            String telefono,
            Integer idCargo,
            String cargo,
            Integer idFamiliaCargo,
            String familiaCargo,
            String tipoPostulacion,
            LocalDate fechaPostulacion,
            String observaciones
    ) {
    }

    public record TrabajadorRequest(
            String rut,
            String nombres,
            String apellidoPaterno,
            String apellidoMaterno,
            String correo,
            String telefono,
            Integer idCargo,
            String unidad,
            LocalDate fechaIngreso,
            String estado
    ) {
    }

    public record TrabajadorResponse(
            Integer id,
            String rut,
            String nombres,
            String apellidoPaterno,
            String apellidoMaterno,
            String nombreCompleto,
            String correo,
            String telefono,
            Integer idCargo,
            String cargo,
            Integer idFamiliaCargo,
            String familiaCargo,
            String unidad,
            LocalDate fechaIngreso,
            String estado
    ) {
    }

    public record SolicitudRequest(
            Integer idCandidato,
            Integer idEvaluador,
            String estado,
            String prioridad,
            String observaciones
    ) {
    }

    public record SolicitudResponse(
            Integer id,
            Integer idCandidato,
            String candidatoNombre,
            Integer idEvaluador,
            String evaluadorNombre,
            String estado,
            String prioridad,
            LocalDate fechaSolicitud,
            LocalDate fechaAsignacion,
            String observaciones
    ) {
    }

    public record CargoResponse(
            Integer id,
            String nombre,
            Integer idFamiliaCargo,
            String familiaCargo
    ) {
    }

    public record FamiliaCargoResponse(Integer id, String nombre, List<CargoResponse> cargos) {
    }
}
