const flushPromises = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

const globalWithImportMeta = globalThis as typeof globalThis & {
  __IMPORT_META__?: { env: { DEV: boolean } };
};

jest.mock('@/lib/posthog', () => ({}));
jest.mock('@vercel/speed-insights', () => ({
  injectSpeedInsights: jest.fn(),
}));
jest.mock('@vercel/analytics', () => ({
  inject: jest.fn(),
}));

describe('bootstrap error handling in main.tsx', () => {
  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.resetModules();
    document.body.innerHTML = '<div id="root"><p>existing content</p></div>';
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    delete globalWithImportMeta.__IMPORT_META__;
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    delete globalWithImportMeta.__IMPORT_META__;
    document.body.innerHTML = '';
  });

  it('renders generic failure message without HTML injection or stack trace in production', async () => {
    globalWithImportMeta.__IMPORT_META__ = { env: { DEV: false } };
    const bootError = new Error('Boot failed <b data-marker="boot-html-marker">inert</b>');

    jest.doMock('../instrument', () => {
      throw bootError;
    });

    await jest.isolateModulesAsync(async () => {
      await import('../main.tsx');
    });

    await flushPromises();

    const root = document.getElementById('root')!;
    expect(root.querySelector('b[data-marker="boot-html-marker"]')).toBeNull();
    expect(root.querySelector('pre')).toBeNull();
    expect(root.querySelector('h2')?.textContent).toBe('Failed to boot the application');
    expect(root.textContent).not.toContain('existing content');
    expect(root.textContent).not.toContain('Error: Boot failed');
    expect(root.textContent).not.toMatch(/\bat\s+\S+/);
    expect(consoleErrorSpy).toHaveBeenCalledWith('Boot error:', bootError);
  });

  it('renders escaped stack trace text in development without parsing HTML markup', async () => {
    globalWithImportMeta.__IMPORT_META__ = { env: { DEV: true } };
    const bootError = new Error('Boot failed <b data-marker="boot-html-marker">inert</b>');

    jest.doMock('../instrument', () => {
      throw bootError;
    });

    await jest.isolateModulesAsync(async () => {
      await import('../main.tsx');
    });

    await flushPromises();

    const root = document.getElementById('root')!;
    expect(root.querySelector('b[data-marker="boot-html-marker"]')).toBeNull();
    const pre = root.querySelector('pre');
    expect(pre).not.toBeNull();
    expect(pre?.textContent).toContain('Boot failed <b data-marker="boot-html-marker">inert</b>');
    expect(consoleErrorSpy).toHaveBeenCalledWith('Boot error:', bootError);
  });

  it('safely renders non-Error thrown values in development mode', async () => {
    globalWithImportMeta.__IMPORT_META__ = { env: { DEV: true } };
    const nonErrorValue = 'non-error failure <img src="x" onerror="alert(1)">';

    jest.doMock('../instrument', () => {
      throw nonErrorValue;
    });

    await jest.isolateModulesAsync(async () => {
      await import('../main.tsx');
    });

    await flushPromises();

    const root = document.getElementById('root')!;
    expect(root.querySelector('img')).toBeNull();
    expect(root.querySelector('pre')?.textContent).toBe(nonErrorValue);
    expect(consoleErrorSpy).toHaveBeenCalledWith('Boot error:', nonErrorValue);
  });

  it('does not throw a secondary error when #root is missing', async () => {
    globalWithImportMeta.__IMPORT_META__ = { env: { DEV: false } };
    document.body.innerHTML = '';
    const bootError = new Error('Boot failed without root');

    jest.doMock('../instrument', () => {
      throw bootError;
    });

    await jest.isolateModulesAsync(async () => {
      await import('../main.tsx');
    });

    await flushPromises();

    expect(document.getElementById('root')).toBeNull();
    expect(consoleErrorSpy).toHaveBeenCalledWith('Boot error:', bootError);
  });
});
