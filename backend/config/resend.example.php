<?php

/**
 * Configuracion de Resend para el correo de decision.
 * Copiar a resend.php y completar con credenciales reales.
 */
return [
    'api_key' => getenv('RESEND_API_KEY') ?: 're_TU_API_KEY',
    'from' => getenv('RESEND_FROM') ?: 'AquaSeleccion <onboarding@resend.dev>',
    'test_recipient' => getenv('RESEND_TEST_RECIPIENT') ?: '',
    'app_url' => getenv('APP_URL') ?: 'http://localhost:5173',
];
