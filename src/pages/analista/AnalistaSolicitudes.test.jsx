import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import AnalistaSolicitudes from './AnalistaSolicitudes.jsx';
import { FUTURO_ROUTER } from '../../routes/futuroRouter.js';
import { eliminarSolicitud, listarSolicitudes } from '../../services/solicitudesApi.js';

vi.mock('../../services/solicitudesApi.js', () => ({
  eliminarSolicitud: vi.fn(),
  listarSolicitudes: vi.fn(),
}));

describe('AnalistaSolicitudes', () => {
  beforeEach(() => {
    eliminarSolicitud.mockReset();
    listarSolicitudes.mockReset();
    listarSolicitudes.mockResolvedValue({ ok: true, solicitudes: [] });
    eliminarSolicitud.mockResolvedValue({ ok: true });
  });

  it('filtra por estado y ofrece crear una solicitud para asignarla a un Evaluador', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter future={FUTURO_ROUTER}>
        <AnalistaSolicitudes />
      </MemoryRouter>
    );

    expect(await screen.findByText(/Solicitudes de evaluacion/i)).toBeInTheDocument();
    const botonFiltros = screen.getByRole('button', { name: /^Filtros$/i });
    expect(botonFiltros).toHaveAttribute('aria-expanded', 'false');
    await user.click(botonFiltros);
    expect(botonFiltros).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: /Todas/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pendientes/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Finalizadas/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Rechazado por Jefatura/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Pendientes/ }));
    expect(botonFiltros).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('link', { name: /Nueva solicitud/i })).toHaveAttribute('href', '/analista/nueva-solicitud');
  });

  it('confirma y elimina una solicitud pendiente duplicada', async () => {
    const user = userEvent.setup();
    listarSolicitudes.mockResolvedValue({
      ok: true,
      solicitudes: [{
        id: 21,
        estado: 'pendiente',
        fechaSolicitud: '2026-11-28',
        prioridad: 'normal',
        candidato: {
          id: 5,
          idCargo: 2,
          nombreCompleto: 'Candidato de prueba',
          tipoPostulacion: 'externa',
          cargo: 'Analista',
          familiaCargo: 'Personas',
          cvArchivo: null,
        },
        evaluador: { id: 7, nombre: 'Armando Paredes' },
        evaluacion: null,
      }],
    });

    render(
      <MemoryRouter future={FUTURO_ROUTER}>
        <AnalistaSolicitudes />
      </MemoryRouter>
    );

    await user.click(await screen.findByRole('button', { name: /Eliminar solicitud duplicada SOL-0021/ }));
    expect(await screen.findByRole('heading', { name: /Eliminar solicitud duplicada/ })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Eliminar solicitud$/ }));

    expect(eliminarSolicitud).toHaveBeenCalledWith(21);
    expect(await screen.findByRole('status')).toHaveTextContent(/SOL-0021 fue eliminada/);
    expect(screen.queryByText('Candidato de prueba')).not.toBeInTheDocument();
  });

  it('no ofrece eliminar solicitudes cuya evaluación ya fue enviada', async () => {
    listarSolicitudes.mockResolvedValue({
      ok: true,
      solicitudes: [{
        id: 22,
        estado: 'pendiente_jefatura',
        fechaSolicitud: '2026-11-28',
        prioridad: 'normal',
        candidato: {
          id: 6,
          idCargo: 2,
          nombreCompleto: 'Candidato evaluado',
          tipoPostulacion: 'externa',
          cargo: 'Analista',
          familiaCargo: 'Personas',
          cvArchivo: null,
        },
        evaluador: { id: 7, nombre: 'Armando Paredes' },
        evaluacion: { resultado: 'apto' },
      }],
    });

    render(
      <MemoryRouter future={FUTURO_ROUTER}>
        <AnalistaSolicitudes />
      </MemoryRouter>
    );

    expect(await screen.findByText('Candidato evaluado')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Eliminar solicitud duplicada/ })).not.toBeInTheDocument();
  });
});
