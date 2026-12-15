package cl.aquachile.aquaseleccion.dto;

import cl.aquachile.aquaseleccion.domain.Cargo;
import cl.aquachile.aquaseleccion.domain.Candidato;
import cl.aquachile.aquaseleccion.domain.FamiliaCargo;
import cl.aquachile.aquaseleccion.domain.Rol;
import cl.aquachile.aquaseleccion.domain.SolicitudEvaluacion;
import cl.aquachile.aquaseleccion.domain.Trabajador;
import cl.aquachile.aquaseleccion.domain.Usuario;

public final class ApiMapper {
    private ApiMapper() {
    }

    public static ApiDtos.RolResponse rol(Rol rol) {
        String clave = rol.getRol() == null ? "" : rol.getRol().toLowerCase();
        return new ApiDtos.RolResponse(
                rol.getIdRol(),
                clave,
                nombreRol(rol.getRol()),
                descripcionRol(clave),
                rutaInicio(clave)
        );
    }

    public static ApiDtos.UsuarioResponse usuario(Usuario usuario) {
        String clave = usuario.getRol() == null ? "" : usuario.getRol().getRol().toLowerCase();
        return new ApiDtos.UsuarioResponse(
                usuario.getIdUsuario(),
                usuario.getNombres(),
                usuario.getApellidoPaterno(),
                usuario.getApellidoMaterno(),
                nombreCompleto(usuario.getNombres(), usuario.getApellidoPaterno(), usuario.getApellidoMaterno()),
                usuario.getCorreo(),
                clave,
                nombreRol(usuario.getRol() == null ? null : usuario.getRol().getRol()),
                rutaInicio(clave),
                Boolean.TRUE.equals(usuario.getEstado()) ? "activo" : "inactivo"
        );
    }

    public static ApiDtos.CandidatoResponse candidato(Candidato candidato) {
        Cargo cargo = candidato.getCargo();
        FamiliaCargo familia = cargo == null ? null : cargo.getFamiliaCargo();
        return new ApiDtos.CandidatoResponse(
                candidato.getIdCandidato(),
                candidato.getIdTrabajador(),
                candidato.getNombres(),
                candidato.getApellidoPaterno(),
                candidato.getApellidoMaterno(),
                nombreCompleto(candidato.getNombres(), candidato.getApellidoPaterno(), candidato.getApellidoMaterno()),
                candidato.getCorreo(),
                candidato.getTelefono(),
                cargo == null ? null : cargo.getIdCargo(),
                cargo == null ? null : cargo.getCargo(),
                familia == null ? null : familia.getIdFamiliaCargo(),
                familia == null ? null : familia.getFamiliaCargo(),
                candidato.getIdUsuario() == null ? "externa" : "interna",
                candidato.getFechaSolicitud(),
                candidato.getObservaciones()
        );
    }

    public static ApiDtos.TrabajadorResponse trabajador(Trabajador trabajador) {
        Cargo cargo = trabajador.getCargo();
        FamiliaCargo familia = cargo == null ? null : cargo.getFamiliaCargo();
        return new ApiDtos.TrabajadorResponse(
                trabajador.getIdTrabajador(),
                trabajador.getRut(),
                trabajador.getNombres(),
                trabajador.getApellidoPaterno(),
                trabajador.getApellidoMaterno(),
                nombreCompleto(trabajador.getNombres(), trabajador.getApellidoPaterno(), trabajador.getApellidoMaterno()),
                trabajador.getCorreo(),
                trabajador.getTelefono(),
                cargo == null ? null : cargo.getIdCargo(),
                cargo == null ? null : cargo.getCargo(),
                familia == null ? null : familia.getIdFamiliaCargo(),
                familia == null ? null : familia.getFamiliaCargo(),
                trabajador.getUnidad(),
                trabajador.getFechaIngreso(),
                trabajador.getEstado()
        );
    }

    public static ApiDtos.SolicitudResponse solicitud(SolicitudEvaluacion solicitud) {
        Candidato candidato = solicitud.getCandidato();
        Usuario evaluador = solicitud.getEvaluador();
        return new ApiDtos.SolicitudResponse(
                solicitud.getIdSolicitudEvaluacion(),
                candidato == null ? null : candidato.getIdCandidato(),
                candidato == null ? null : nombreCompleto(candidato.getNombres(), candidato.getApellidoPaterno(), candidato.getApellidoMaterno()),
                evaluador == null ? null : evaluador.getIdUsuario(),
                evaluador == null ? null : nombreCompleto(evaluador.getNombres(), evaluador.getApellidoPaterno(), evaluador.getApellidoMaterno()),
                solicitud.getEstado(),
                solicitud.getPrioridad(),
                solicitud.getFechaSolicitud(),
                solicitud.getFechaAsignacion(),
                solicitud.getObservaciones()
        );
    }

    public static ApiDtos.CargoResponse cargo(Cargo cargo) {
        FamiliaCargo familia = cargo.getFamiliaCargo();
        return new ApiDtos.CargoResponse(
                cargo.getIdCargo(),
                cargo.getCargo(),
                familia == null ? null : familia.getIdFamiliaCargo(),
                familia == null ? null : familia.getFamiliaCargo()
        );
    }

    public static String nombreCompleto(String nombres, String apellidoPaterno, String apellidoMaterno) {
        return (nombres + " " + apellidoPaterno + " " + (apellidoMaterno == null ? "" : apellidoMaterno)).trim();
    }

    private static String nombreRol(String rol) {
        if (rol == null) return "";
        return switch (rol.toLowerCase()) {
            case "administrador" -> "Administrador";
            case "analista" -> "Analista de Reclutamiento";
            case "evaluador" -> "Profesional Evaluador";
            case "jefatura" -> "Jefatura";
            default -> rol;
        };
    }

    private static String descripcionRol(String clave) {
        return switch (clave) {
            case "administrador" -> "Gestiona usuarios, postulaciones internas y trazabilidad global.";
            case "analista" -> "Revisa entrevistas y evalua solicitudes de seleccion.";
            case "evaluador" -> "Realiza evaluaciones psicologicas asignadas.";
            case "jefatura" -> "Decide aceptar o rechazar postulantes.";
            default -> "";
        };
    }

    private static String rutaInicio(String clave) {
        return switch (clave) {
            case "administrador" -> "/admin/dashboard";
            case "analista" -> "/analista/solicitudes";
            case "evaluador" -> "/evaluador/mis-solicitudes";
            case "jefatura" -> "/jefatura/resoluciones";
            default -> null;
        };
    }
}
