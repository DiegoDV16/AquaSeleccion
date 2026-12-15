package cl.aquachile.aquaseleccion;

import cl.aquachile.aquaseleccion.domain.Cargo;
import cl.aquachile.aquaseleccion.domain.FamiliaCargo;
import cl.aquachile.aquaseleccion.domain.Rol;
import cl.aquachile.aquaseleccion.domain.Trabajador;
import cl.aquachile.aquaseleccion.domain.Usuario;
import cl.aquachile.aquaseleccion.repository.CargoRepository;
import cl.aquachile.aquaseleccion.repository.FamiliaCargoRepository;
import cl.aquachile.aquaseleccion.repository.RolRepository;
import cl.aquachile.aquaseleccion.repository.TrabajadorRepository;
import cl.aquachile.aquaseleccion.repository.UsuarioRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ApiIntegrationTest {
    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private RolRepository rolRepository;

    @Autowired
    private FamiliaCargoRepository familiaCargoRepository;

    @Autowired
    private CargoRepository cargoRepository;

    @Autowired
    private TrabajadorRepository trabajadorRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @BeforeEach
    void setUp() {
        trabajadorRepository.deleteAll();
        cargoRepository.deleteAll();
        familiaCargoRepository.deleteAll();
        usuarioRepository.deleteAll();
        rolRepository.deleteAll();

        Rol analista = new Rol();
        analista.setRol("Analista");
        rolRepository.save(analista);

        Rol administrador = new Rol();
        administrador.setRol("Administrador");
        rolRepository.save(administrador);

        Usuario usuario = new Usuario();
        usuario.setRol(analista);
        usuario.setNombres("Fernanda");
        usuario.setApellidoPaterno("Reyes");
        usuario.setApellidoMaterno("Castillo");
        usuario.setCorreo("analista@aquachile.cl");
        usuario.setContrasena(passwordEncoder.encode("Analista2026!"));
        usuario.setEstado(true);
        usuarioRepository.save(usuario);

        Usuario admin = new Usuario();
        admin.setRol(administrador);
        admin.setNombres("Administrador");
        admin.setApellidoPaterno("Sistema");
        admin.setApellidoMaterno("Prueba");
        admin.setCorreo("admin@aquachile.cl");
        admin.setContrasena(passwordEncoder.encode("Admin2026!"));
        admin.setEstado(true);
        usuarioRepository.save(admin);

        FamiliaCargo familia = new FamiliaCargo();
        familia.setFamiliaCargo("Agua Dulce");
        familiaCargoRepository.save(familia);

        Cargo cargo = new Cargo();
        cargo.setCargo("Operario Piscicultura");
        cargo.setFamiliaCargo(familia);
        cargoRepository.save(cargo);

        Trabajador trabajador = new Trabajador();
        trabajador.setRut("12.345.678-9");
        trabajador.setNombres("Juan Carlos");
        trabajador.setApellidoPaterno("Pérez");
        trabajador.setApellidoMaterno("Soto");
        trabajador.setCorreo("juan.perez@aquachile.cl");
        trabajador.setTelefono("+56912340001");
        trabajador.setCargo(cargo);
        trabajador.setUnidad("Centro de Piscicultura");
        trabajador.setFechaIngreso(LocalDate.of(2019, 3, 11));
        trabajador.setEstado("activo");
        trabajadorRepository.save(trabajador);
    }

    @Test
    void loginEntregaJwtYConsultaTrabajadores() throws Exception {
        String token = login();
        mockMvc.perform(get("/api/trabajadores")
                        .param("q", "Pérez")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ok").value(true))
                .andExpect(jsonPath("$.trabajadores[0].nombreCompleto").value("Juan Carlos Pérez Soto"));
    }

    @Test
    void analistaNoPuedeAdministrarUsuarios() throws Exception {
        String token = login();
        mockMvc.perform(get("/api/usuarios")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.ok").value(false));
    }

    @Test
    void swaggerEstaDisponible() throws Exception {
        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.openapi").exists());
    }

    @Test
    void administradorPuedeCrearYELiminarUsuarios() throws Exception {
        String token = login("admin@aquachile.cl", "Admin2026!");
        Integer idRolAnalista = rolRepository.findAll().stream()
                .filter(rol -> "Analista".equals(rol.getRol()))
                .findFirst()
                .orElseThrow()
                .getIdRol();

        String response = mockMvc.perform(post("/api/usuarios")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "idRol": %d,
                                  "nombres": "Prueba",
                                  "apellidoPaterno": "JWT",
                                  "apellidoMaterno": "Temporal",
                                  "correo": "prueba.jwt@example.cl",
                                  "contrasena": "Prueba2026!",
                                  "estado": true
                                }
                                """.formatted(idRolAnalista)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.ok").value(true))
                .andReturn()
                .getResponse()
                .getContentAsString();

        Integer id = objectMapper.readTree(response).path("usuario").path("id").asInt();

        mockMvc.perform(delete("/api/usuarios/" + id)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ok").value(true));
    }

    @Test
    void credencialesInvalidasDevuelven401() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"correo\":\"analista@aquachile.cl\",\"contrasena\":\"incorrecta\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.ok").value(false));
    }

    private String login() throws Exception {
        return login("analista@aquachile.cl", "Analista2026!");
    }

    private String login(String correo, String contrasena) throws Exception {
        String response = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"correo\":\"" + correo + "\",\"contrasena\":\"" + contrasena + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ok").value(true))
                .andExpect(jsonPath("$.accessToken").exists())
                .andReturn()
                .getResponse()
                .getContentAsString();

        JsonNode json = objectMapper.readTree(response);
        return json.get("accessToken").asText();
    }
}
