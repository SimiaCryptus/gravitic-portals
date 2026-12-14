(() => {
  const STORAGE_KEY = 'gravitic-portals-demo-theme';
  const THEME_GROUPS = [
    {
      label: 'Auto',
      options: [{ id: 'system', label: 'System' }],
    },
    {
      label: 'Dark',
      options: [
        { id: 'mainMenu', label: 'Main Menu' },
        { id: 'hardcoreMode', label: 'Hardcore Mode' },
        { id: 'synthwave', label: 'Synthwave' },
        { id: 'hydroZone', label: 'Hydro Zone' },
        { id: 'jungleBiome', label: 'Jungle Biome' },
      ],
    },
    {
      label: 'Light',
      options: [
        { id: 'newGame', label: 'New Game' },
        { id: 'questLog', label: 'Quest Log' },
        { id: 'powerUp', label: 'Power Up' },
      ],
    },
  ];

  const LIGHT_THEMES = new Set(['newGame', 'questLog', 'powerUp']);

  function applyTheme(themeId) {
    const root = document.documentElement;
    if (!themeId || themeId === 'system') {
      root.removeAttribute('data-theme');
      root.style.colorScheme = '';
    } else {
      root.setAttribute('data-theme', themeId);
      root.style.colorScheme = LIGHT_THEMES.has(themeId) ? 'light' : 'dark';
    }
  }

  function initialTheme() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) return saved;
    } catch {
      // Ignore storage restrictions on file:// or private mode
    }
    return (
      document.documentElement.getAttribute('data-default-theme') ||
      document.documentElement.getAttribute('data-theme') ||
      'mainMenu'
    );
  }

  const active = initialTheme();
  applyTheme(active);

  function bindSwitcher() {
    const select = document.getElementById('demo-theme-select');
    if (!select) return;

    if (select.options.length === 0) {
      for (const group of THEME_GROUPS) {
        const optgroup = document.createElement('optgroup');
        optgroup.label = group.label;
        for (const opt of group.options) {
          const el = document.createElement('option');
          el.value = opt.id;
          el.textContent = opt.label;
          optgroup.appendChild(el);
        }
        select.appendChild(optgroup);
      }
    }

    select.value = active;
    select.addEventListener('change', () => {
      const next = select.value;
      applyTheme(next);
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindSwitcher, { once: true });
  } else {
    bindSwitcher();
  }
})();
