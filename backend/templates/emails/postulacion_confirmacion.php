<?php

/**
 * Plantilla HTML de confirmacion al postulante.
 * Variables: $datos, $codigo.
 */

$escapar = static fn ($valor): string => htmlspecialchars((string) $valor, ENT_QUOTES, 'UTF-8');
$nombre = trim(implode(' ', array_filter([
    $datos['nombres'] ?? '',
    $datos['apellidoPaterno'] ?? '',
    $datos['apellidoMaterno'] ?? '',
])));
$cargo = trim((string) ($datos['cargo'] ?? '')) ?: 'No informado';
$oferta = trim((string) ($datos['oferta'] ?? ''));
$esInterna = !empty($datos['esInterna']);
?>
<!doctype html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= $esInterna ? 'Postulacion interna recibida' : 'Postulacion recibida' ?></title>
</head>
<body style="margin:0;padding:0;background-color:#f7f7f7;font-family:Arial,Helvetica,sans-serif;color:#26343e;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
        Dimos por recibida tu postulacion<?= $esInterna ? ' interna' : '' ?> en AquaChile.
    </div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f7f7f7;padding:24px 12px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:620px;background-color:#ffffff;border:1px solid #dde2e6;border-radius:12px;overflow:hidden;">
                    <tr>
                        <td style="background-color:#425462;padding:22px 28px;color:#ffffff;">
                            <strong>AquaChile</strong>
                            <span style="float:right;color:#ffb38f;font-size:11px;text-transform:uppercase;letter-spacing:1px;">Seleccion de Talento</span>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:26px 28px 8px;">
                            <span style="display:inline-block;padding:5px 10px;border-radius:999px;background:#fff1e9;color:#b33a00;font-size:11px;font-weight:700;text-transform:uppercase;"><?= $esInterna ? 'Postulacion interna recibida' : 'Postulacion recibida' ?></span>
                            <h1 style="margin:14px 0 8px;font-size:22px;line-height:1.25;color:#425462;">Hola, <?= $escapar($nombre) ?></h1>
                            <p style="margin:0;color:#5f6d77;font-size:14px;line-height:1.6;">
                                Recibimos correctamente tu postulacion<?= $esInterna ? ' interna' : '' ?> para <strong><?= $escapar($cargo) ?></strong>.
                                <?php if ($oferta !== ''): ?>
                                    Oferta: <strong><?= $escapar($oferta) ?></strong>.
                                <?php endif; ?>
                            </p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:18px 28px;">
                            <div style="background:#f7f7f7;border:1px solid #dde2e6;border-radius:10px;padding:14px 16px;">
                                <div style="font-size:12px;color:#5f6d77;text-transform:uppercase;letter-spacing:.06em;">Codigo de seguimiento</div>
                                <div style="margin-top:4px;font-size:20px;font-weight:700;color:#425462;"><?= $escapar($codigo) ?></div>
                            </div>
                            <p style="margin:16px 0 0;color:#5f6d77;font-size:13px;line-height:1.6;">
                                Guarda este codigo. El equipo de Personas revisara tus antecedentes y se comunicara contigo
                                si tu postulacion avanza a la siguiente etapa.
                            </p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:16px 28px 24px;border-top:1px solid #dde2e6;color:#718191;font-size:11px;line-height:1.5;">
                            Este es un correo automatico de AquaSeleccion. No respondas a este mensaje.
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
