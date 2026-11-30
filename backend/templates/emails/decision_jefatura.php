<?php

/**
 * Plantilla HTML del correo de resultado final al postulante.
 * Variables: $datos.
 */

$escapar = static fn ($valor): string => htmlspecialchars((string) $valor, ENT_QUOTES, 'UTF-8');
$aceptado = (bool) ($datos['aceptado'] ?? false);
$nombre = trim((string) ($datos['nombre'] ?? 'Postulante')) ?: 'Postulante';
$cargo = trim((string) ($datos['cargo'] ?? '')) ?: 'No informado';
$familia = trim((string) ($datos['familia'] ?? '')) ?: 'No informada';
$correo = trim((string) ($datos['correo'] ?? '')) ?: 'No informado';
$telefono = trim((string) ($datos['telefono'] ?? '')) ?: 'No informado';
$fecha = trim((string) ($datos['fecha'] ?? '')) ?: date('d-m-Y');
$folio = 'SOL-' . str_pad((string) ((int) ($datos['idSolicitud'] ?? 0)), 4, '0', STR_PAD_LEFT);
$resultado = $aceptado ? 'Aceptado/a' : 'No seleccionado/a';
$color = $aceptado ? '#216b35' : '#8a4b2a';
$fondo = $aceptado ? '#eef7f0' : '#fdf4ee';
$mensaje = $aceptado
    ? 'Nos complace informarle que su postulación ha finalizado favorablemente y que ha sido seleccionado/a para el cargo. El equipo de Personas de AquaChile se pondrá en contacto con usted para coordinar los detalles de su incorporación.'
    : 'Lamentamos informarle que, en esta oportunidad, su postulación no ha sido seleccionada. El proceso de postulación ha finalizado. Agradecemos sinceramente el tiempo y el interés que dedicó a participar.';
?>
<!doctype html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Resultado de su postulación</title>
</head>
<body style="margin:0;padding:0;background-color:#eef4f8;font-family:Arial,Helvetica,sans-serif;color:#17324d;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#eef4f8;padding:24px 12px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:640px;background-color:#ffffff;border:1px solid #d9e4ec;border-radius:12px;overflow:hidden;">
                    <tr>
                        <td style="background-color:#0e3a5d;padding:22px 30px;">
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
                                Resultado final
                            </span>
                            <h1 style="margin:16px 0 12px;font-size:23px;line-height:1.3;color:#0e3a5d;">Resultado final de su postulación</h1>
                            <p style="margin:0 0 6px;color:#17324d;font-size:14px;line-height:1.65;">Estimado/a <?= $escapar($nombre) ?>:</p>
                            <p style="margin:0;color:#5d7183;font-size:14px;line-height:1.65;">
                                Nos dirigimos a usted para comunicarle el resultado de su postulación al cargo de
                                <strong style="color:#0e3a5d;"><?= $escapar($cargo) ?></strong>.
                            </p>
                        </td>
                    </tr>

                    <tr>
                        <td style="padding:10px 30px 4px;">
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #e1eaf0;border-radius:10px;border-collapse:separate;overflow:hidden;">
                                <tr>
                                    <td colspan="2" style="padding:11px 16px;background-color:#f7fafc;border-bottom:1px solid #e1eaf0;color:#0e3a5d;font-size:11px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;">
                                        Datos de la postulación
                                    </td>
                                </tr>
                                <?php
                                $filas = [
                                    'Folio' => $folio,
                                    'Postulante' => $nombre,
                                    'Correo de contacto' => $correo,
                                    'Teléfono de contacto' => $telefono,
                                    'Cargo' => $cargo,
                                    'Familia de cargo' => $familia,
                                    'Fecha de decisión' => $fecha,
                                    'Resultado' => $resultado,
                                ];
                                foreach ($filas as $etiqueta => $valor):
                                    ?>
                                    <tr>
                                        <td width="37%" style="padding:10px 16px;border-bottom:1px solid #eef3f7;color:#718191;font-size:12px;vertical-align:top;"><?= $escapar($etiqueta) ?></td>
                                        <td style="padding:10px 16px;border-bottom:1px solid #eef3f7;color:<?= $etiqueta === 'Resultado' ? $color : '#17324d' ?>;font-size:13px;font-weight:<?= in_array($etiqueta, ['Postulante', 'Cargo', 'Resultado'], true) ? '700' : '400' ?>;vertical-align:top;">
                                            <?= $escapar($valor) ?>
                                        </td>
                                    </tr>
                                <?php endforeach; ?>
                            </table>
                        </td>
                    </tr>

                    <tr>
                        <td style="padding:20px 30px 6px;">
                            <p style="margin:0;color:#43586b;font-size:14px;line-height:1.7;"><?= $escapar($mensaje) ?></p>
                        </td>
                    </tr>

                    <tr>
                        <td style="padding:20px 30px 30px;">
                            <p style="margin:0 0 4px;color:#17324d;font-size:14px;line-height:1.6;">Atentamente,</p>
                            <p style="margin:0;color:#0e3a5d;font-size:14px;font-weight:700;">Equipo de Personas · AquaChile</p>
                            <p style="margin:16px 0 0;color:#8a9aaa;font-size:11px;line-height:1.6;">Este correo fue generado automáticamente por AquaSeleccion. Por favor, no responda a este mensaje.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
