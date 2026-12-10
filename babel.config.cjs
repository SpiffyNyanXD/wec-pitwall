module.exports = {
  presets: [
    ['@babel/preset-env', { targets: { node: 'current' } }],
    ['@babel/preset-react', { runtime: 'automatic' }],
    '@babel/preset-typescript',
  ],
  plugins: [
    function transformImportMeta({ types: t }) {
      return {
        visitor: {
          MetaProperty(path) {
            if (path.node.meta.name === 'import' && path.node.property.name === 'meta') {
              path.replaceWith(
                t.logicalExpression(
                  '||',
                  t.memberExpression(t.identifier('globalThis'), t.identifier('__IMPORT_META__')),
                  t.objectExpression([
                    t.objectProperty(
                      t.identifier('env'),
                      t.objectExpression([
                        t.objectProperty(t.identifier('DEV'), t.booleanLiteral(false)),
                      ])
                    ),
                  ])
                )
              );
            }
          },
        },
      };
    },
  ],
};