package cl.aquachile.aquaseleccion.repository;

import cl.aquachile.aquaseleccion.domain.Cargo;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CargoRepository extends JpaRepository<Cargo, Integer> {
    List<Cargo> findByFamiliaCargo_IdFamiliaCargoOrderByCargoAsc(Integer idFamiliaCargo);
}
