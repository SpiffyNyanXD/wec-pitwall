/**
 * Regression checks ensuring Index is lazy-loaded and static historical /
 * multi-season WEC data never re-enters the shared App-*.js bundle.
 */
import fs from 'fs';
import path from 'path';

const rootDir = path.resolve(__dirname, '../..');

describe('Bundle Split & Lazy Dashboard Guards', () => {
  it('lazy-loads Index in src/App.tsx', () => {
    const appSource = fs.readFileSync(path.join(rootDir, 'src/App.tsx'), 'utf8');
    expect(appSource).not.toMatch(/import\s+Index\s+from\s+['"]\.\/pages\/Index['"]/);
    expect(appSource).toMatch(/lazy\(\s*\(\)\s*=>\s*import\(['"]\.\/pages\/Index['"]\)\s*\)/);
  });

  it('prevents dashboard widgets from statically importing wecData or 2024/fallback race arrays', () => {
    const widgetFiles = [
      'src/components/widgets/StandingsWidget.tsx',
      'src/components/widgets/CountdownWidget.tsx',
      'src/components/widgets/CalendarWidget.tsx',
    ];

    for (const relPath of widgetFiles) {
      const source = fs.readFileSync(path.join(rootDir, relPath), 'utf8');
      expect(source).not.toMatch(/from\s+['"]@\/data\/wecData['"]/);
      expect(source).not.toContain('teams2024');
      expect(source).not.toContain('drivers2024');
      expect(source).not.toContain('races2024');
      expect(source).not.toMatch(/import\s*\{[^}]*\braces\b[^}]*\}\s*from/);
    }
  });

  it('keeps teams2024, drivers2024, and multi-season races out of built App-*.js and Index-*.js chunks', () => {
    const assetsDir = path.join(rootDir, 'dist/assets');
    if (!fs.existsSync(assetsDir)) {
      return;
    }

    const files = fs.readdirSync(assetsDir);
    const appChunk = files.find((f) => /^App-.*\.js$/.test(f));
    const indexChunk = files.find((f) => /^Index-.*\.js$/.test(f));

    expect(appChunk).toBeDefined();
    expect(indexChunk).toBeDefined();

    const appJs = fs.readFileSync(path.join(assetsDir, appChunk!), 'utf8');
    const indexJs = fs.readFileSync(path.join(assetsDir, indexChunk!), 'utf8');

    // Data markers that only exist in 2024/2025/multi-season race or team arrays
    const forbiddenDataMarkers = [
      'teams2024',
      'drivers2024',
      'races2024',
      'Manthey PureRxcing',
      'Isotta Fraschini',
      'Qatar 1812 km',
      '6 Hours of Imola',
      'Lusail International Circuit',
    ];

    for (const marker of forbiddenDataMarkers) {
      expect(appJs).not.toContain(marker);
      expect(indexJs).not.toContain(marker);
    }
  });
});
