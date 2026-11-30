<?php

/**
 * Correo de resultado final al postulante.
 * La API key y el destinatario de pruebas se leen de config/resend.php.
 */

declare(strict_types=1);

function configuracionCorreoDecision(): array
{
    static $config = null;

    if (is_array($config)) {
        return $config;
    }

    $config = [
        'api_key' => trim((string) (getenv('RESEND_API_KEY') ?: '')),
        'from' => (string) (getenv('RESEND_FROM') ?: 'AquaSeleccion <onboarding@resend.dev>'),
        'test_recipient' => trim((string) (getenv('RESEND_TEST_RECIPIENT') ?: '')),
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

function enviarCorreoDecision(string $destinatario, string $asunto, string $html, string $texto): array
{
    $config = configuracionCorreoDecision();
    $apiKey = trim((string) ($config['api_key'] ?? ''));

    if ($apiKey === '') {
        error_log('Resend no configurado para correo de decision.');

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
        error_log('Error de conexion con Resend (decision): ' . $errorCurl);

        return ['ok' => false, 'mensaje' => 'No se pudo conectar con Resend.'];
    }

    $datos = json_decode((string) $respuesta, true);
    if ($codigo < 200 || $codigo >= 300 || !is_array($datos)) {
        error_log('Resend rechazo correo de decision: HTTP ' . $codigo . ' ' . mb_substr((string) $respuesta, 0, 500));

        return ['ok' => false, 'mensaje' => 'Resend rechazo el correo.'];
    }

    return [
        'ok' => true,
        'mensaje' => 'Correo enviado.',
        'id' => (string) ($datos['id'] ?? ''),
    ];
}

/**
 * Envia el resultado final al postulante.
 *
 * @param array{correo: string, nombre: string, cargo: string, aceptado: bool} $datos
 * @return array{ok: bool, mensaje: string, id?: string}
 */
function notificarDecisionJefatura(array $datos): array
{
    $config = configuracionCorreoDecision();
    $destinatario = trim((string) ($config['test_recipient'] ?? ''));

    if ($destinatario === '') {
        $destinatario = trim((string) ($datos['correo'] ?? ''));
    }

    if ($destinatario === '') {
        error_log('No se pudo enviar resultado: postulante sin correo.');

        return ['ok' => false, 'mensaje' => 'El postulante no tiene correo configurado.'];
    }

    $plantilla = __DIR__ . '/../templates/emails/decision_jefatura.php';
    if (!is_file($plantilla)) {
        error_log('No se encontro la plantilla de decision de Jefatura.');

        return ['ok' => false, 'mensaje' => 'No se encontro la plantilla de correo.'];
    }

    ob_start();
    include $plantilla;
    $html = (string) ob_get_clean();

    $asunto = ($datos['aceptado'] ?? false)
        ? 'Tu postulación en AquaChile fue aceptada'
        : 'Resultado de tu postulación en AquaChile';
    $texto = ($datos['aceptado'] ?? false)
        ? 'Felicitaciones, ' . $datos['nombre'] . '. Has sido seleccionado/a para continuar en el proceso del cargo ' . $datos['cargo'] . '.'
        : 'Gracias por tu postulación, ' . $datos['nombre'] . '. En esta ocasión no continuarás en el proceso del cargo ' . $datos['cargo'] . '.';

    $resultado = enviarCorreoDecision($destinatario, $asunto, $html, $texto);
    if ($resultado['ok']) {
        error_log('Correo de decision enviado a ' . $destinatario . ' (Resend ID: ' . ($resultado['id'] ?? 'sin-id') . ')');
    } else {
        error_log('No se pudo enviar correo de decision a ' . $destinatario . ': ' . ($resultado['mensaje'] ?? 'error'));
    }

    return $resultado;
}
