import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { App } from './App';
import { clearGameSearchCache } from './services/gameSearch';

vi.mock('./services/firebase', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./services/firebase')>();
  return {
    ...actual,
    getActiveFirebaseConfig: () => ({
      config: null,
      source: 'none' as const,
      hasEnvConfig: false,
    }),
  };
});

describe('App (local mode)', () => {
  beforeEach(() => {
    localStorage.clear();
    clearGameSearchCache();
    document.documentElement.lang = 'es';
    let meta = document.querySelector('meta[name="color-scheme"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'color-scheme');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', 'light dark');

    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ query: { pages: {} } }),
    } as Response);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('starts in Spanish with updated tagline, no stats cards, and toggles cleanly to English via user popover', () => {
    render(<App />);
    expect(document.querySelector('.brand-title')?.textContent).toBe('My·Played·Games');
    expect(screen.getByText('Mis juegos jugados de PlayStation y Switch')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Total' })).not.toBeInTheDocument();
    expect(screen.getByText('Aún no has registrado ningún juego')).toBeInTheDocument();

    // Open user avatar popover to access language toggle
    fireEvent.click(screen.getByRole('button', { name: 'Cuenta y opciones' }));
    fireEvent.click(screen.getByRole('button', { name: 'EN' }));
    expect(screen.getByText('My played PlayStation & Switch games')).toBeInTheDocument();
    expect(screen.getByText('No games logged yet')).toBeInTheDocument();
    expect(localStorage.getItem('mpg-lang')).toBe('en');
  });

  it('shows icon-only Add Game button in the filter toolbar', () => {
    render(<App />);
    const toolbarAddBtn = document.querySelector('.desktop-add-btn');
    expect(toolbarAddBtn).toBeInTheDocument();
    expect(toolbarAddBtn).toHaveAttribute('aria-label', 'Añadir juego');
    expect(toolbarAddBtn?.textContent).toBe('');
  });

  it('validates title, adds a game, filters by platform, and deletes it', async () => {
    render(<App />);

    // Open Add Game dialog via empty state button
    const addButtons = screen.getAllByRole('button', { name: 'Añadir juego' });
    fireEvent.click(addButtons[addButtons.length - 1]);

    const dialog = screen.getByRole('dialog', { name: 'Añadir juego' });

    // Submitting without title shows validation error
    fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }));
    expect(within(dialog).getByText('Introduce el título del juego.')).toBeInTheDocument();

    // Fill title, choose Switch, add notes, save
    fireEvent.change(within(dialog).getByLabelText('Título del juego'), {
      target: { value: 'Mario Kart 8 Deluxe' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Switch', pressed: false }));
    fireEvent.change(within(dialog).getByLabelText('Notas / recuerdos'), {
      target: { value: 'Partidas en casa' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }));

    await waitFor(() => {
      expect(screen.getByRole('region', { name: 'Vista carátulas' })).toBeInTheDocument();
    });
    expect(within(screen.getByRole('region', { name: 'Vista carátulas' })).getByText('Mario Kart 8 Deluxe')).toBeInTheDocument();

    // Switch to detailed view to verify heading, notes, and card delete action
    fireEvent.click(screen.getByRole('button', { name: 'Vista detallada' }));
    expect(screen.getByRole('heading', { name: 'Mario Kart 8 Deluxe' })).toBeInTheDocument();
    const card = screen.getByRole('article');
    expect(within(card).getByText('Partidas en casa')).toBeInTheDocument();

    // Filter by PlayStation hides the Switch game
    const filterGroup = screen.getByRole('group', { name: 'Plataforma' });
    const psFilterBtn = Array.from(filterGroup.querySelectorAll('button')).find(
      (btn) => btn.textContent === 'PlayStation',
    );
    expect(psFilterBtn).toBeTruthy();
    fireEvent.click(psFilterBtn!);
    expect(screen.getByText('No hay juegos que coincidan')).toBeInTheDocument();

    // Clear filters shows the game again
    fireEvent.click(screen.getAllByRole('button', { name: 'Limpiar filtros' })[0]);
    expect(screen.getByRole('heading', { name: 'Mario Kart 8 Deluxe' })).toBeInTheDocument();

    // Delete game via confirmation dialog
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar Mario Kart 8 Deluxe' }));
    expect(screen.getByText('¿Eliminar este juego?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar juego' }));

    await waitFor(() => {
      expect(screen.queryByText('Mario Kart 8 Deluxe')).not.toBeInTheDocument();
    });
  });

  it('opens settings from user popover and lets user switch appearance theme', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Cuenta y opciones' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ajustes' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Apariencia' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Oscuro' }));
    expect(localStorage.getItem('mpg-color-scheme')).toBe('dark');
    expect(document.querySelector('meta[name="color-scheme"]')?.getAttribute('content')).toBe(
      'dark',
    );
  });

  it('autocompletes game title and fills cover art from Wikipedia suggestions', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        query: {
          pages: {
            '77070226': {
              pageid: 77070226,
              index: 1,
              title: 'Astro Bot (video game)',
              description: '2024 video game',
              thumbnail: {
                source: 'https://upload.wikimedia.org/wikipedia/en/a/a9/Astro_Bot_cover_art.jpg',
              },
            },
          },
        },
      }),
    } as Response);

    render(<App />);
    const addButtons = screen.getAllByRole('button', { name: 'Añadir juego' });
    fireEvent.click(addButtons[addButtons.length - 1]);

    const dialog = screen.getByRole('dialog', { name: 'Añadir juego' });
    const titleInput = within(dialog).getByLabelText('Título del juego');
    fireEvent.change(titleInput, { target: { value: 'Astro' } });

    const option = await within(dialog).findByRole('option', { name: /Astro Bot/i });
    fireEvent.click(option);

    expect(titleInput).toHaveValue('Astro Bot');
    const previewImg = within(dialog).getByAltText('Vista previa de la carátula');
    expect(previewImg).toHaveAttribute(
      'src',
      'https://upload.wikimedia.org/wikipedia/en/a/a9/Astro_Bot_cover_art.jpg',
    );
  });

  it('defaults to cover gallery view, toggles and persists view mode, and deletes from edit dialog', async () => {
    localStorage.setItem(
      'mpg-local-games',
      JSON.stringify([
        {
          id: 'g-cover',
          title: 'Astro Bot',
          platform: 'playstation',
          status: 'completed',
          playedYear: 2025,
          playedMonth: 9,
          rating: 5,
          notes: 'Obra maestra',
          coverUrl: 'https://upload.wikimedia.org/wikipedia/en/a/a9/Astro_Bot_cover_art.jpg',
          createdAt: 100,
          updatedAt: 200,
        },
        {
          id: 'g-nocover',
          title: 'Balatro',
          platform: 'switch',
          status: 'playing',
          playedYear: 2026,
          playedMonth: 1,
          rating: 4,
          notes: '',
          coverUrl: '',
          createdAt: 110,
          updatedAt: 210,
        },
      ]),
    );

    render(<App />);
    expect(screen.getByRole('button', { name: 'Vista carátulas' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(localStorage.getItem('mpg-view-mode')).toBe('covers');

    // Toggle to detailed view and back to cover gallery to confirm persistence
    fireEvent.click(screen.getByRole('button', { name: 'Vista detallada' }));
    expect(localStorage.getItem('mpg-view-mode')).toBe('cards');
    fireEvent.click(screen.getByRole('button', { name: 'Vista carátulas' }));
    expect(localStorage.getItem('mpg-view-mode')).toBe('covers');

    const gallery = screen.getByRole('region', { name: 'Vista carátulas' });
    expect(within(gallery).getByAltText('Astro Bot')).toHaveAttribute(
      'src',
      'https://upload.wikimedia.org/wikipedia/en/a/a9/Astro_Bot_cover_art.jpg',
    );
    expect(within(gallery).getByText('Balatro')).toBeInTheDocument();

    // Clicking a cover tile opens the Edit dialog with the Delete action available
    fireEvent.click(within(gallery).getByRole('button', { name: 'Editar Balatro' }));
    const editDialog = screen.getByRole('dialog', { name: 'Editar juego' });
    expect(within(editDialog).getByRole('button', { name: 'Eliminar' })).toBeInTheDocument();

    // Deleting from Edit dialog removes the game after confirmation
    fireEvent.click(within(editDialog).getByRole('button', { name: 'Eliminar' }));
    const confirmDialog = screen.getByRole('dialog', { name: '¿Eliminar este juego?' });
    fireEvent.click(within(confirmDialog).getByRole('button', { name: 'Eliminar juego' }));

    await waitFor(() => {
      expect(within(gallery).queryByText('Balatro')).not.toBeInTheDocument();
    });
  });
});
