package cl.aquachile.aquaseleccion.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "familiacargo")
@Getter
@Setter
@NoArgsConstructor
public class FamiliaCargo {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idFamiliaCargo")
    private Integer idFamiliaCargo;

    @Column(name = "familiaCargo", nullable = false, length = 25)
    private String familiaCargo;
}
