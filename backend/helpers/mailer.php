<?php

/**
 * mailer.php
 * Envio de correos transaccionales con Resend desde PHP.
 * La API key se lee de backend/config/resend.php o del entorno.
 */

declare(strict_types=1);

function configuracionResend(): array
{
    static $config = null;

    if (is_array($config)) {
        return $config;
    }

    $config = [
        'api_key' => trim((string) (getenv('RESEND_API_KEY') ?: '')),
        'from' => (string) (getenv('RESEND_FROM') ?: 'AquaSeleccion <onboarding@resend.dev>'),
        'analyst_fallback' => (string) (getenv('RESEND_ANALYST_EMAIL') ?: 'analista@aquachile.cl'),
        'app_url' => (string) (getenv('APP_URL') ?: 'http://localhost:5173'),
    ];

    $archivo = __DIR__ . '/../config/resend.php';
    if (is_file($archivo)) {
        $local = require $archivo;
        if (is_array($local)) {
            $config = array_merge($config, $local);
        }
    }

    return $config;
}

/**
 * Analistas activos que deben recibir la notificación.
 *
 * @return array<int, array{correo: string, nombre: string}>
 */
function obtenerAnalistasNotificacion(PDO $pdo, array $config): array
{
    $testRecipient = trim((string) (getenv('RESEND_TEST_RECIPIENT') ?: ($config['test_recipient'] ?? '')));

    if ($testRecipient !== '') {
        return [[
            'correo' => $testRecipient,
            'nombre' => 'Destinatario de prueba Resend',
        ]];
    }

    $consulta = $pdo->query(
        "SELECT u.correo,
                TRIM(CONCAT_WS(' ', u.nombres, u.apellidoPaterno, u.apellidoMaterno)) AS nombre
           FROM usuario u
           INNER JOIN rol r ON r.idRol = u.idRol
          WHERE r.rol = 'Analista'
            AND u.estado = 1
          ORDER BY u.idUsuario"
    );

    $analistas = $consulta->fetchAll();
    if ($analistas !== []) {
        return $analistas;
    }

    return [[
        'correo' => (string) $config['analyst_fallback'],
        'nombre' => 'Equipo de Reclutamiento',
    ]];
}

function enviarCorreoResend(string $destinatario, string $asunto, string $html, string $texto): array
{
    $config = configuracionResend();
    $apiKey = trim((string) ($config['api_key'] ?? ''));

    if ($apiKey === '' || $apiKey === 're_TU_API_KEY') {
        error_log('Resend no configurado: falta RESEND_API_KEY.');

        return ['ok' => false, 'mensaje' => 'Resend no esta configurado.'];
    }

    $payload = [
        'from' => (string) $config['from'],
        'to' => [$destinatario],
        'subject' => $asunto,
        'html' => $html,
        'text' => $texto,
    ];

    $ch = curl_init('https://api.resend.com/emails');
    if ($ch === false) {
        return ['ok' => false, 'mensaje' => 'No se pudo iniciar la conexion con Resend.'];
    }

    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => [
            'Authorization: Bearer ' . $apiKey,
            'Content-Type: application/json',
        ],
        CURLOPT_POSTFIELDS => json_encode($payload, JSON_UNESCAPED_UNICODE),
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 20,
    ]);

    $respuesta = curl_exec($ch);
    $errorCurl = curl_error($ch);
    $codigo = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($respuesta === false || $errorCurl !== '') {
        error_log('Error de conexion con Resend: ' . $errorCurl);

        return ['ok' => false, 'mensaje' => 'No se pudo conectar con Resend.'];
    }

    $datos = json_decode((string) $respuesta, true);
    if ($codigo < 200 || $codigo >= 300 || !is_array($datos)) {
        error_log('Resend rechazo el correo: HTTP ' . $codigo . ' ' . mb_substr((string) $respuesta, 0, 500));

        return ['ok' => false, 'mensaje' => 'Resend rechazo el correo.'];
    }

    return [
        'ok' => true,
        'mensaje' => 'Correo enviado.',
        'id' => (string) ($datos['id'] ?? ''),
    ];
}

/**
 * Notifica a los analistas activos sobre una nueva postulación.
 *
 * @param array<string, mixed> $datos
 * @return array{ok: bool, enviados: int, destinatarios: int}
 */
function notificarNuevaPostulacion(PDO $pdo, array $datos): array
{
    $config = configuracionResend();
    $analistas = obtenerAnalistasNotificacion($pdo, $config);
    $enlace = rtrim((string) $config['app_url'], '/') . '/analista/candidatos';

    $plantilla = __DIR__ . '/../templates/emails/postulacion_analista.php';
    if (!is_file($plantilla)) {
        error_log('No se encontro la plantilla de correo de postulacion.');

        return ['ok' => false, 'enviados' => 0, 'destinatarios' => count($analistas)];
    }

    ob_start();
    include $plantilla;
    $html = (string) ob_get_clean();

    $nombre = trim(implode(' ', array_filter([
        $datos['nombres'] ?? '',
        $datos['apellidoPaterno'] ?? '',
        $datos['apellidoMaterno'] ?? '',
    ])));
    $asunto = 'Nueva postulación: ' . $nombre . ' · ' . ($datos['cargo'] ?? 'Cargo');
    $texto = "Nueva postulación recibida\n\n"
        . 'Candidato: ' . $nombre . "\n"
        . 'Correo: ' . ($datos['correo'] ?? '-') . "\n"
        . 'Teléfono: ' . ($datos['telefono'] ?? '-') . "\n"
        . 'Cargo: ' . ($datos['cargo'] ?? '-') . "\n"
        . 'Familia: ' . ($datos['familia'] ?? '-') . "\n"
        . 'Fecha: ' . ($datos['fecha'] ?? '-') . "\n\n"
        . 'Revisar en: ' . $enlace . "\n";

    $enviados = 0;

    foreach ($analistas as $analista) {
        $correo = trim((string) ($analista['correo'] ?? ''));
        if ($correo === '') {
            continue;
        }

        $resultado = enviarCorreoResend($correo, $asunto, $html, $texto);
        if ($resultado['ok']) {
            $enviados += 1;
            error_log('Notificacion de postulacion enviada a ' . $correo . ' (Resend ID: ' . ($resultado['id'] ?? 'sin-id') . ')');
        } else {
            error_log('No se pudo notificar a ' . $correo . ': ' . ($resultado['mensaje'] ?? 'error'));
        }
    }

    return [
        'ok' => $enviados > 0,
        'enviados' => $enviados,
        'destinatarios' => count($analistas),
    ];
}

/**
 * Notifica al evaluador que el analista le asignó una solicitud.
 *
 * @param array{correo: string, nombre: string} $evaluador
 * @param array<string, mixed> $datos
 * @return array{ok: bool, mensaje: string, id?: string}
 */
function notificarAsignacionEvaluador(array $evaluador, array $datos): array
{
    $config = configuracionResend();
    $destino = trim((string) ($config['test_recipient'] ?? ''));

    if ($destino === '') {
        $destino = trim((string) ($evaluador['correo'] ?? ''));
    }

    if ($destino === '') {
        error_log('No se pudo notificar al evaluador: correo vacio.');

        return ['ok' => false, 'mensaje' => 'El evaluador no tiene correo configurado.'];
    }

    $idSolicitud = (int) ($datos['idSolicitud'] ?? 0);
    $enlace = rtrim((string) $config['app_url'], '/') . '/evaluador/evaluar/' . $idSolicitud;

    $plantilla = __DIR__ . '/../templates/emails/asignacion_evaluador.php';
    if (!is_file($plantilla)) {
        error_log('No se encontro la plantilla de asignacion de evaluador.');

        return ['ok' => false, 'mensaje' => 'No se encontro la plantilla de correo.'];
    }

    $datos['evaluador'] = (string) ($evaluador['nombre'] ?? 'Evaluador');
    ob_start();
    include $plantilla;
    $html = (string) ob_get_clean();

    $asunto = 'Evaluación asignada: ' . ($datos['candidato'] ?? 'Postulante') . ' · ' . ($datos['cargo'] ?? 'Cargo');
    $texto = "Nueva evaluación asignada\n\n"
        . 'Evaluador: ' . $datos['evaluador'] . "\n"
        . 'Candidato: ' . ($datos['candidato'] ?? '-') . "\n"
        . 'Cargo: ' . ($datos['cargo'] ?? '-') . "\n"
        . 'Familia: ' . ($datos['familia'] ?? '-') . "\n"
        . 'Prioridad: ' . ($datos['prioridad'] ?? 'normal') . "\n"
        . 'Fecha: ' . ($datos['fecha'] ?? '-') . "\n\n"
        . 'Abrir solicitud: ' . $enlace . "\n";

    $resultado = enviarCorreoResend($destino, $asunto, $html, $texto);
    if ($resultado['ok']) {
        error_log('Notificacion de asignacion enviada a ' . $destino . ' (Resend ID: ' . ($resultado['id'] ?? 'sin-id') . ')');
    } else {
        error_log('No se pudo notificar la asignacion a ' . $destino . ': ' . ($resultado['mensaje'] ?? 'error'));
    }

    return $resultado;
}

function notificarConfirmacionPostulante(array $datos): array
{
    $config = configuracionResend();
    $destino = trim((string) ($config['test_recipient'] ?? ''));
    if ($destino === '') {
        $destino = trim((string) ($datos['correo'] ?? ''));
    }
    if ($destino === '') {
        return ['ok' => false, 'mensaje' => 'El postulante no tiene correo configurado.'];
    }

    $plantilla = __DIR__ . '/../templates/emails/postulacion_confirmacion.php';
    if (!is_file($plantilla)) {
        return ['ok' => false, 'mensaje' => 'No se encontro la plantilla de confirmacion.'];
    }

    $codigo = (string) ($datos['codigoSeguimiento'] ?? '');
    $esInterna = !empty($datos['esInterna']);
    ob_start();
    include $plantilla;
    $html = (string) ob_get_clean();

    $asunto = $esInterna ? 'Postulacion interna recibida - AquaSeleccion' : 'Postulacion recibida - AquaSeleccion';
    $tipo = $esInterna ? 'postulacion interna' : 'postulacion';
    $texto = "Hola,\n\nRecibimos tu {$tipo} en AquaChile.\n"
        . 'Cargo: ' . ($datos['cargo'] ?? '-') . "\n"
        . 'Codigo de seguimiento: ' . $codigo . "\n\n"
        . "El equipo de Personas revisara tus antecedentes.\n";

    $resultado = enviarCorreoResend($destino, $asunto, $html, $texto);
    if ($resultado['ok']) {
        error_log(($esInterna ? 'Confirmacion de postulacion interna' : 'Confirmacion de postulacion')
            . ' enviada a ' . $destino . ' (Resend ID: ' . ($resultado['id'] ?? 'sin-id') . ')');
    } else {
        error_log('No se pudo enviar ' . ($esInterna ? 'confirmacion interna' : 'confirmacion al postulante')
            . ': ' . ($resultado['mensaje'] ?? 'error'));
    }

    return $resultado;
}
