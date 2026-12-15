package cl.aquachile.aquaseleccion.service;

import cl.aquachile.aquaseleccion.domain.Rol;
import cl.aquachile.aquaseleccion.domain.Usuario;
import cl.aquachile.aquaseleccion.dto.ApiDtos;
import cl.aquachile.aquaseleccion.repository.RolRepository;
import cl.aquachile.aquaseleccion.repository.UsuarioRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class UsuarioService {
    private final UsuarioRepository usuarioRepository;
    private final RolRepository rolRepository;
    private final PasswordEncoder passwordEncoder;

    public UsuarioService(
            UsuarioRepository usuarioRepository,
            RolRepository rolRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.usuarioRepository = usuarioRepository;
        this.rolRepository = rolRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<Usuario> listar() {
        return usuarioRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Usuario obtener(Integer id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuario no encontrado."));
    }

    @Transactional
    public Usuario crear(ApiDtos.UsuarioRequest request) {
        validar(request, true);
        Usuario usuario = new Usuario();
        aplicar(usuario, request);
        return usuarioRepository.save(usuario);
    }

    @Transactional
    public Usuario actualizar(Integer id, ApiDtos.UsuarioRequest request) {
        validar(request, false);
        Usuario usuario = obtener(id);
        aplicar(usuario, request);
        return usuarioRepository.save(usuario);
    }

    @Transactional
    public void eliminar(Integer id) {
        Usuario usuario = obtener(id);
        usuarioRepository.delete(usuario);
    }

    private void aplicar(Usuario usuario, ApiDtos.UsuarioRequest request) {
        Rol rol = rolRepository.findById(request.idRol())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "El rol no existe."));

        usuario.setRol(rol);
        usuario.setNombres(request.nombres().trim());
        usuario.setApellidoPaterno(request.apellidoPaterno().trim());
        usuario.setApellidoMaterno(request.apellidoMaterno() == null ? null : request.apellidoMaterno().trim());
        usuario.setCorreo(request.correo().trim());
        usuario.setEstado(request.estado() == null || request.estado());

        if (request.contrasena() != null && !request.contrasena().isBlank()) {
            usuario.setContrasena(passwordEncoder.encode(request.contrasena()));
        }
    }

    private void validar(ApiDtos.UsuarioRequest request, boolean crear) {
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Faltan los datos del usuario.");
        }
        if (request.idRol() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selecciona un rol.");
        }
        if (request.nombres() == null || request.nombres().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ingresa los nombres.");
        }
        if (request.apellidoPaterno() == null || request.apellidoPaterno().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ingresa el apellido paterno.");
        }
        if (request.correo() == null || request.correo().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ingresa el correo.");
        }
        if (crear && (request.contrasena() == null || request.contrasena().isBlank())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ingresa la contrasena.");
        }
        if (crear && usuarioRepository.existsByCorreoIgnoreCase(request.correo().trim())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El correo ya esta registrado.");
        }
    }
}
