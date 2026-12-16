<?php

declare(strict_types=1);

require_once __DIR__ . '/../../helpers/autorizacion.php';
require_once __DIR__ . '/../../helpers/respuesta.php';

$guias = [
    'administrador' => [
        'archivo' => 'Guia_uso_Administrador.docx',
        'roles' => ['administrador'],
    ],
    'analista' => [
        'archivo' => 'Guia_uso_Analista.docx',
        'roles' => ['analista'],
    ],
    'evaluador' => [
        'archivo' => 'Guia_uso_Evaluador.docx',
        'roles' => ['evaluador'],
    ],
    'jefatura' => [
        'archivo' => 'Guia_uso_Jefatura.docx',
        'roles' => ['jefatura'],
    ],
    'portal' => [
        'archivo' => 'Guia_uso_Portal_publico.docx',
        'roles' => [],
    ],
];

$clave = strtolower(trim((string) ($_GET['guia'] ?? '')));
if (!isset($guias[$clave])) {
    responder(['ok' => false, 'mensaje' => 'La guia solicitada no existe.'], 404);
}

$guia = $guias[$clave];
if ($guia['roles'] !== []) {
    requerirRoles($guia['roles']);
}

$ruta = __DIR__ . '/../../docs/guias/' . $guia['archivo'];
if (!is_file($ruta) || !is_readable($ruta)) {
    responder(['ok' => false, 'mensaje' => 'La guia no esta disponible en el servidor.'], 404);
}

header('Content-Type: application/vnd.openxmlformats-officedocument.wordprocessingml.document');
header('Content-Disposition: attachment; filename="' . $guia['archivo'] . '"');
header('Content-Length: ' . (string) filesize($ruta));
header('Cache-Control: private, no-store, max-age=0');
header('X-Content-Type-Options: nosniff');
readfile($ruta);
exit;
