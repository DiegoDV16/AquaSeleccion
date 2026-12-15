package cl.aquachile.aquaseleccion.web;

import cl.aquachile.aquaseleccion.domain.Cargo;
import cl.aquachile.aquaseleccion.domain.FamiliaCargo;
import cl.aquachile.aquaseleccion.dto.ApiDtos;
import cl.aquachile.aquaseleccion.dto.ApiMapper;
import cl.aquachile.aquaseleccion.repository.CargoRepository;
import cl.aquachile.aquaseleccion.repository.FamiliaCargoRepository;
import cl.aquachile.aquaseleccion.repository.RolRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/catalogos")
@Tag(name = "Catalogos", description = "Familias, cargos y roles disponibles")
public class CatalogoController {
    private final FamiliaCargoRepository familiaCargoRepository;
    private final CargoRepository cargoRepository;
    private final RolRepository rolRepository;

    public CatalogoController(
            FamiliaCargoRepository familiaCargoRepository,
            CargoRepository cargoRepository,
            RolRepository rolRepository
    ) {
        this.familiaCargoRepository = familiaCargoRepository;
        this.cargoRepository = cargoRepository;
        this.rolRepository = rolRepository;
    }

    @GetMapping("/familias")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Lista familias de cargo con sus cargos")
    public Map<String, Object> familias() {
        List<Cargo> cargos = cargoRepository.findAll();
        List<ApiDtos.FamiliaCargoResponse> familias = familiaCargoRepository.findAll().stream()
                .map(familia -> new ApiDtos.FamiliaCargoResponse(
                        familia.getIdFamiliaCargo(),
                        familia.getFamiliaCargo(),
                        cargos.stream()
                                .filter(cargo -> cargo.getFamiliaCargo().getIdFamiliaCargo()
                                        .equals(familia.getIdFamiliaCargo()))
                                .map(ApiMapper::cargo)
                                .toList()
                ))
                .toList();
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("ok", true);
        body.put("familias", familias);
        return body;
    }

    @GetMapping("/roles")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','JEFATURA')")
    @Operation(summary = "Lista roles disponibles")
    public Map<String, Object> roles() {
        return Map.of(
                "ok", true,
                "roles", rolRepository.findAll().stream().map(ApiMapper::rol).toList()
        );
    }
}
