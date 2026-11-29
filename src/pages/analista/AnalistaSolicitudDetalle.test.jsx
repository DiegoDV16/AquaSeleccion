import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import AnalistaSolicitudDetalle from './AnalistaSolicitudDetalle.jsx';
import { FUTURO_ROUTER } from '../../routes/futuroRouter.js';
import {
  actualizarSolicitud,
  listarEvaluadores,
  obtenerSolicitud,
} from '../../services/solicitudesApi.js';

vi.mock('../../services/solicitudesApi.js', () => ({
  actualizarSolicitud: vi.fn(),
  listarEvaluadores: vi.fn(),
  obtenerSolicitud: vi.fn(),
}));

vi.mock('../../services/candidatosApi.js', () => ({
  descargarCv: vi.fn(),
}));

describe('AnalistaSolicitudDetalle', () => {
  beforeEach(() => {
    actualizarSolicitud.mockReset();
    listarEvaluadores.mockReset();
    obtenerSolicitud.mockReset();
    obtenerSolicitud.mockResolvedValue({ ok: false, mensaje: 'Solicitud no encontrada.' });
    listarEvaluadores.mockResolvedValue({
      ok: true,
      evaluadores: [
        { id: 7, nombre: 'Armando Paredes', correo: 'armando.paredes@example.cl' },
        { id: 8, nombre: 'Lucía Soto', correo: 'lucia.soto@example.cl' },
      ],
    });
  });

  it('muestra el estado de solicitud no disponible y permite volver', async () => {
    render(
      <MemoryRouter initialEntries={['/analista/solicitudes/99']} future={FUTURO_ROUTER}>
        <Routes>
          <Route path="/analista/solicitudes/:id" element={<AnalistaSolicitudDetalle />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('Solicitud no disponible')).toBeInTheDocument();
    expect(screen.getByText('Solicitud no encontrada.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Volver a solicitudes/i })).toHaveAttribute('href', '/analista/solicitudes');
  });

  it('permite editar el Evaluador y los datos de una solicitud pendiente', async () => {
    const user = userEvent.setup();
    obtenerSolicitud.mockResolvedValue({
      ok: true,
      solicitud: {
        id: 42,
        estado: 'pendiente',
        prioridad: 'normal',
        observaciones: 'Revisar experiencia laboral.',
        fechaSolicitud: '2026-11-28',
        fechaAsignacion: '2026-11-28',
        candidato: {
          id: 11,
          nombreCompleto: 'Camila Rojas Pérez',
          nombres: 'Camila',
          apellidoPaterno: 'Rojas',
          apellidoMaterno: 'Pérez',
          correo: 'camila@example.cl',
          telefono: '+56912345678',
          cargo: 'Analista de Personas',
          familiaCargo: 'Personas',
          tipoPostulacion: 'externa',
          fechaPostulacion: '2026-11-20',
          cvArchivo: null,
        },
        evaluador: { id: 7, nombre: 'Armando Paredes', correo: 'armando.paredes@example.cl' },
        evaluacion: null,
      },
    });
    actualizarSolicitud.mockResolvedValue({
      ok: true,
      idEvaluador: 8,
      nombreEvaluador: 'Lucía Soto',
      correoEvaluador: 'lucia.soto@example.cl',
      prioridad: 'alta',
      observaciones: 'Priorizar experiencia laboral.',
      fechaAsignacion: '2026-11-28',
    });

    render(
      <MemoryRouter initialEntries={['/analista/solicitudes/42']} future={FUTURO_ROUTER}>
        <Routes>
          <Route path="/analista/solicitudes/:id" element={<AnalistaSolicitudDetalle />} />
        </Routes>
      </MemoryRouter>
    );

    await screen.findByText('Editar solicitud y Evaluador asignado');
    await user.selectOptions(screen.getByLabelText('Evaluador responsable'), '8');
    await user.selectOptions(screen.getByLabelText('Prioridad'), 'alta');
    await user.clear(screen.getByLabelText('Observaciones para el Evaluador'));
    await user.type(screen.getByLabelText('Observaciones para el Evaluador'), 'Priorizar experiencia laboral.');
    await user.click(screen.getByRole('button', { name: /Guardar cambios de asignación/ }));

    await waitFor(() => {
      expect(actualizarSolicitud).toHaveBeenCalledWith({
        idSolicitud: '42',
        idEvaluador: 8,
        prioridad: 'alta',
        observaciones: 'Priorizar experiencia laboral.',
      });
    });
    expect(await screen.findByRole('status')).toHaveTextContent(/Evaluador asignado: Lucía Soto/);
  });

  it('no permite reasignar una solicitud después de enviada la evaluación', async () => {
    obtenerSolicitud.mockResolvedValue({
      ok: true,
      solicitud: {
        id: 42,
        estado: 'pendiente_jefatura',
        prioridad: 'normal',
        observaciones: '',
        candidato: {
          id: 11,
          nombreCompleto: 'Camila Rojas Pérez',
          nombres: 'Camila',
          apellidoPaterno: 'Rojas',
          apellidoMaterno: 'Pérez',
          correo: 'camila@example.cl',
          telefono: '+56912345678',
          cargo: 'Analista de Personas',
          familiaCargo: 'Personas',
          tipoPostulacion: 'externa',
          fechaPostulacion: '2026-11-20',
          cvArchivo: null,
        },
        evaluador: { id: 7, nombre: 'Armando Paredes', correo: 'armando.paredes@example.cl' },
        evaluacion: null,
      },
    });

    render(
      <MemoryRouter initialEntries={['/analista/solicitudes/42']} future={FUTURO_ROUTER}>
        <Routes>
          <Route path="/analista/solicitudes/:id" element={<AnalistaSolicitudDetalle />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText(/La asignación puede editarse hasta que el Evaluador envíe su evaluación/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Guardar cambios de asignación/ })).not.toBeInTheDocument();
  });

  it('permite reasignar solicitudes en curso si el Evaluador aún no ha enviado la evaluación', async () => {
    obtenerSolicitud.mockResolvedValue({
      ok: true,
      solicitud: {
        id: 42,
        estado: 'en_proceso',
        prioridad: 'normal',
        observaciones: '',
        candidato: {
          id: 11,
          nombreCompleto: 'Camila Rojas Pérez',
          nombres: 'Camila',
          apellidoPaterno: 'Rojas',
          apellidoMaterno: 'Pérez',
          correo: 'camila@example.cl',
          telefono: '+56912345678',
          cargo: 'Analista de Personas',
          familiaCargo: 'Personas',
          tipoPostulacion: 'externa',
          fechaPostulacion: '2026-11-20',
          cvArchivo: null,
        },
        evaluador: { id: 7, nombre: 'Armando Paredes', correo: 'armando.paredes@example.cl' },
        evaluacion: { id: 3, resultado: null },
      },
    });

    render(
      <MemoryRouter initialEntries={['/analista/solicitudes/42']} future={FUTURO_ROUTER}>
        <Routes>
          <Route path="/analista/solicitudes/:id" element={<AnalistaSolicitudDetalle />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByRole('button', { name: /Guardar cambios de asignación/ })).toBeInTheDocument();
  });
});
