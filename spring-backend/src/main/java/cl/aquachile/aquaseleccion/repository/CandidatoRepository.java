package cl.aquachile.aquaseleccion.repository;

import cl.aquachile.aquaseleccion.domain.Candidato;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CandidatoRepository extends JpaRepository<Candidato, Integer> {
    List<Candidato> findAllByOrderByFechaSolicitudDescIdCandidatoDesc();
}
