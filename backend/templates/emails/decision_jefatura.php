<?php

/**
 * Plantilla HTML del correo de resultado final al postulante.
 * Variables: $datos.
 */

$escapar = static fn ($valor): string => htmlspecialchars((string) $valor, ENT_QUOTES, 'UTF-8');
$aceptado = (bool) ($datos['aceptado'] ?? false);
$titulo = $aceptado ? '¡Felicitaciones, ' . $datos['nombre'] . '!' : 'Gracias por tu postulación';
$resumen = $aceptado
    ? 'Nos complace informarte que has sido seleccionado/a para continuar en el proceso del cargo.'
    : 'Agradecemos el tiempo que dedicaste a participar en nuestro proceso de selección.';
$mensaje = $aceptado
    ? 'El equipo de Personas de AquaChile se pondrá en contacto contigo para coordinar los siguientes pasos.'
    : 'En esta ocasión decidimos continuar con otros perfiles. Valoramos tu interés en AquaChile y te deseamos éxito en tus próximos desafíos.';
$color = $aceptado ? '#216b35' : '#8a4b2a';
$fondo = $aceptado ? '#eef7f0' : '#fdf4ee';
?>
<!doctype html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= $escapar($titulo) ?></title>
</head>
<body style="margin:0;padding:0;background-color:#eef4f8;font-family:Arial,Helvetica,sans-serif;color:#17324d;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#eef4f8;padding:24px 12px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:620px;background-color:#ffffff;border:1px solid #d9e4ec;border-radius:12px;overflow:hidden;">
                    <tr>
                        <td style="background-color:#0e3a5d;padding:22px 28px;">
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                                <tr>
                                    <td style="color:#ffffff;font-size:18px;font-weight:700;">AquaChile</td>
                                    <td align="right" style="color:#b9dced;font-size:11px;text-transform:uppercase;letter-spacing:1px;">Selección de Talento</td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <tr>
                        <td style="padding:28px 30px 12px;">
                            <span style="display:inline-block;padding:6px 11px;border-radius:999px;background-color:<?= $fondo ?>;color:<?= $color ?>;font-size:11px;font-weight:700;letter-spacing:0.5px;text-transform:uppercase;">
                                <?= $aceptado ? 'Postulación aceptada' : 'Proceso finalizado' ?>
                            </span>
                            <h1 style="margin:16px 0 10px;font-size:24px;line-height:1.3;color:#0e3a5d;"><?= $escapar($titulo) ?></h1>
                            <p style="margin:0;color:#5d7183;font-size:14px;line-height:1.65;"><?= $escapar($resumen) ?></p>
                        </td>
                    </tr>

                    <tr>
                        <td style="padding:10px 30px 4px;">
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #e1eaf0;border-radius:10px;border-collapse:separate;overflow:hidden;">
                                <tr>
                                    <td style="padding:12px 16px;background-color:#f7fafc;color:#718191;font-size:12px;width:35%;">Postulante</td>
                                    <td style="padding:12px 16px;color:#17324d;font-size:13px;font-weight:700;"><?= $escapar($datos['nombre']) ?></td>
                                </tr>
                                <tr>
                                    <td style="padding:12px 16px;background-color:#f7fafc;color:#718191;font-size:12px;">Cargo</td>
                                    <td style="padding:12px 16px;color:#17324d;font-size:13px;"><?= $escapar($datos['cargo']) ?></td>
                                </tr>
                                <tr>
                                    <td style="padding:12px 16px;background-color:#f7fafc;color:#718191;font-size:12px;">Resultado</td>
                                    <td style="padding:12px 16px;color:<?= $color ?>;font-size:13px;font-weight:700;"><?= $aceptado ? 'Aceptado/a' : 'No seleccionado/a' ?></td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <tr>
                        <td style="padding:20px 30px 6px;">
                            <p style="margin:0;color:#43586b;font-size:14px;line-height:1.7;"><?= $escapar($mensaje) ?></p>
                        </td>
                    </tr>

                    <tr>
                        <td style="padding:18px 30px 30px;">
                            <p style="margin:0;color:#8a9aaa;font-size:11px;line-height:1.6;">Este correo fue generado automáticamente por AquaSeleccion. Si tienes dudas, contacta al equipo de Personas de AquaChile.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
