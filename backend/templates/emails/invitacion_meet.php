<?php

/**
 * Plantilla HTML de invitación a entrevista psicolaboral.
 * Variables: $datos, $fechaTexto, $horaTexto, $nombre, $enlaceMeet.
 */

$escapar = static fn ($valor): string => htmlspecialchars((string) $valor, ENT_QUOTES, 'UTF-8');
$nombre = trim((string) ($datos['candidato'] ?? ''));
$fechaTexto = trim((string) ($fechaTexto ?? ''));
$horaTexto = trim((string) ($horaTexto ?? ''));
$enlaceMeet = (string) ($enlaceMeet ?? '');
?>
<!doctype html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Invitación a entrevista psicolaboral</title>
</head>
<body style="margin:0;padding:0;background-color:#f7f7f7;font-family:Arial,Helvetica,sans-serif;color:#26343e;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
        Tienes una entrevista psicolaboral agendada en AquaSeleccion.
    </div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f7f7f7;padding:24px 12px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:620px;background-color:#ffffff;border:1px solid #dde2e6;border-radius:12px;overflow:hidden;">
                    <tr>
                        <td style="background-color:#425462;padding:22px 28px;color:#ffffff;">
                            <strong>AquaChile</strong>
                            <span style="float:right;color:#ffb38f;font-size:11px;text-transform:uppercase;letter-spacing:1px;">Selección de Talento</span>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:26px 28px 8px;">
                            <span style="display:inline-block;padding:5px 10px;border-radius:999px;background:#fff1e9;color:#b33a00;font-size:11px;font-weight:700;text-transform:uppercase;">Invitación a entrevista</span>
                            <h1 style="margin:14px 0 8px;font-size:22px;line-height:1.25;color:#425462;">
                                <?= $nombre !== '' ? 'Hola, ' . $escapar($nombre) : 'Hola' ?>
                            </h1>
                            <p style="margin:0;color:#5f6d77;font-size:14px;line-height:1.6;">
                                Te invitamos a una entrevista psicolaboral en AquaChile. Revisa los detalles y confirma tu asistencia.
                            </p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:18px 28px;">
                            <div style="background:#f7f7f7;border:1px solid #dde2e6;border-radius:10px;padding:16px 18px;">
                                <?php if ($fechaTexto !== '' || $horaTexto !== ''): ?>
                                    <div style="font-size:12px;color:#5f6d77;text-transform:uppercase;letter-spacing:.06em;margin-bottom:8px;">Fecha y hora de la entrevista</div>
                                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                                        <tr>
                                            <td style="padding:0 10px 0 0;color:#425462;font-size:17px;font-weight:700;line-height:1.4;">
                                                <?= $escapar($fechaTexto) ?>
                                            </td>
                                            <td style="color:#425462;font-size:17px;font-weight:700;line-height:1.4;">
                                                <?= $escapar($horaTexto) ?> hrs
                                            </td>
                                        </tr>
                                    </table>
                                    <div style="margin-top:6px;color:#718191;font-size:12px;">Hora de Chile</div>
                                <?php else: ?>
                                    <div style="font-size:12px;color:#5f6d77;text-transform:uppercase;letter-spacing:.06em;margin-bottom:8px;">Entrevista psicolaboral</div>
                                    <div style="color:#425462;font-size:16px;font-weight:700;">El Evaluador te confirmará la fecha y hora de la entrevista.</div>
                                <?php endif; ?>
                            </div>

                            <div style="margin-top:18px;text-align:center;">
                                <a href="<?= $escapar($enlaceMeet) ?>" style="display:inline-block;background-color:#425462;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:13px 24px;border-radius:8px;">
                                    Ingresar a Google Meet
                                </a>
                            </div>
                            <p style="margin:16px 0 0;color:#5f6d77;font-size:13px;line-height:1.6;">
                                Si el botón no funciona, copia y pega este enlace en tu navegador:
                            </p>
                            <p style="margin:6px 0 0;word-break:break-all;font-size:12px;">
                                <a href="<?= $escapar($enlaceMeet) ?>" style="color:#a83a00;"><?= $escapar($enlaceMeet) ?></a>
                            </p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:2px 28px 20px;">
                            <div style="border-top:1px solid #dde2e6;padding-top:16px;">
                                <p style="margin:0 0 9px;color:#5f6d77;font-size:13px;line-height:1.6;font-weight:700;">Para conectarte sin problemas:</p>
                                <ul style="margin:0;padding-left:18px;color:#5f6d77;font-size:13px;line-height:1.7;">
                                    <li>Conéctate entre 5 y 10 minutos antes.</li>
                                    <li>Revisa que tu micrófono y cámara estén disponibles.</li>
                                    <li>Busca un lugar tranquilo y con buena conexión a internet.</li>
                                    <li>Si necesitas reprogramar, contacta al Evaluador por el correo de la invitación.</li>
                                </ul>
                            </div>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:16px 28px 24px;border-top:1px solid #dde2e6;color:#718191;font-size:11px;line-height:1.5;">
                            Este es un correo automático de AquaSeleccion. El enlace de Meet corresponde a una entrevista psicolaboral agendada.
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
