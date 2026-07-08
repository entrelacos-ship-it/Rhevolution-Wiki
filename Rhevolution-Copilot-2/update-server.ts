import fs from 'fs';

const content = fs.readFileSync('server.ts', 'utf-8');
const endpoint = `
  app.post('/api/v1/studio/upload', (req, res) => {
    // Simulate upload processing time
    setTimeout(() => {
      res.status(202).json({
        document_id: Math.random().toString(36).substring(7),
        status: "PROCESSING",
        message: "Arquivo aceito com sucesso."
      });
    }, 2000);
  });
`;

const updated = content.replace('// API Routes', '// API Routes\n' + endpoint);
fs.writeFileSync('server.ts', updated);
