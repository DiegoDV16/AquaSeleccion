package cl.aquachile.aquaseleccion.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "solicitudevaluacion")
@Getter
@Setter
@NoArgsConstructor
public class SolicitudEvaluacion {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idSolicitudEvaluacion")
    private Integer idSolicitudEvaluacion;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "idUsuario", nullable = false)
    private Usuario evaluador;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "idCandidato", nullable = false)
    private Candidato candidato;

    @Column(name = "estadoSolicitudEvaluacion", nullable = false, length = 32)
    private String estado;

    @Column(name = "prioridad", nullable = false, length = 10)
    private String prioridad;

    @Column(name = "fechaSolicitud")
    private LocalDate fechaSolicitud;

    @Column(name = "fechaAsignacion")
    private LocalDate fechaAsignacion;

    @Column(name = "Observaciones", length = 250)
    private String observaciones;
}
