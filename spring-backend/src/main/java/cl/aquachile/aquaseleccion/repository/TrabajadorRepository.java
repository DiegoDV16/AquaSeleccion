package cl.aquachile.aquaseleccion.repository;

import cl.aquachile.aquaseleccion.domain.Trabajador;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface TrabajadorRepository extends JpaRepository<Trabajador, Integer> {
    @Query("""
           select t from Trabajador t
            where t.estado = 'activo'
              and (:q = '' or
                   lower(t.nombres) like lower(concat('%', :q, '%'))
                   or lower(t.apellidoPaterno) like lower(concat('%', :q, '%'))
                   or lower(t.apellidoMaterno) like lower(concat('%', :q, '%'))
                   or lower(t.rut) like lower(concat('%', :q, '%'))
                   or lower(t.correo) like lower(concat('%', :q, '%'))
                   or lower(t.cargo.cargo) like lower(concat('%', :q, '%'))
                   or lower(t.cargo.familiaCargo.familiaCargo) like lower(concat('%', :q, '%')))
            order by t.apellidoPaterno, t.apellidoMaterno, t.nombres
           """)
    List<Trabajador> buscar(@Param("q") String q);

    List<Trabajador> findTop25ByEstadoOrderByApellidoPaternoAscNombresAsc(String estado);

    boolean existsByRutIgnoreCase(String rut);

    boolean existsByCorreoIgnoreCase(String correo);
}
