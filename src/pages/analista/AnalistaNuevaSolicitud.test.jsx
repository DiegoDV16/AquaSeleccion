import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import AnalistaNuevaSolicitud from './AnalistaNuevaSolicitud.jsx';
import { FUTURO_ROUTER } from '../../routes/futuroRouter.js';
import { crearSolicitud, listarCandidatosDisponibles, listarEvaluadores } from '../../services/solicitudesApi.js';

vi.mock('../../services/solicitudesApi.js', () => ({
  crearSolicitud: vi.fn(),
  listarCandidatosDisponibles: vi.fn(),
  listarEvaluadores: vi.fn(),
}));

describe('AnalistaNuevaSolicitud', () => {
  beforeEach(() => {
    crearSolicitud.mockReset().mockResolvedValue({ ok: true, idSolicitud: 42 });
    listarCandidatosDisponibles.mockReset().mockResolvedValue({
      ok: true,
      candidatos: [{
        id: 8,
        nombreCompleto: 'Alberto Hurtado',
        correo: 'alberto@example.cl',
        cargo: 'Analista de Personas',
        familiaCargo: 'Personas',
        tipoPostulacion: 'externa',
        fechaPostulacion: '2026-11-28',
      }],
    });
    listarEvaluadores.mockReset().mockResolvedValue({
      ok: true,
      evaluadores: [{ id: 7, nombre: 'Armando Paredes', correo: 'armando@example.cl' }],
    });
  });

  it('asigna un candidato a un evaluador desde el modulo Analista', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter future={FUTURO_ROUTER}>
        <AnalistaNuevaSolicitud />
      </MemoryRouter>,
    );

    await user.selectOptions(await screen.findByLabelText('Candidato'), '8');
    await user.selectOptions(screen.getByLabelText('Evaluador responsable'), '7');
    await user.click(screen.getByRole('button', { name: /Enviar solicitud al Evaluador/ }));

    await waitFor(() => {
      expect(crearSolicitud).toHaveBeenCalledWith(expect.objectContaining({
        idCandidato: 8,
        idEvaluador: 7,
        prioridad: 'normal',
      }));
    });
    expect(await screen.findByText(/Solicitud SOL-0042 asignada correctamente a Armando Paredes/)).toBeInTheDocument();
  });
});
