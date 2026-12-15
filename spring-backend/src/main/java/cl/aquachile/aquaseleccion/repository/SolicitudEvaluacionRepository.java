package cl.aquachile.aquaseleccion.repository;

import cl.aquachile.aquaseleccion.domain.SolicitudEvaluacion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SolicitudEvaluacionRepository extends JpaRepository<SolicitudEvaluacion, Integer> {
    List<SolicitudEvaluacion> findAllByOrderByFechaSolicitudDescIdSolicitudEvaluacionDesc();

    long countByCandidato_IdCandidato(Integer idCandidato);
}
