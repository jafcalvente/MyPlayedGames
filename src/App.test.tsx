import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { App } from './App';
import { clearGameSearchCache } from './services/gameSearch';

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

  it('starts in Spanish and toggles cleanly to English', () => {
    render(<App />);
    expect(screen.getByText('Aún no has registrado ningún juego')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'EN' }));
    expect(screen.getByText('No games logged yet')).toBeInTheDocument();
    expect(localStorage.getItem('mpg-lang')).toBe('en');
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
      expect(screen.getByRole('heading', { name: 'Mario Kart 8 Deluxe' })).toBeInTheDocument();
    });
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

  it('opens settings and lets user switch appearance theme', () => {
    render(<App />);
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
});
